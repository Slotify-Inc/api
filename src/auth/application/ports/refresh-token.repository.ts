import type {
  CreateRefreshToken,
  RefreshToken,
  RefreshTokenFamilyId,
  RefreshTokenId,
} from "#src/auth/domain/auth.entity.ts";
import type { UserId } from "#src/users/domain/user.entity.ts";
import { Context, type Effect, type Option } from "effect";

export class RefreshTokenRepository extends Context.Service<
  RefreshTokenRepository,
  {
    readonly create: (data: CreateRefreshToken) => Effect.Effect<RefreshToken>;
    readonly findByHash: (tokenHash: string) => Effect.Effect<Option.Option<RefreshToken>>;
    readonly revoke: (id: RefreshTokenId) => Effect.Effect<boolean>;
    readonly revokeFamily: (familyId: RefreshTokenFamilyId) => Effect.Effect<void>;
    readonly revokeAllForUser: (userId: UserId) => Effect.Effect<void>;
    readonly deleteExpired: () => Effect.Effect<void>;
  }
>()("auth/RefreshTokenRepository") {}
