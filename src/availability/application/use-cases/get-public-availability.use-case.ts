import { getAvailability } from "#src/availability/application/use-cases/get-availability.use-case.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import { isBookableOnline, type ServiceId } from "#src/catalog/domain/service.entity.ts";
import type { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { Effect } from "effect";

export const getPublicAvailability = Effect.fn("getPublicAvailability")(function* (
  businessId: BusinessId,
  query: { readonly serviceId: ServiceId; readonly date: string; readonly employeeId?: EmployeeId },
) {
  const services = yield* (yield* CatalogRepository).findServices(businessId);
  const service = services.find((candidate) => candidate.id === query.serviceId);
  if (service === undefined || !isBookableOnline(service))
    return yield* new ServiceNotFoundError({ message: "Service not found" });
  return yield* getAvailability(businessId, query);
});
