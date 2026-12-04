import { DrizzleBookingRepositoryLive } from "#src/bookings/infrastructure/database/drizzle-booking.repository.ts";
import { DrizzleClosureRepositoryLive } from "#src/bookings/infrastructure/database/drizzle-closure.repository.ts";
import { BookingsHandlersLive } from "#src/bookings/infrastructure/http/bookings.handlers.ts";
import { EmployeesPortsLive } from "#src/employees/employees.layer.ts";
import { UsersPortsLive } from "#src/users/users.layer.ts";
import { Layer } from "effect";

export const BookingsPortsLive = Layer.mergeAll(
  DrizzleBookingRepositoryLive,
  DrizzleClosureRepositoryLive,
  EmployeesPortsLive,
  UsersPortsLive,
);

export const BookingsLive = BookingsHandlersLive.pipe(Layer.provide(BookingsPortsLive));
