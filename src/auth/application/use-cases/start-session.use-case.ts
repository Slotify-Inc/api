import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import { TokenService } from "#src/auth/application/ports/token.service.ts";
import type { RefreshTokenFamilyId, Session } from "#src/auth/domain/auth.entity.ts";
import type { UserId } from "#src/users/domain/user.entity.ts";
import { DateTime, Duration, Effect } from "effect";

export const REFRESH_TOKEN_TTL = Duration.days(30);

export const startSession = Effect.fn("startSession")(function* (
  userId: UserId,
  familyId?: RefreshTokenFamilyId,
) {
  const tokens = yield* TokenService;
  const refreshTokens = yield* RefreshTokenRepository;
  const refreshToken = yield* tokens.generateRefreshToken();
  const refreshTokenExpiresAt = DateTime.addDuration(yield* DateTime.now, REFRESH_TOKEN_TTL);
  yield* refreshTokens.create({
    userId,
    familyId,
    tokenHash: yield* tokens.hashRefreshToken(refreshToken),
    expiresAt: refreshTokenExpiresAt,
  });
  const accessToken = yield* tokens.issue(userId);
  const session: Session = { accessToken, refreshToken, refreshTokenExpiresAt };
  return session;
});
