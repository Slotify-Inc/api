import { businessesTable } from "#src/businesses/infrastructure/database/businesses.table.ts";
import { servicesTable } from "#src/catalog/infrastructure/database/services.table.ts";
import { employeesTable } from "#src/employees/infrastructure/database/employees.table.ts";
import { usersTable } from "#src/users/infrastructure/database/users.table.ts";
import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const BOOKINGS_NO_OVERLAP_CONSTRAINT = "bookings_employee_no_overlap";

export const bookingsTable = pgTable(
  "bookings",
  {
    id: uuid().primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employeesTable.id, { onDelete: "cascade" }),
    kind: text().$type<"appointment" | "block">().notNull(),
    serviceId: uuid("service_id").references(() => servicesTable.id, { onDelete: "set null" }),
    customerId: uuid("customer_id").references(() => usersTable.id, { onDelete: "set null" }),
    customerName: text("customer_name"),
    customerPhone: text("customer_phone"),
    note: text().notNull().default(""),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("bookings_business_starts_at_idx").on(table.businessId, table.startsAt),
    index("bookings_customer_id_idx").on(table.customerId),
    check("bookings_ends_after_starts", sql`${table.endsAt} > ${table.startsAt}`),
  ],
);

export type BookingRow = typeof bookingsTable.$inferSelect;
