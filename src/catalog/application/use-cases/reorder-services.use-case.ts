import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { isPermutationOf } from "#src/catalog/domain/catalog.entity.ts";
import { InvalidOrderError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import type { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { Effect } from "effect";

export const reorderServices = Effect.fn("reorderServices")(function* (
  businessId: BusinessId,
  categoryId: ServiceCategoryId | null,
  ids: readonly ServiceId[],
) {
  const catalogRepository = yield* CatalogRepository;
  const services = yield* catalogRepository.findServices(businessId);
  const section = services.filter(
    (service) => !service.archived && service.categoryId === categoryId,
  );
  if (
    !isPermutationOf(
      section.map((service) => service.id),
      ids,
    )
  )
    return yield* new InvalidOrderError({
      message: "ids must list every service of the section exactly once",
    });
  yield* catalogRepository.reorderServices(businessId, ids);
});
