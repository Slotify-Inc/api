import { UserId } from "#src/users/domain/user.entity.ts";
import { type DateTime, Schema, type Redacted } from "effect";

export class AccessToken extends Schema.Class<AccessToken>("AccessToken")({
  accessToken: Schema.String,
  tokenType: Schema.Literal("Bearer"),
  expiresIn: Schema.Finite,
}) {}

export const RefreshTokenId = Schema.String.check(Schema.isUUID()).pipe(
  Schema.brand("RefreshTokenId"),
);
export type RefreshTokenId = typeof RefreshTokenId.Type;

export const RefreshTokenFamilyId = Schema.String.check(Schema.isUUID()).pipe(
  Schema.brand("RefreshTokenFamilyId"),
);
export type RefreshTokenFamilyId = typeof RefreshTokenFamilyId.Type;

export class RefreshToken extends Schema.Class<RefreshToken>("RefreshToken")({
  id: RefreshTokenId,
  userId: UserId,
  familyId: RefreshTokenFamilyId,
  expiresAt: Schema.DateTimeUtc,
  revoked: Schema.Boolean,
}) {}

export type CreateRefreshToken = {
  readonly userId: UserId;
  readonly familyId: RefreshTokenFamilyId | undefined;
  readonly tokenHash: string;
  readonly expiresAt: DateTime.Utc;
};

export type Session = {
  readonly accessToken: AccessToken;
  readonly refreshToken: Redacted.Redacted<string>;
  readonly refreshTokenExpiresAt: DateTime.Utc;
};
