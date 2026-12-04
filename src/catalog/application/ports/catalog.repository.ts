import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import type {
  ServiceCategoryNameTakenError,
  ServiceCategoryNotFoundError,
  ServiceNotFoundError,
} from "#src/catalog/domain/catalog.errors.ts";
import type {
  CreateService,
  Service,
  ServiceId,
  UpdateService,
} from "#src/catalog/domain/service.entity.ts";
import type {
  CreateServiceCategory,
  ServiceCategory,
  ServiceCategoryId,
} from "#src/catalog/domain/service-category.entity.ts";
import { Context, type Effect } from "effect";

export class CatalogRepository extends Context.Service<
  CatalogRepository,
  {
    readonly findCategories: (businessId: BusinessId) => Effect.Effect<ServiceCategory[]>;
    readonly findServices: (businessId: BusinessId) => Effect.Effect<Service[]>;
    readonly createCategory: (
      businessId: BusinessId,
      data: CreateServiceCategory,
    ) => Effect.Effect<ServiceCategory, ServiceCategoryNameTakenError>;
    readonly updateCategory: (
      businessId: BusinessId,
      id: ServiceCategoryId,
      data: CreateServiceCategory,
    ) => Effect.Effect<
      ServiceCategory,
      ServiceCategoryNameTakenError | ServiceCategoryNotFoundError
    >;
    readonly deleteCategory: (
      businessId: BusinessId,
      id: ServiceCategoryId,
    ) => Effect.Effect<void, ServiceCategoryNotFoundError>;
    readonly reorderCategories: (
      businessId: BusinessId,
      ids: readonly ServiceCategoryId[],
    ) => Effect.Effect<void>;
    readonly createService: (businessId: BusinessId, data: CreateService) => Effect.Effect<Service>;
    readonly updateService: (
      businessId: BusinessId,
      id: ServiceId,
      data: UpdateService,
    ) => Effect.Effect<Service, ServiceNotFoundError>;
    readonly archiveService: (businessId: BusinessId, id: ServiceId) => Effect.Effect<void>;
    readonly restoreService: (
      businessId: BusinessId,
      id: ServiceId,
    ) => Effect.Effect<Service, ServiceNotFoundError>;
    readonly deleteService: (
      businessId: BusinessId,
      id: ServiceId,
    ) => Effect.Effect<void, ServiceNotFoundError>;
    readonly reorderServices: (
      businessId: BusinessId,
      ids: readonly ServiceId[],
    ) => Effect.Effect<void>;
  }
>()("catalog/CatalogRepository") {}
