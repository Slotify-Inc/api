import type { Session } from "#src/auth/domain/auth.entity.ts";
import { DateTime } from "effect";
import { HttpApiBuilder, HttpApiSecurity } from "effect/http-api";

const refreshTokenCookie = HttpApiSecurity.apiKey({ key: "slotify_refresh_token", in: "cookie" });

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: "/api/v1/auth",
} as const;

export const readRefreshTokenCookie = HttpApiBuilder.securityDecode(refreshTokenCookie);

export const setRefreshTokenCookie = (session: Session) =>
  HttpApiBuilder.securitySetCookie(refreshTokenCookie, session.refreshToken, {
    ...cookieOptions,
    expires: DateTime.toDateUtc(session.refreshTokenExpiresAt),
  });

export const clearRefreshTokenCookie = HttpApiBuilder.securitySetCookie(refreshTokenCookie, "", {
  ...cookieOptions,
  maxAge: 0,
});
