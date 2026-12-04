import { businessesTable } from "#src/businesses/infrastructure/database/businesses.table.ts";
import { integer, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const closuresTable = pgTable(
  "closures",
  {
    id: uuid().primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    number: integer().notNull(),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }).notNull(),
    revenueCents: integer("revenue_cents").notNull(),
    cashCents: integer("cash_cents").notNull(),
    cardCents: integer("card_cents").notNull(),
    checkCents: integer("check_cents").notNull(),
    paidCount: integer("paid_count").notNull(),
  },
  (table) => [unique("closures_business_number_unique").on(table.businessId, table.number)],
);

export type ClosureRow = typeof closuresTable.$inferSelect;
