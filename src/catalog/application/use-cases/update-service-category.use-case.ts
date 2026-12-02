import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type {
  CreateServiceCategory,
  ServiceCategoryId,
} from "#src/catalog/domain/service-category.entity.ts";
import { Effect } from "effect";

export const updateServiceCategory = Effect.fn("updateServiceCategory")(function* (
  businessId: BusinessId,
  id: ServiceCategoryId,
  data: CreateServiceCategory,
) {
  return yield* (yield* CatalogRepository).updateCategory(businessId, id, data);
});
