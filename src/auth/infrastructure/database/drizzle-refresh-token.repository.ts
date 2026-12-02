import { Database } from "#src/_shared/database/database.service.ts";
import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import {
  type CreateRefreshToken,
  RefreshToken,
  RefreshTokenFamilyId,
  RefreshTokenId,
} from "#src/auth/domain/auth.entity.ts";
import {
  refreshTokensTable,
  type RefreshTokenRow,
} from "#src/auth/infrastructure/database/refresh-tokens.table.ts";
import { UserId } from "#src/users/domain/user.entity.ts";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { DateTime, Effect, Layer, Option } from "effect";

const toRefreshToken = (row: RefreshTokenRow): RefreshToken =>
  new RefreshToken({
    id: RefreshTokenId.make(row.id),
    userId: UserId.make(row.userId),
    familyId: RefreshTokenFamilyId.make(row.familyId),
    expiresAt: DateTime.fromDateUnsafe(row.expiresAt),
    revoked: row.revokedAt !== null,
  });

export const DrizzleRefreshTokenRepositoryLive = Layer.effect(
  RefreshTokenRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const create = Effect.fn("RefreshTokenRepository.create")(function* (data: CreateRefreshToken) {
      const rows = yield* db
        .insert(refreshTokensTable)
        .values({
          userId: data.userId,
          familyId: data.familyId,
          tokenHash: data.tokenHash,
          expiresAt: DateTime.toDateUtc(data.expiresAt),
        })
        .returning()
        .pipe(Effect.orDie);
      const row = rows[0];
      if (row === undefined) return yield* Effect.die("INSERT ... RETURNING returned no rows");
      return toRefreshToken(row);
    });

    const findByHash = Effect.fn("RefreshTokenRepository.findByHash")(function* (
      tokenHash: string,
    ) {
      const rows = yield* db
        .select()
        .from(refreshTokensTable)
        .where(eq(refreshTokensTable.tokenHash, tokenHash))
        .pipe(Effect.orDie);
      return Option.fromNullishOr(rows[0]).pipe(Option.map(toRefreshToken));
    });

    const revoke = Effect.fn("RefreshTokenRepository.revoke")(function* (id: RefreshTokenId) {
      const rows = yield* db
        .update(refreshTokensTable)
        .set({ revokedAt: sql`now()` })
        .where(and(eq(refreshTokensTable.id, id), isNull(refreshTokensTable.revokedAt)))
        .returning({ id: refreshTokensTable.id })
        .pipe(Effect.orDie);
      return rows.length > 0;
    });

    const revokeFamily = Effect.fn("RefreshTokenRepository.revokeFamily")(function* (
      familyId: RefreshTokenFamilyId,
    ) {
      yield* db
        .update(refreshTokensTable)
        .set({ revokedAt: sql`now()` })
        .where(and(eq(refreshTokensTable.familyId, familyId), isNull(refreshTokensTable.revokedAt)))
        .pipe(Effect.orDie);
    });

    const revokeAllForUser = Effect.fn("RefreshTokenRepository.revokeAllForUser")(function* (
      userId: UserId,
    ) {
      yield* db
        .update(refreshTokensTable)
        .set({ revokedAt: sql`now()` })
        .where(and(eq(refreshTokensTable.userId, userId), isNull(refreshTokensTable.revokedAt)))
        .pipe(Effect.orDie);
    });

    const deleteExpired = Effect.fn("RefreshTokenRepository.deleteExpired")(function* () {
      yield* db
        .delete(refreshTokensTable)
        .where(lt(refreshTokensTable.expiresAt, sql`now()`))
        .pipe(Effect.orDie);
    });

    return RefreshTokenRepository.of({
      create,
      findByHash,
      revoke,
      revokeFamily,
      revokeAllForUser,
      deleteExpired,
    });
  }),
);
