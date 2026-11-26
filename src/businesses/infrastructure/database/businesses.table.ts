import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const BUSINESSES_NAME_UNIQUE_CONSTRAINT = "businesses_name_unique_constraint";

export const businessesTable = pgTable("businesses", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull().unique(BUSINESSES_NAME_UNIQUE_CONSTRAINT),
  description: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type BusinessRow = typeof businessesTable.$inferSelect;
