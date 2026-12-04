import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

export const restoreService = Effect.fn("restoreService")(function* (
  businessId: BusinessId,
  id: ServiceId,
) {
  return yield* (yield* CatalogRepository).restoreService(businessId, id);
});
