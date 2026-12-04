import { DrizzleBookingRepositoryLive } from "#src/bookings/infrastructure/database/drizzle-booking.repository.ts";
import { CatalogPortsLive } from "#src/catalog/catalog.layer.ts";
import { DrizzleEmployeeRepositoryLive } from "#src/employees/infrastructure/database/drizzle-employee.repository.ts";
import { EmployeesHandlersLive } from "#src/employees/infrastructure/http/employees.handlers.ts";
import { Layer } from "effect";

export const EmployeesPortsLive = Layer.mergeAll(DrizzleEmployeeRepositoryLive, CatalogPortsLive);

export const EmployeesLive = EmployeesHandlersLive.pipe(
  Layer.provide(Layer.mergeAll(EmployeesPortsLive, DrizzleBookingRepositoryLive)),
);
