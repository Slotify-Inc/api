import { usersTable } from "#src/users/infrastructure/database/users.table.ts";
import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const REFRESH_TOKENS_HASH_UNIQUE_CONSTRAINT = "refresh_tokens_token_hash_unique_constraint";

export const refreshTokensTable = pgTable(
  "refresh_tokens",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    familyId: uuid("family_id").notNull().defaultRandom(),
    tokenHash: text("token_hash").notNull().unique(REFRESH_TOKENS_HASH_UNIQUE_CONSTRAINT),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("refresh_tokens_user_id_idx").on(table.userId),
    index("refresh_tokens_family_id_idx").on(table.familyId),
    index("refresh_tokens_expires_at_idx").on(table.expiresAt),
  ],
);

export type RefreshTokenRow = typeof refreshTokensTable.$inferSelect;
