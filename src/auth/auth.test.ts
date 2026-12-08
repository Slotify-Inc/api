import { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import { TokenService } from "#src/auth/application/ports/token.service.ts";
import { AuthService } from "#src/auth/application/services/auth.service.ts";
import { endSession } from "#src/auth/application/use-cases/end-session.use-case.ts";
import { refreshSession } from "#src/auth/application/use-cases/refresh-session.use-case.ts";
import { authenticateToken } from "#src/auth/application/use-cases/authenticate-token.use-case.ts";
import { loginUser } from "#src/auth/application/use-cases/login-user.use-case.ts";
import {
  AccessToken,
  RefreshToken,
  RefreshTokenFamilyId,
  RefreshTokenId,
} from "#src/auth/domain/auth.entity.ts";
import { UnauthorizedError } from "#src/auth/domain/auth.errors.ts";
import {
  AdminAuthenticationLive,
  AuthenticationLive,
  OptionalAuthenticationLive,
} from "#src/auth/infrastructure/http/authentication.handler.ts";
import {
  AdminAuth,
  Auth,
  CurrentUser,
  MaybeCurrentUser,
  OptionalAuth,
} from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { authenticateUser } from "#src/auth/application/use-cases/authenticate-user.use-case.ts";
import { changeEmail } from "#src/users/application/use-cases/change-email.use-case.ts";
import { changePassword } from "#src/users/application/use-cases/change-password.use-case.ts";
import { createAdmin } from "#src/users/application/use-cases/create-admin.use-case.ts";
import { deleteAdmin } from "#src/users/application/use-cases/delete-admin.use-case.ts";
import { updateAdmin } from "#src/users/application/use-cases/update-admin.use-case.ts";
import { getAdmins } from "#src/users/application/use-cases/get-admins.use-case.ts";
import { registerUser } from "#src/auth/application/use-cases/register-user.use-case.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import {
  type CreateUser,
  Email,
  PhoneNumber,
  User,
  UserId,
  type UserCredentials,
} from "#src/users/domain/user.entity.ts";
import { EmailTakenError, UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { describe, expect, it } from "@effect/vitest";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { DateTime, Duration, Effect, Layer, Option, Redacted } from "effect";
import { TestClock } from "effect/testing";

// Faux hacheur : rapide et lisible. On teste la logique des cas d'usage, pas Argon2.
const FakePasswordHasher = Layer.succeed(
  PasswordHasher,
  PasswordHasher.of({
    hash: (password) => Effect.succeed(Redacted.make(`hashed:${Redacted.value(password)}`)),
    verify: (password, hash) =>
      Effect.succeed(
        Option.isSome(hash) && Redacted.value(hash.value) === `hashed:${Redacted.value(password)}`,
      ),
  }),
);

const InMemoryUserRepository = Layer.effect(
  UserRepository,
  Effect.sync(() => {
    const store = new Map<string, UserCredentials>();
    return UserRepository.of({
      create: (data, passwordHash, role) =>
        Effect.suspend(() => {
          if (store.has(data.email)) {
            return Effect.fail(new EmailTakenError({ message: "Email is already taken" }));
          }
          const user = new User({
            ...data,
            id: UserId.make(crypto.randomUUID()),
            role,
            createdAt: DateTime.nowUnsafe(),
          });
          store.set(user.email, { user, passwordHash });
          return Effect.succeed(user);
        }),
      findById: (id) =>
        Effect.sync(() =>
          Option.fromNullishOr([...store.values()].find((c) => c.user.id === id)?.user),
        ),
      findByIds: () => Effect.die("unused"),
      findIdsMatching: () => Effect.die("unused"),
      findByRole: (role) =>
        Effect.sync(() =>
          [...store.values()].map((c) => c.user).filter((user) => user.role === role),
        ),
      findCredentials: (email) => Effect.sync(() => Option.fromNullishOr(store.get(email))),
      update: (id, data) =>
        Effect.suspend((): Effect.Effect<User, EmailTakenError | UserNotFoundError> => {
          const current = [...store.values()].find((c) => c.user.id === id);
          if (!current) return Effect.fail(new UserNotFoundError({ message: "User not found" }));
          const user = new User({ ...current.user, ...data });
          const taken = store.get(user.email);
          if (taken && taken.user.id !== id) {
            return Effect.fail(new EmailTakenError({ message: "Email is already taken" }));
          }
          store.delete(current.user.email);
          store.set(user.email, { ...current, user });
          return Effect.succeed(user);
        }),
      delete: (id) =>
        Effect.suspend(() => {
          const current = [...store.values()].find((c) => c.user.id === id);
          if (!current) return Effect.fail(new UserNotFoundError({ message: "User not found" }));
          store.delete(current.user.email);
          return Effect.void;
        }),
      updatePasswordHash: (id, passwordHash) =>
        Effect.suspend(() => {
          const current = [...store.values()].find((c) => c.user.id === id);
          if (!current) return Effect.fail(new UserNotFoundError({ message: "User not found" }));
          store.set(current.user.email, { ...current, passwordHash });
          return Effect.void;
        }),
    });
  }),
);

// Faux token : "token:<userId>". On teste la logique des cas d'usage, pas la signature JWT.
const FakeTokenService = Layer.succeed(
  TokenService,
  TokenService.of({
    issue: (userId) =>
      Effect.succeed(
        new AccessToken({ accessToken: `token:${userId}`, tokenType: "Bearer", expiresIn: 3600 }),
      ),
    verify: (token) => {
      const value = Redacted.value(token);
      return value.startsWith("token:")
        ? Effect.succeed(UserId.make(value.slice("token:".length)))
        : Effect.fail(new UnauthorizedError({ message: "Invalid or expired token" }));
    },
    generateRefreshToken: () => Effect.sync(() => Redacted.make(`refresh:${crypto.randomUUID()}`)),
    hashRefreshToken: (token) => Effect.succeed(`hash:${Redacted.value(token)}`),
  }),
);

const InMemoryRefreshTokenRepository = Layer.effect(
  RefreshTokenRepository,
  Effect.sync(() => {
    const store = new Map<string, { token: RefreshToken; hash: string }>();
    const revokeIf = (id: string) => {
      const entry = store.get(id);
      if (!entry || entry.token.revoked) return false;
      store.set(id, { ...entry, token: new RefreshToken({ ...entry.token, revoked: true }) });
      return true;
    };
    const revokeWhere = (match: (token: RefreshToken) => boolean) =>
      Effect.sync(() => {
        for (const { token } of store.values()) if (match(token)) revokeIf(token.id);
      });
    return RefreshTokenRepository.of({
      create: (data) =>
        Effect.sync(() => {
          const token = new RefreshToken({
            id: RefreshTokenId.make(crypto.randomUUID()),
            userId: data.userId,
            familyId: data.familyId ?? RefreshTokenFamilyId.make(crypto.randomUUID()),
            expiresAt: data.expiresAt,
            revoked: false,
          });
          store.set(token.id, { token, hash: data.tokenHash });
          return token;
        }),
      findByHash: (hash) =>
        Effect.sync(() =>
          Option.fromNullishOr([...store.values()].find((entry) => entry.hash === hash)?.token),
        ),
      revoke: (id) => Effect.sync(() => revokeIf(id)),
      revokeFamily: (familyId) => revokeWhere((token) => token.familyId === familyId),
      revokeAllForUser: (userId) => revokeWhere((token) => token.userId === userId),
      deleteExpired: () => Effect.void,
    });
  }),
);

const TestLayer = AuthService.layer.pipe(
  Layer.provideMerge(
    Layer.mergeAll(
      InMemoryUserRepository,
      FakePasswordHasher,
      FakeTokenService,
      InMemoryRefreshTokenRepository,
    ),
  ),
);

const password = Redacted.make("correct horse battery");

const alice: CreateUser = {
  email: Email.make("alice@example.com"),
  firstName: "Alice",
  lastName: "Martin",
  phoneNumber: PhoneNumber.make("0612345678"),
};

describe("auth use cases", () => {
  it.effect("authenticates a registered user", () =>
    Effect.gen(function* () {
      const registered = yield* registerUser(alice, password);
      const registeredUser = yield* authenticateToken(
        Redacted.make(registered.session.accessToken.accessToken),
      );
      const user = yield* authenticateUser(alice.email, password);
      expect(user.id).toBe(registeredUser.id);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("rejects a wrong password and an unknown user the same way", () =>
    Effect.gen(function* () {
      yield* registerUser(alice, password);
      const wrongPassword = yield* Effect.flip(
        authenticateUser(alice.email, Redacted.make("nope")),
      );
      const unknownUser = yield* Effect.flip(authenticateUser("bob@example.com", password));
      expect(wrongPassword).toEqual(unknownUser);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("refuses a duplicate email", () =>
    Effect.gen(function* () {
      yield* registerUser(alice, password);
      const error = yield* Effect.flip(registerUser(alice, password));
      expect(error._tag).toBe("EmailTakenError");
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("logs in and resolves the user from the issued token", () =>
    Effect.gen(function* () {
      const registered = yield* registerUser(alice, password);
      const { session } = yield* loginUser(alice.email, password);
      const { accessToken } = session.accessToken;
      const user = yield* authenticateToken(Redacted.make(accessToken));
      expect(accessToken).toBe(registered.session.accessToken.accessToken);
      expect(user.email).toBe(alice.email);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("rejects a bad login, a bad token and a token of an unknown user", () =>
    Effect.gen(function* () {
      yield* registerUser(alice, password);
      const login = yield* Effect.flip(loginUser(alice.email, Redacted.make("nope")));
      const garbage = yield* Effect.flip(authenticateToken(Redacted.make("garbage")));
      const ghost = yield* Effect.flip(
        authenticateToken(Redacted.make(`token:${crypto.randomUUID()}`)),
      );
      expect([login._tag, garbage._tag, ghost._tag]).toEqual(Array(3).fill("UnauthorizedError"));
    }).pipe(Effect.provide(TestLayer)),
  );
});

describe("sessions", () => {
  it.effect("rotates the refresh token and revokes the session when an old one is reused", () =>
    Effect.gen(function* () {
      yield* registerUser(alice, password);
      const { session } = yield* loginUser(alice.email, password);
      const refreshed = yield* refreshSession(session.refreshToken);
      expect(refreshed.user.email).toBe(alice.email);
      expect(Redacted.value(refreshed.session.refreshToken)).not.toBe(
        Redacted.value(session.refreshToken),
      );
      const reused = yield* Effect.flip(refreshSession(session.refreshToken));
      const revoked = yield* Effect.flip(refreshSession(refreshed.session.refreshToken));
      expect([reused._tag, revoked._tag]).toEqual(["UnauthorizedError", "UnauthorizedError"]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("refuses an unknown or expired refresh token", () =>
    Effect.gen(function* () {
      const { session } = yield* registerUser(alice, password);
      const unknown = yield* Effect.flip(refreshSession(Redacted.make("refresh:unknown")));
      yield* TestClock.adjust(Duration.days(31));
      const expired = yield* Effect.flip(refreshSession(session.refreshToken));
      expect([unknown._tag, expired._tag]).toEqual(["UnauthorizedError", "UnauthorizedError"]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("logout revokes the session and ignores an unknown token", () =>
    Effect.gen(function* () {
      const { session } = yield* registerUser(alice, password);
      yield* endSession(session.refreshToken);
      yield* endSession(Redacted.make("refresh:unknown"));
      expect((yield* Effect.flip(refreshSession(session.refreshToken)))._tag).toBe(
        "UnauthorizedError",
      );
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("changing the password revokes the other sessions and starts a new one", () =>
    Effect.gen(function* () {
      const { user, session } = yield* registerUser(alice, password);
      const fresh = yield* changePassword(user, password, Redacted.make("another long password"));
      const old = yield* Effect.flip(refreshSession(session.refreshToken));
      expect(old._tag).toBe("UnauthorizedError");
      expect((yield* refreshSession(fresh.refreshToken)).user.id).toBe(user.id);
    }).pipe(Effect.provide(TestLayer)),
  );
});

describe("account use cases", () => {
  const bob: CreateUser = { ...alice, email: Email.make("bob@example.com"), firstName: "Bob" };

  it.effect("creates admins and lists only them", () =>
    Effect.gen(function* () {
      yield* registerUser(alice, password);
      const admin = yield* createAdmin(bob, password);
      const admins = yield* getAdmins();
      expect(admin.role).toBe("admin");
      expect(admins.map((user) => user.email)).toEqual([bob.email]);
      expect((yield* Effect.flip(createAdmin(alice, password)))._tag).toBe("EmailTakenError");
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("changes the email after checking the current password", () =>
    Effect.gen(function* () {
      const { user } = yield* registerUser(alice, password);
      yield* registerUser(bob, password);
      const newEmail = Email.make("alice@new.example.com");
      const wrong = yield* Effect.flip(changeEmail(user, newEmail, Redacted.make("nope")));
      const taken = yield* Effect.flip(changeEmail(user, bob.email, password));
      const updated = yield* changeEmail(user, newEmail, password);
      expect([wrong._tag, taken._tag]).toEqual(["IncorrectPasswordError", "EmailTakenError"]);
      expect(updated.email).toBe(newEmail);
      expect((yield* authenticateUser(newEmail, password)).id).toBe(user.id);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("changes the password after checking the current one", () =>
    Effect.gen(function* () {
      const { user } = yield* registerUser(alice, password);
      const next = Redacted.make("another long password");
      const wrong = yield* Effect.flip(changePassword(user, Redacted.make("nope"), next));
      yield* changePassword(user, password, next);
      const old = yield* Effect.flip(authenticateUser(alice.email, password));
      expect([wrong._tag, old._tag]).toEqual(["IncorrectPasswordError", "UnauthorizedError"]);
      expect((yield* authenticateUser(alice.email, next)).id).toBe(user.id);
    }).pipe(Effect.provide(TestLayer)),
  );
});

describe("admin management", () => {
  const bob: CreateUser = { ...alice, email: Email.make("bob@example.com"), firstName: "Bob" };

  it.effect("updates an admin but not a regular user", () =>
    Effect.gen(function* () {
      const { user } = yield* registerUser(alice, password);
      const admin = yield* createAdmin(bob, password);
      const updated = yield* updateAdmin(admin.id, { lastName: "Martin" });
      const notAdmin = yield* Effect.flip(updateAdmin(user.id, { lastName: "Martin" }));
      const taken = yield* Effect.flip(updateAdmin(admin.id, { email: alice.email }));
      expect(updated.lastName).toBe("Martin");
      expect([notAdmin._tag, taken._tag]).toEqual(["UserNotFoundError", "EmailTakenError"]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("deletes admins but never the last one", () =>
    Effect.gen(function* () {
      const first = yield* createAdmin(alice, password);
      const second = yield* createAdmin(bob, password);
      yield* deleteAdmin(first.id);
      const last = yield* Effect.flip(deleteAdmin(second.id));
      const gone = yield* Effect.flip(deleteAdmin(first.id));
      expect([last._tag, gone._tag]).toEqual(["LastAdminError", "UserNotFoundError"]);
      expect((yield* getAdmins()).map((admin) => admin.id)).toEqual([second.id]);
    }).pipe(Effect.provide(TestLayer)),
  );
});

describe("authentication middlewares", () => {
  // provideMerge : même instance du repository pour registerUser et les middlewares.
  const MiddlewareLayer = Layer.mergeAll(
    AuthenticationLive,
    AdminAuthenticationLive,
    OptionalAuthenticationLive,
  ).pipe(Layer.provideMerge(TestLayer));
  const handler = Effect.map(Effect.service(CurrentUser), (user) => user.email);
  // Appel direct du middleware, sans serveur HTTP : les types de requête sont donc forcés.
  const options = (token: string) => ({
    credential: Redacted.make(token),
    endpoint: HttpApiEndpoint.get("test", "/test") as never,
    group: HttpApiGroup.make("test") as never,
  });
  const run = (effect: unknown) => effect as Effect.Effect<string, { readonly _tag: string }>;

  it.effect("Auth lets any user through, AdminAuth only admins", () =>
    Effect.gen(function* () {
      const { accessToken: token } = (yield* registerUser(alice, password)).session;
      const auth = yield* Effect.service(Auth);
      const adminAuth = yield* Effect.service(AdminAuth);
      const authenticated = yield* run(auth.bearer(handler as never, options(token.accessToken)));
      const adminOnly = yield* Effect.flip(
        run(adminAuth.bearer(handler as never, options(token.accessToken))),
      );
      expect(authenticated).toBe(alice.email);
      expect(adminOnly._tag).toBe("ForbiddenError");
    }).pipe(Effect.provide(MiddlewareLayer)),
  );

  it.effect("OptionalAuth: none without token, the user with a token, 401 with a bad token", () =>
    Effect.gen(function* () {
      const { accessToken: token } = (yield* registerUser(alice, password)).session;
      const optionalAuth = yield* Effect.service(OptionalAuth);
      const maybeEmail = Effect.map(Effect.service(MaybeCurrentUser), (user) =>
        Option.getOrNull(Option.map(user, (u) => u.email)),
      );
      const call = (credential: string) =>
        run(optionalAuth.bearer(maybeEmail as never, options(credential))) as Effect.Effect<
          string | null,
          { readonly _tag: string }
        >;
      expect(yield* call("")).toBeNull();
      expect(yield* call(token.accessToken)).toBe(alice.email);
      expect((yield* Effect.flip(call("garbage")))._tag).toBe("UnauthorizedError");
    }).pipe(Effect.provide(MiddlewareLayer)),
  );
});
