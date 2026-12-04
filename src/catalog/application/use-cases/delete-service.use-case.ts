import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceId, ServiceRemoval } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

export const deleteService = Effect.fn("deleteService")(function* (
  businessId: BusinessId,
  id: ServiceId,
) {
  const catalogRepository = yield* CatalogRepository;
  const services = yield* catalogRepository.findServices(businessId);
  if (!services.some((service) => service.id === id && !service.archived))
    return yield* new ServiceNotFoundError({ message: "Service not found" });
  if (yield* (yield* BookingRepository).hasAppointments(businessId, { serviceId: id })) {
    yield* catalogRepository.archiveService(businessId, id);
    return "archived" satisfies ServiceRemoval;
  }
  yield* catalogRepository.deleteService(businessId, id);
  return "deleted" satisfies ServiceRemoval;
});
