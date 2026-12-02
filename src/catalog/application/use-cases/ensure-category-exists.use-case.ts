import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ServiceCategoryNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { Effect } from "effect";

export const ensureCategoryExists = Effect.fn("ensureCategoryExists")(function* (
  businessId: BusinessId,
  categoryId: ServiceCategoryId | null | undefined,
) {
  if (categoryId === null || categoryId === undefined) return;
  const categories = yield* (yield* CatalogRepository).findCategories(businessId);
  if (!categories.some((category) => category.id === categoryId))
    return yield* new ServiceCategoryNotFoundError({ message: "Category not found" });
});
