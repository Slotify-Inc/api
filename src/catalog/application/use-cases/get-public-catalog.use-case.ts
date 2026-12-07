import { getCatalog } from "#src/catalog/application/use-cases/get-catalog.use-case.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import type { Service } from "#src/catalog/domain/service.entity.ts";
import { Effect } from "effect";

const visibleOnly = (services: readonly Service[]) => services.filter((service) => service.visible);

export const getPublicCatalog = Effect.fn("getPublicCatalog")(function* (businessId: BusinessId) {
  const catalog = yield* getCatalog(businessId);
  return {
    sections: catalog.sections
      .map(({ category, services }) => ({ category, services: visibleOnly(services) }))
      .filter(({ services }) => services.length > 0),
    uncategorized: visibleOnly(catalog.uncategorized),
  };
});
