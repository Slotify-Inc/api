import { computeSlots } from "#src/availability/domain/availability.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import type { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { EmployeeNotFoundError } from "#src/employees/domain/employee.errors.ts";
import { DateTime, Effect } from "effect";

export const getAvailability = Effect.fn("getAvailability")(function* (
  businessId: BusinessId,
  query: { readonly serviceId: ServiceId; readonly date: string; readonly employeeId?: EmployeeId },
) {
  const business = yield* (yield* BusinessRepository).findById(businessId);
  const services = yield* (yield* CatalogRepository).findServices(businessId);
  const service = services.find((candidate) => candidate.id === query.serviceId);
  if (service === undefined)
    return yield* new ServiceNotFoundError({ message: "Service not found" });

  const employees = (yield* (yield* EmployeeRepository).findAll(businessId)).filter(
    (employee) => query.employeeId === undefined || employee.id === query.employeeId,
  );
  if (query.employeeId !== undefined && employees.length === 0)
    return yield* new EmployeeNotFoundError({ message: "Employee not found" });

  return computeSlots({
    date: query.date,
    timezone: business.timezone,
    slotInterval: business.slotInterval,
    openingHours: business.openingHours,
    employees,
    serviceId: service.id,
    durationMinutes: service.durationMinutes,
    now: yield* DateTime.now,
  });
});
