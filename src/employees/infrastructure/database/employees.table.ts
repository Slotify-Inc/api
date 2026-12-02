import type { OpeningHours } from "#src/businesses/domain/business-settings.ts";
import { businessesTable } from "#src/businesses/infrastructure/database/businesses.table.ts";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const EMPLOYEES_NAME_UNIQUE_CONSTRAINT = "employees_business_name_unique";

export const employeesTable = pgTable(
  "employees",
  {
    id: uuid().primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    name: text().notNull(),
    color: text().notNull(),
    active: boolean().notNull().default(true),
    openingHours: jsonb("opening_hours").$type<OpeningHours>(),
    position: integer().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [unique(EMPLOYEES_NAME_UNIQUE_CONSTRAINT).on(table.businessId, table.name)],
);

export type EmployeeRow = typeof employeesTable.$inferSelect;
