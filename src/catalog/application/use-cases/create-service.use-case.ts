import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ensureCategoryExists } from "#src/catalog/application/use-cases/ensure-category-exists.use-case.ts";
import type { CreateService } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

export const createService = Effect.fn("createService")(function* (
  businessId: BusinessId,
  data: CreateService,
) {
  yield* (yield* BusinessRepository).findById(businessId);
  yield* ensureCategoryExists(businessId, data.categoryId);
  return yield* (yield* CatalogRepository).createService(businessId, data);
});
