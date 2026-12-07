import {
  DEFAULT_BUSINESS_SETTINGS,
  type OpeningHours,
  type SlotInterval,
} from "#src/businesses/domain/business-settings.ts";
import { sql } from "drizzle-orm";
import { integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const BUSINESSES_NAME_UNIQUE_CONSTRAINT = "businesses_name_unique_constraint";
export const BUSINESSES_SINGLE_ACTIVE_CONSTRAINT = "businesses_single_active_constraint";

export const businessesTable = pgTable(
  "businesses",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    description: text().notNull(),
    position: integer().notNull().default(0),
    timezone: text().notNull().default(DEFAULT_BUSINESS_SETTINGS.timezone),
    slotInterval: integer("slot_interval")
      .$type<SlotInterval>()
      .notNull()
      .default(DEFAULT_BUSINESS_SETTINGS.slotInterval),
    openingHours: jsonb("opening_hours")
      .$type<OpeningHours>()
      .notNull()
      .default(DEFAULT_BUSINESS_SETTINGS.openingHours),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex(BUSINESSES_NAME_UNIQUE_CONSTRAINT)
      .on(table.name)
      .where(sql`${table.archivedAt} is null`),
    uniqueIndex(BUSINESSES_SINGLE_ACTIVE_CONSTRAINT)
      .on(sql`(true)`)
      .where(sql`${table.archivedAt} is null`),
  ],
);

export type BusinessRow = typeof businessesTable.$inferSelect;
