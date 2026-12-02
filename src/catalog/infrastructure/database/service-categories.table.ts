import { businessesTable } from "#src/businesses/infrastructure/database/businesses.table.ts";
import { integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const SERVICE_CATEGORIES_NAME_UNIQUE_CONSTRAINT = "service_categories_business_name_unique";

export const serviceCategoriesTable = pgTable(
  "service_categories",
  {
    id: uuid().primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    name: text().notNull(),
    position: integer().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [unique(SERVICE_CATEGORIES_NAME_UNIQUE_CONSTRAINT).on(table.businessId, table.name)],
);

export type ServiceCategoryRow = typeof serviceCategoriesTable.$inferSelect;
