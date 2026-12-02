import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { isPermutationOf } from "#src/catalog/domain/catalog.entity.ts";
import { InvalidOrderError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { Effect } from "effect";

export const reorderServiceCategories = Effect.fn("reorderServiceCategories")(function* (
  businessId: BusinessId,
  ids: readonly ServiceCategoryId[],
) {
  const catalogRepository = yield* CatalogRepository;
  const categories = yield* catalogRepository.findCategories(businessId);
  if (
    !isPermutationOf(
      categories.map((category) => category.id),
      ids,
    )
  )
    return yield* new InvalidOrderError({
      message: "ids must list every category of the business exactly once",
    });
  yield* catalogRepository.reorderCategories(businessId, ids);
});
