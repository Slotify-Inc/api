import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

export const deleteService = Effect.fn("deleteService")(function* (
  businessId: BusinessId,
  id: ServiceId,
) {
  return yield* (yield* CatalogRepository).deleteService(businessId, id);
});
