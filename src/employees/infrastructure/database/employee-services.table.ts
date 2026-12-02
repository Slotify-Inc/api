import { servicesTable } from "#src/catalog/infrastructure/database/services.table.ts";
import { employeesTable } from "#src/employees/infrastructure/database/employees.table.ts";
import { index, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";

export const employeeServicesTable = pgTable(
  "employee_services",
  {
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employeesTable.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => servicesTable.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.employeeId, table.serviceId] }),
    index("employee_services_service_id_index").on(table.serviceId),
  ],
);
