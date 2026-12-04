import { Database } from "#src/_shared/database/database.service.ts";
import { isUniqueViolation } from "#src/_shared/database/sql.errors.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import {
  ServiceCategoryNameTakenError,
  ServiceCategoryNotFoundError,
  ServiceNotFoundError,
} from "#src/catalog/domain/catalog.errors.ts";
import {
  type CreateService,
  Service,
  ServiceId,
  type UpdateService,
} from "#src/catalog/domain/service.entity.ts";
import {
  type CreateServiceCategory,
  ServiceCategory,
  ServiceCategoryId,
} from "#src/catalog/domain/service-category.entity.ts";
import {
  SERVICE_CATEGORIES_NAME_UNIQUE_CONSTRAINT,
  serviceCategoriesTable,
  type ServiceCategoryRow,
} from "#src/catalog/infrastructure/database/service-categories.table.ts";
import {
  type ServiceRow,
  servicesTable,
} from "#src/catalog/infrastructure/database/services.table.ts";
import { and, asc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { DateTime, Effect, Layer } from "effect";

const toServiceCategory = (row: ServiceCategoryRow): ServiceCategory =>
  new ServiceCategory({
    id: ServiceCategoryId.make(row.id),
    businessId: BusinessId.make(row.businessId),
    name: row.name,
    position: row.position,
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
    updatedAt: DateTime.fromDateUnsafe(row.updatedAt),
  });

const toService = (row: ServiceRow): Service =>
  new Service({
    id: ServiceId.make(row.id),
    businessId: BusinessId.make(row.businessId),
    categoryId: row.categoryId === null ? null : ServiceCategoryId.make(row.categoryId),
    name: row.name,
    description: row.description,
    durationMinutes: row.durationMinutes,
    priceCents: row.priceCents,
    visible: row.visible,
    bookable: row.bookable,
    position: row.position,
    archived: row.archivedAt !== null,
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
    updatedAt: DateTime.fromDateUnsafe(row.updatedAt),
  });

const categoryNameTaken = (error: { readonly cause: unknown }) =>
  isUniqueViolation(error, SERVICE_CATEGORIES_NAME_UNIQUE_CONSTRAINT)
    ? Effect.fail(new ServiceCategoryNameTakenError({ message: "Category name is already taken" }))
    : Effect.die(error);

const inCategory = (categoryId: string | null) =>
  categoryId === null ? isNull(servicesTable.categoryId) : eq(servicesTable.categoryId, categoryId);

const nextCategoryPosition = (businessId: BusinessId) =>
  sql<number>`(select coalesce(max(${serviceCategoriesTable.position}) + 1, 0) from ${serviceCategoriesTable} where ${serviceCategoriesTable.businessId} = ${businessId})`;

const nextServicePosition = (businessId: BusinessId, categoryId: string | null) =>
  sql<number>`(select coalesce(max(${servicesTable.position}) + 1, 0) from ${servicesTable} where ${and(eq(servicesTable.businessId, businessId), inCategory(categoryId), isNull(servicesTable.archivedAt))})`;

export const DrizzleCatalogRepositoryLive = Layer.effect(
  CatalogRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const findCategories = Effect.fn("CatalogRepository.findCategories")(function* (
      businessId: BusinessId,
    ) {
      const rows = yield* db
        .select()
        .from(serviceCategoriesTable)
        .where(eq(serviceCategoriesTable.businessId, businessId))
        .orderBy(asc(serviceCategoriesTable.position))
        .pipe(Effect.orDie);
      return rows.map(toServiceCategory);
    });

    const findServices = Effect.fn("CatalogRepository.findServices")(function* (
      businessId: BusinessId,
    ) {
      const rows = yield* db
        .select()
        .from(servicesTable)
        .where(eq(servicesTable.businessId, businessId))
        .orderBy(asc(servicesTable.position))
        .pipe(Effect.orDie);
      return rows.map(toService);
    });

    const createCategory = Effect.fn("CatalogRepository.createCategory")(function* (
      businessId: BusinessId,
      data: CreateServiceCategory,
    ) {
      const rows = yield* db
        .insert(serviceCategoriesTable)
        .values({ businessId, name: data.name, position: nextCategoryPosition(businessId) })
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", categoryNameTaken));
      const row = rows[0];
      if (row === undefined) return yield* Effect.die("INSERT ... RETURNING returned no rows");
      return toServiceCategory(row);
    });

    const updateCategory = Effect.fn("CatalogRepository.updateCategory")(function* (
      businessId: BusinessId,
      id: ServiceCategoryId,
      data: CreateServiceCategory,
    ) {
      const rows = yield* db
        .update(serviceCategoriesTable)
        .set({ name: data.name })
        .where(
          and(eq(serviceCategoriesTable.id, id), eq(serviceCategoriesTable.businessId, businessId)),
        )
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", categoryNameTaken));
      const row = rows[0];
      if (row === undefined)
        return yield* new ServiceCategoryNotFoundError({ message: "Category not found" });
      return toServiceCategory(row);
    });

    const deleteCategory = Effect.fn("CatalogRepository.deleteCategory")(function* (
      businessId: BusinessId,
      id: ServiceCategoryId,
    ) {
      const deleted = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            yield* tx
              .update(servicesTable)
              .set({
                categoryId: null,
                position: sql`${servicesTable.position} + ${nextServicePosition(businessId, null)}`,
              })
              .where(
                and(eq(servicesTable.businessId, businessId), eq(servicesTable.categoryId, id)),
              );
            return yield* tx
              .delete(serviceCategoriesTable)
              .where(
                and(
                  eq(serviceCategoriesTable.id, id),
                  eq(serviceCategoriesTable.businessId, businessId),
                ),
              )
              .returning({ id: serviceCategoriesTable.id });
          }),
        )
        .pipe(Effect.orDie);
      if (deleted.length === 0)
        return yield* new ServiceCategoryNotFoundError({ message: "Category not found" });
    });

    const reorderCategories = Effect.fn("CatalogRepository.reorderCategories")(function* (
      businessId: BusinessId,
      ids: readonly ServiceCategoryId[],
    ) {
      yield* db
        .transaction((tx) =>
          Effect.forEach(ids, (id, position) =>
            tx
              .update(serviceCategoriesTable)
              .set({ position })
              .where(
                and(
                  eq(serviceCategoriesTable.id, id),
                  eq(serviceCategoriesTable.businessId, businessId),
                ),
              ),
          ),
        )
        .pipe(Effect.orDie);
    });

    const createService = Effect.fn("CatalogRepository.createService")(function* (
      businessId: BusinessId,
      data: CreateService,
    ) {
      const rows = yield* db
        .insert(servicesTable)
        .values({ ...data, businessId, position: nextServicePosition(businessId, data.categoryId) })
        .returning()
        .pipe(Effect.orDie);
      const row = rows[0];
      if (row === undefined) return yield* Effect.die("INSERT ... RETURNING returned no rows");
      return toService(row);
    });

    const updateService = Effect.fn("CatalogRepository.updateService")(function* (
      businessId: BusinessId,
      id: ServiceId,
      data: UpdateService,
    ) {
      const byId = and(eq(servicesTable.id, id), eq(servicesTable.businessId, businessId));
      const rows = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            const [current] = yield* tx
              .select({ categoryId: servicesTable.categoryId })
              .from(servicesTable)
              .where(byId);
            if (current === undefined) return [];
            const moved = data.categoryId !== undefined && data.categoryId !== current.categoryId;
            return yield* tx
              .update(servicesTable)
              .set(
                moved
                  ? { ...data, position: nextServicePosition(businessId, data.categoryId ?? null) }
                  : data,
              )
              .where(byId)
              .returning();
          }),
        )
        .pipe(Effect.orDie);
      const row = rows[0];
      if (row === undefined)
        return yield* new ServiceNotFoundError({ message: "Service not found" });
      return toService(row);
    });

    const archiveService = Effect.fn("CatalogRepository.archiveService")(function* (
      businessId: BusinessId,
      id: ServiceId,
    ) {
      yield* db
        .update(servicesTable)
        .set({ archivedAt: new Date() })
        .where(and(eq(servicesTable.id, id), eq(servicesTable.businessId, businessId)))
        .pipe(Effect.orDie);
    });

    const restoreService = Effect.fn("CatalogRepository.restoreService")(function* (
      businessId: BusinessId,
      id: ServiceId,
    ) {
      const byId = and(
        eq(servicesTable.id, id),
        eq(servicesTable.businessId, businessId),
        isNotNull(servicesTable.archivedAt),
      );
      const rows = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            const [current] = yield* tx
              .select({ categoryId: servicesTable.categoryId })
              .from(servicesTable)
              .where(byId);
            if (current === undefined) return [];
            return yield* tx
              .update(servicesTable)
              .set({
                archivedAt: null,
                position: nextServicePosition(businessId, current.categoryId),
              })
              .where(byId)
              .returning();
          }),
        )
        .pipe(Effect.orDie);
      const row = rows[0];
      if (row === undefined)
        return yield* new ServiceNotFoundError({ message: "Service not found" });
      return toService(row);
    });

    const deleteService = Effect.fn("CatalogRepository.deleteService")(function* (
      businessId: BusinessId,
      id: ServiceId,
    ) {
      const rows = yield* db
        .delete(servicesTable)
        .where(and(eq(servicesTable.id, id), eq(servicesTable.businessId, businessId)))
        .returning({ id: servicesTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new ServiceNotFoundError({ message: "Service not found" });
    });

    const reorderServices = Effect.fn("CatalogRepository.reorderServices")(function* (
      businessId: BusinessId,
      ids: readonly ServiceId[],
    ) {
      yield* db
        .transaction((tx) =>
          Effect.forEach(ids, (id, position) =>
            tx
              .update(servicesTable)
              .set({ position })
              .where(and(eq(servicesTable.id, id), eq(servicesTable.businessId, businessId))),
          ),
        )
        .pipe(Effect.orDie);
    });

    return CatalogRepository.of({
      findCategories,
      findServices,
      createCategory,
      updateCategory,
      deleteCategory,
      reorderCategories,
      createService,
      updateService,
      archiveService,
      restoreService,
      deleteService,
      reorderServices,
    });
  }),
);
