import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import { TokenService } from "#src/auth/application/ports/token.service.ts";
import { startSession } from "#src/auth/application/use-cases/start-session.use-case.ts";
import { UnauthorizedError } from "#src/auth/domain/auth.errors.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { DateTime, Effect, Option, type Redacted } from "effect";

const invalidToken = () => new UnauthorizedError({ message: "Invalid or expired refresh token" });

export const refreshSession = Effect.fn("refreshSession")(function* (
  refreshToken: Redacted.Redacted<string>,
) {
  const tokens = yield* TokenService;
  const refreshTokens = yield* RefreshTokenRepository;
  const usersRepository = yield* UserRepository;

  const stored = yield* refreshTokens.findByHash(yield* tokens.hashRefreshToken(refreshToken));
  if (Option.isNone(stored)) return yield* invalidToken();
  const current = stored.value;

  if (current.revoked || !(yield* refreshTokens.revoke(current.id))) {
    yield* refreshTokens.revokeFamily(current.familyId);
    return yield* invalidToken();
  }
  if (DateTime.isLessThanOrEqualTo(current.expiresAt, yield* DateTime.now)) {
    return yield* invalidToken();
  }

  const user = yield* usersRepository.findById(current.userId);
  if (Option.isNone(user)) return yield* invalidToken();
  const session = yield* startSession(current.userId, current.familyId);
  return { user: user.value, session };
});
