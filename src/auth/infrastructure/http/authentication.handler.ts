import type { TokenService } from "#src/auth/application/ports/token.service.ts";
import { authenticateToken } from "#src/auth/application/use-cases/authenticate-token.use-case.ts";
import { ForbiddenError } from "#src/auth/domain/auth.errors.ts";
import {
  AdminAuth,
  Auth,
  CurrentUser,
  MaybeCurrentUser,
  OptionalAuth,
} from "#src/auth/infrastructure/http/authentication.middleware.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Effect, Layer, Option, Redacted } from "effect";

// Un middleware ne peut rien réclamer par requête : on capture les ports une fois, à la construction.
const capturePorts = Effect.context<UserRepository | TokenService>();

export const AuthenticationLive = Layer.effect(
  Auth,
  Effect.gen(function* () {
    const ports = yield* capturePorts;
    return Auth.of({
      bearer: Effect.fn("Auth.bearer")(function* (httpEffect, { credential }) {
        const user = yield* authenticateToken(credential).pipe(Effect.provideContext(ports));
        return yield* Effect.provideService(httpEffect, CurrentUser, user);
      }),
    });
  }),
);

export const AdminAuthenticationLive = Layer.effect(
  AdminAuth,
  Effect.gen(function* () {
    const ports = yield* capturePorts;
    return AdminAuth.of({
      bearer: Effect.fn("AdminAuth.bearer")(function* (httpEffect, { credential }) {
        const user = yield* authenticateToken(credential).pipe(Effect.provideContext(ports));
        if (user.role !== "admin") {
          return yield* new ForbiddenError({ message: "Insufficient role" });
        }
        return yield* Effect.provideService(httpEffect, CurrentUser, user);
      }),
    });
  }),
);

export const OptionalAuthenticationLive = Layer.effect(
  OptionalAuth,
  Effect.gen(function* () {
    const ports = yield* capturePorts;
    return OptionalAuth.of({
      bearer: Effect.fn("OptionalAuth.bearer")(function* (httpEffect, { credential }) {
        // Sans en-tête Authorization, Effect passe un credential vide.
        const user =
          Redacted.value(credential) === ""
            ? Option.none()
            : Option.some(yield* authenticateToken(credential).pipe(Effect.provideContext(ports)));
        return yield* Effect.provideService(httpEffect, MaybeCurrentUser, user);
      }),
    });
  }),
);
