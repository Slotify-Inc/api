import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { Effect } from "effect";

export const deleteServiceCategory = Effect.fn("deleteServiceCategory")(function* (
  businessId: BusinessId,
  id: ServiceCategoryId,
) {
  return yield* (yield* CatalogRepository).deleteCategory(businessId, id);
});
