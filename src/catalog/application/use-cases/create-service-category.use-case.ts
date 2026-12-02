import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { CreateServiceCategory } from "#src/catalog/domain/service-category.entity.ts";
import { Effect } from "effect";

export const createServiceCategory = Effect.fn("createServiceCategory")(function* (
  businessId: BusinessId,
  data: CreateServiceCategory,
) {
  yield* (yield* BusinessRepository).findById(businessId);
  return yield* (yield* CatalogRepository).createCategory(businessId, data);
});
