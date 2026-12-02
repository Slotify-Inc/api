import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import { TokenService } from "#src/auth/application/ports/token.service.ts";
import { Effect, Option, type Redacted } from "effect";

export const endSession = Effect.fn("endSession")(function* (
  refreshToken: Redacted.Redacted<string>,
) {
  const tokens = yield* TokenService;
  const refreshTokens = yield* RefreshTokenRepository;
  const stored = yield* refreshTokens.findByHash(yield* tokens.hashRefreshToken(refreshToken));
  if (Option.isSome(stored)) yield* refreshTokens.revokeFamily(stored.value.familyId);
});
