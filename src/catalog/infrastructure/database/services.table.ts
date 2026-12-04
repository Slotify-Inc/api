import { businessesTable } from "#src/businesses/infrastructure/database/businesses.table.ts";
import { serviceCategoriesTable } from "#src/catalog/infrastructure/database/service-categories.table.ts";
import { boolean, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const servicesTable = pgTable(
  "services",
  {
    id: uuid().primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => serviceCategoriesTable.id, {
      onDelete: "set null",
    }),
    name: text().notNull(),
    description: text().notNull().default(""),
    durationMinutes: integer("duration_minutes").notNull(),
    priceCents: integer("price_cents").notNull(),
    visible: boolean().notNull().default(true),
    bookable: boolean().notNull().default(true),
    position: integer().notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("services_business_id_index").on(table.businessId)],
);

export type ServiceRow = typeof servicesTable.$inferSelect;
