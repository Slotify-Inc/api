import { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import type { TokenService } from "#src/auth/application/ports/token.service.ts";
import { verifyPassword } from "#src/auth/application/use-cases/verify-password.use-case.ts";
import { startSession } from "#src/auth/application/use-cases/start-session.use-case.ts";
import type { Session } from "#src/auth/domain/auth.entity.ts";
import type { IncorrectPasswordError } from "#src/auth/domain/auth.errors.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { User, UserId } from "#src/users/domain/user.entity.ts";
import { Context, Effect, Layer, type Redacted } from "effect";

export class AuthService extends Context.Service<
  AuthService,
  {
    readonly hashPassword: (
      password: Redacted.Redacted<string>,
    ) => Effect.Effect<Redacted.Redacted<string>>;
    readonly verifyPassword: (
      user: User,
      password: Redacted.Redacted<string>,
    ) => Effect.Effect<void, IncorrectPasswordError>;
    readonly resetSessions: (userId: UserId) => Effect.Effect<Session>;
  }
>()("auth/AuthService") {
  static readonly layer = Layer.effect(
    AuthService,
    Effect.gen(function* () {
      const ports = yield* Effect.context<
        UserRepository | PasswordHasher | TokenService | RefreshTokenRepository
      >();
      const run = Effect.provideContext(ports);
      const hasher = Context.get(ports, PasswordHasher);
      const refreshTokens = Context.get(ports, RefreshTokenRepository);

      return AuthService.of({
        hashPassword: hasher.hash,
        verifyPassword: (user, password) => run(verifyPassword(user, password)),
        resetSessions: Effect.fn("AuthService.resetSessions")(function* (userId) {
          yield* refreshTokens.revokeAllForUser(userId);
          return yield* run(startSession(userId));
        }),
      });
    }),
  );
}
