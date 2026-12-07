import { AdminAuth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import {
  InvalidOrderError,
  ServiceCategoryNameTakenError,
  ServiceCategoryNotFoundError,
  ServiceNotFoundError,
} from "#src/catalog/domain/catalog.errors.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { CreateServiceCategoryDto } from "#src/catalog/infrastructure/http/dtos/requests/create-service-category.dto.ts";
import { CreateServiceDto } from "#src/catalog/infrastructure/http/dtos/requests/create-service.dto.ts";
import { OrderServiceCategoriesDto } from "#src/catalog/infrastructure/http/dtos/requests/order-service-categories.dto.ts";
import { OrderServicesDto } from "#src/catalog/infrastructure/http/dtos/requests/order-services.dto.ts";
import { UpdateServiceDto } from "#src/catalog/infrastructure/http/dtos/requests/update-service.dto.ts";
import { GetCatalogDto } from "#src/catalog/infrastructure/http/dtos/responses/get-catalog.dto.ts";
import { DeleteServiceResultDto } from "#src/catalog/infrastructure/http/dtos/responses/delete-service-result.dto.ts";
import { GetServiceCategoryDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service-category.dto.ts";
import { GetPublicCatalogDto } from "#src/catalog/infrastructure/http/dtos/responses/get-public-catalog.dto.ts";
import { GetServiceDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service.dto.ts";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

const business = { businessId: BusinessId };
const category = { ...business, categoryId: ServiceCategoryId };
const service = { ...business, serviceId: ServiceId };

export class CatalogApi extends HttpApiGroup.make("catalog")
  .add(
    HttpApiEndpoint.get("getCatalog", "/catalog", {
      params: business,
      success: GetCatalogDto,
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Get a business's services grouped by category, in order"),
    HttpApiEndpoint.get("getPublicCatalog", "/catalog/public", {
      params: business,
      success: GetPublicCatalogDto,
      error: BusinessNotFoundError,
    }).annotate(
      OpenApi.Summary,
      "Get the services shown to customers, grouped by category, without empty categories",
    ),
    HttpApiEndpoint.post("createCategory", "/categories", {
      params: business,
      payload: CreateServiceCategoryDto,
      success: GetServiceCategoryDto,
      error: [BusinessNotFoundError, ServiceCategoryNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Create a service category at the end of the list"),
    HttpApiEndpoint.put("orderCategories", "/categories/order", {
      params: business,
      payload: OrderServiceCategoriesDto,
      error: InvalidOrderError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Reorder every service category of a business"),
    HttpApiEndpoint.patch("updateCategory", "/categories/:categoryId", {
      params: category,
      payload: CreateServiceCategoryDto,
      success: GetServiceCategoryDto,
      error: [ServiceCategoryNotFoundError, ServiceCategoryNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Rename a service category"),
    HttpApiEndpoint.delete("deleteCategory", "/categories/:categoryId", {
      params: category,
      error: ServiceCategoryNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Delete a service category; its services become uncategorized"),
    HttpApiEndpoint.post("createService", "/services", {
      params: business,
      payload: CreateServiceDto,
      success: GetServiceDto,
      error: [BusinessNotFoundError, ServiceCategoryNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Create a service at the end of its section"),
    HttpApiEndpoint.put("orderServices", "/services/order", {
      params: business,
      payload: OrderServicesDto,
      error: InvalidOrderError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Reorder every service of one section"),
    HttpApiEndpoint.patch("updateService", "/services/:serviceId", {
      params: service,
      payload: UpdateServiceDto,
      success: GetServiceDto,
      error: [ServiceNotFoundError, ServiceCategoryNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Update a service; a new category moves it to the end"),
    HttpApiEndpoint.delete("deleteService", "/services/:serviceId", {
      params: service,
      success: DeleteServiceResultDto,
      error: ServiceNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Delete a service, or archive it when appointments reference it"),
    HttpApiEndpoint.post("restoreService", "/services/:serviceId/restore", {
      params: service,
      success: GetServiceDto,
      error: ServiceNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Restore an archived service at the end of its section"),
  )
  .prefix("/businesses/:businessId") {}
