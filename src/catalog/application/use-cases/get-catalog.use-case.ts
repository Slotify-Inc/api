import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { Catalog } from "#src/catalog/domain/catalog.entity.ts";
import { Effect } from "effect";

export const getCatalog = Effect.fn("getCatalog")(function* (businessId: BusinessId) {
  yield* (yield* BusinessRepository).findById(businessId);
  const catalogRepository = yield* CatalogRepository;
  const [categories, all] = yield* Effect.all([
    catalogRepository.findCategories(businessId),
    catalogRepository.findServices(businessId),
  ]);
  const services = all.filter((service) => !service.archived);
  return {
    sections: categories.map((category) => ({
      category,
      services: services.filter((service) => service.categoryId === category.id),
    })),
    uncategorized: services.filter((service) => service.categoryId === null),
    archived: all.filter((service) => service.archived),
  } satisfies Catalog;
});
