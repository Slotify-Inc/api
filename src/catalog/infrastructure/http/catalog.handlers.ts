import { Api } from "#src/_shared/http/api.ts";
import type { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { createService } from "#src/catalog/application/use-cases/create-service.use-case.ts";
import { createServiceCategory } from "#src/catalog/application/use-cases/create-service-category.use-case.ts";
import { deleteService } from "#src/catalog/application/use-cases/delete-service.use-case.ts";
import { deleteServiceCategory } from "#src/catalog/application/use-cases/delete-service-category.use-case.ts";
import { getCatalog } from "#src/catalog/application/use-cases/get-catalog.use-case.ts";
import { reorderServiceCategories } from "#src/catalog/application/use-cases/reorder-service-categories.use-case.ts";
import { reorderServices } from "#src/catalog/application/use-cases/reorder-services.use-case.ts";
import { updateService } from "#src/catalog/application/use-cases/update-service.use-case.ts";
import { updateServiceCategory } from "#src/catalog/application/use-cases/update-service-category.use-case.ts";
import type { Service } from "#src/catalog/domain/service.entity.ts";
import type { ServiceCategory } from "#src/catalog/domain/service-category.entity.ts";
import {
  GetCatalogDto,
  GetCatalogSectionDto,
} from "#src/catalog/infrastructure/http/dtos/responses/get-catalog.dto.ts";
import { GetServiceDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service.dto.ts";
import { GetServiceCategoryDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service-category.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetServiceDto = (service: Service) => new GetServiceDto(service);
const toGetServiceCategoryDto = ({ id, name }: ServiceCategory) =>
  new GetServiceCategoryDto({ id, name });

export const CatalogHandlersLive = HttpApiBuilder.group(Api, "catalog", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<BusinessRepository | CatalogRepository>();
    const run = Effect.provideContext(ports);

    return handlers.handleAll({
      getCatalog: Effect.fn("catalog.getCatalog")(function* ({ params: { businessId } }) {
        const catalog = yield* run(getCatalog(businessId));
        return new GetCatalogDto({
          categories: catalog.sections.map(
            ({ category, services }) =>
              new GetCatalogSectionDto({
                id: category.id,
                name: category.name,
                services: services.map(toGetServiceDto),
              }),
          ),
          uncategorized: catalog.uncategorized.map(toGetServiceDto),
        });
      }),

      createCategory: Effect.fn("catalog.createCategory")(function* ({
        params: { businessId },
        payload,
      }) {
        return toGetServiceCategoryDto(yield* run(createServiceCategory(businessId, payload)));
      }),

      orderCategories: Effect.fn("catalog.orderCategories")(function* ({
        params: { businessId },
        payload,
      }) {
        yield* run(reorderServiceCategories(businessId, payload.ids));
      }),

      updateCategory: Effect.fn("catalog.updateCategory")(function* ({
        params: { businessId, categoryId },
        payload,
      }) {
        return toGetServiceCategoryDto(
          yield* run(updateServiceCategory(businessId, categoryId, payload)),
        );
      }),

      deleteCategory: Effect.fn("catalog.deleteCategory")(function* ({
        params: { businessId, categoryId },
      }) {
        yield* run(deleteServiceCategory(businessId, categoryId));
      }),

      createService: Effect.fn("catalog.createService")(function* ({
        params: { businessId },
        payload,
      }) {
        return toGetServiceDto(yield* run(createService(businessId, payload)));
      }),

      orderServices: Effect.fn("catalog.orderServices")(function* ({
        params: { businessId },
        payload,
      }) {
        yield* run(reorderServices(businessId, payload.categoryId, payload.ids));
      }),

      updateService: Effect.fn("catalog.updateService")(function* ({
        params: { businessId, serviceId },
        payload,
      }) {
        return toGetServiceDto(yield* run(updateService(businessId, serviceId, payload)));
      }),

      deleteService: Effect.fn("catalog.deleteService")(function* ({
        params: { businessId, serviceId },
      }) {
        yield* run(deleteService(businessId, serviceId));
      }),
    });
  }),
);
