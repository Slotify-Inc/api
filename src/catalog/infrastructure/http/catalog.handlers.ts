import { Api } from "#src/_shared/http/api.ts";
import type { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { createService } from "#src/catalog/application/use-cases/create-service.use-case.ts";
import { createServiceCategory } from "#src/catalog/application/use-cases/create-service-category.use-case.ts";
import { deleteService } from "#src/catalog/application/use-cases/delete-service.use-case.ts";
import { deleteServiceCategory } from "#src/catalog/application/use-cases/delete-service-category.use-case.ts";
import { getCatalog } from "#src/catalog/application/use-cases/get-catalog.use-case.ts";
import { getPublicCatalog } from "#src/catalog/application/use-cases/get-public-catalog.use-case.ts";
import { reorderServiceCategories } from "#src/catalog/application/use-cases/reorder-service-categories.use-case.ts";
import { restoreService } from "#src/catalog/application/use-cases/restore-service.use-case.ts";
import { reorderServices } from "#src/catalog/application/use-cases/reorder-services.use-case.ts";
import { updateService } from "#src/catalog/application/use-cases/update-service.use-case.ts";
import { updateServiceCategory } from "#src/catalog/application/use-cases/update-service-category.use-case.ts";
import type { Service } from "#src/catalog/domain/service.entity.ts";
import type { ServiceCategory } from "#src/catalog/domain/service-category.entity.ts";
import { DeleteServiceResultDto } from "#src/catalog/infrastructure/http/dtos/responses/delete-service-result.dto.ts";
import {
  GetCatalogDto,
  GetCatalogSectionDto,
} from "#src/catalog/infrastructure/http/dtos/responses/get-catalog.dto.ts";
import {
  GetPublicCatalogDto,
  GetPublicCatalogSectionDto,
  GetPublicServiceDto,
} from "#src/catalog/infrastructure/http/dtos/responses/get-public-catalog.dto.ts";
import { GetServiceDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service.dto.ts";
import { GetServiceCategoryDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service-category.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetServiceDto = (service: Service) => new GetServiceDto(service);
const toGetPublicServiceDto = (service: Service) => new GetPublicServiceDto(service);
const toGetServiceCategoryDto = ({ id, name }: ServiceCategory) =>
  new GetServiceCategoryDto({ id, name });

export const CatalogHandlersLive = HttpApiBuilder.group(Api, "catalog", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<
      BookingRepository | BusinessRepository | CatalogRepository
    >();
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
          archived: catalog.archived.map(toGetServiceDto),
        });
      }),

      getPublicCatalog: Effect.fn("catalog.getPublicCatalog")(function* ({
        params: { businessId },
      }) {
        const catalog = yield* run(getPublicCatalog(businessId));
        return new GetPublicCatalogDto({
          categories: catalog.sections.map(
            ({ category, services }) =>
              new GetPublicCatalogSectionDto({
                id: category.id,
                name: category.name,
                services: services.map(toGetPublicServiceDto),
              }),
          ),
          uncategorized: catalog.uncategorized.map(toGetPublicServiceDto),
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
        return new DeleteServiceResultDto({
          outcome: yield* run(deleteService(businessId, serviceId)),
        });
      }),

      restoreService: Effect.fn("catalog.restoreService")(function* ({
        params: { businessId, serviceId },
      }) {
        return toGetServiceDto(yield* run(restoreService(businessId, serviceId)));
      }),
    });
  }),
);
