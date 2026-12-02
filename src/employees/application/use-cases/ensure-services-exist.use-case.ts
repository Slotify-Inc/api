import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

export const ensureServicesExist = Effect.fn("ensureServicesExist")(function* (
  businessId: BusinessId,
  serviceIds: readonly ServiceId[] | undefined,
) {
  if (serviceIds === undefined || serviceIds.length === 0) return;
  const services = yield* (yield* CatalogRepository).findServices(businessId);
  const known = new Set<string>(services.map((service) => service.id));
  if (!serviceIds.every((id) => known.has(id)))
    return yield* new ServiceNotFoundError({ message: "Service not found" });
});
