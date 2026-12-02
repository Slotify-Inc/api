import { Layer } from "effect";
import { AvailabilityHandlersLive } from "#src/availability/infrastructure/http/availability.handlers.ts";
import { EmployeesPortsLive } from "#src/employees/employees.layer.ts";

export const AvailabilityLive = AvailabilityHandlersLive.pipe(Layer.provide(EmployeesPortsLive));
