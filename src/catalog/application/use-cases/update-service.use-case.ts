import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ensureCategoryExists } from "#src/catalog/application/use-cases/ensure-category-exists.use-case.ts";
import type { ServiceId, UpdateService } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

export const updateService = Effect.fn("updateService")(function* (
  businessId: BusinessId,
  id: ServiceId,
  data: UpdateService,
) {
  yield* ensureCategoryExists(businessId, data.categoryId);
  return yield* (yield* CatalogRepository).updateService(businessId, id, data);
});
