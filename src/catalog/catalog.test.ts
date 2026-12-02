import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { DEFAULT_BUSINESS_SETTINGS } from "#src/businesses/domain/business-settings.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { createService } from "#src/catalog/application/use-cases/create-service.use-case.ts";
import { createServiceCategory } from "#src/catalog/application/use-cases/create-service-category.use-case.ts";
import { getCatalog } from "#src/catalog/application/use-cases/get-catalog.use-case.ts";
import { reorderServiceCategories } from "#src/catalog/application/use-cases/reorder-service-categories.use-case.ts";
import { reorderServices } from "#src/catalog/application/use-cases/reorder-services.use-case.ts";
import { updateService } from "#src/catalog/application/use-cases/update-service.use-case.ts";
import { ServiceCategoryNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import { type CreateService, Service, ServiceId } from "#src/catalog/domain/service.entity.ts";
import { ServiceCategory, ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { describe, expect, it } from "@effect/vitest";
import { DateTime, Effect, Layer, Schema } from "effect";

const BUSINESS_ID = BusinessId.make(crypto.randomUUID());
const UNKNOWN_BUSINESS_ID = BusinessId.make(crypto.randomUUID());

const FakeBusinessRepository = Layer.succeed(
  BusinessRepository,
  BusinessRepository.of({
    findAll: () => Effect.die("unused"),
    findById: (id) =>
      id === BUSINESS_ID
        ? Effect.succeed(
            new Business({
              ...DEFAULT_BUSINESS_SETTINGS,
              id,
              name: "Salon",
              description: "Salon",
              createdAt: DateTime.nowUnsafe(),
              updatedAt: DateTime.nowUnsafe(),
            }),
          )
        : Effect.fail(new BusinessNotFoundError({ message: "Business not found" })),
    create: () => Effect.die("unused"),
    update: () => Effect.die("unused"),
    delete: () => Effect.die("unused"),
    reorder: () => Effect.die("unused"),
  }),
);

const InMemoryCatalogRepository = Layer.sync(CatalogRepository, () => {
  let categories: ServiceCategory[] = [];
  let services: Service[] = [];
  const byPosition = <T extends { position: number }>(items: T[]) =>
    items.toSorted((a, b) => a.position - b.position);
  const nextPosition = (categoryId: ServiceCategoryId | null) =>
    services.filter((service) => service.categoryId === categoryId).length;
  return CatalogRepository.of({
    findCategories: () => Effect.sync(() => byPosition(categories)),
    findServices: () => Effect.sync(() => byPosition(services)),
    createCategory: (businessId, data) =>
      Effect.sync(() => {
        const now = DateTime.nowUnsafe();
        const category = new ServiceCategory({
          ...data,
          id: ServiceCategoryId.make(crypto.randomUUID()),
          businessId,
          position: categories.length,
          createdAt: now,
          updatedAt: now,
        });
        categories = [...categories, category];
        return category;
      }),
    updateCategory: () => Effect.die("unused"),
    deleteCategory: () => Effect.die("unused"),
    reorderCategories: (_, ids) =>
      Effect.sync(() => {
        categories = categories.map(
          (category) => new ServiceCategory({ ...category, position: ids.indexOf(category.id) }),
        );
      }),
    createService: (businessId, data) =>
      Effect.sync(() => {
        const now = DateTime.nowUnsafe();
        const service = new Service({
          ...data,
          id: ServiceId.make(crypto.randomUUID()),
          businessId,
          position: nextPosition(data.categoryId),
          createdAt: now,
          updatedAt: now,
        });
        services = [...services, service];
        return service;
      }),
    updateService: (_, id, data) =>
      Effect.sync(() => {
        const current = services.find((service) => service.id === id)!;
        const moved = data.categoryId !== undefined && data.categoryId !== current.categoryId;
        const updated = new Service({
          ...current,
          ...data,
          position: moved ? nextPosition(data.categoryId ?? null) : current.position,
        });
        services = services.map((service) => (service.id === id ? updated : service));
        return updated;
      }),
    deleteService: () => Effect.die("unused"),
    reorderServices: (_, ids) =>
      Effect.sync(() => {
        services = services.map((service) =>
          ids.includes(service.id)
            ? new Service({ ...service, position: ids.indexOf(service.id) })
            : service,
        );
      }),
  });
});

const TestLayer = Layer.mergeAll(FakeBusinessRepository, InMemoryCatalogRepository);

const haircut = (categoryId: ServiceCategoryId | null, name: string): CreateService => ({
  categoryId,
  name,
  description: "",
  durationMinutes: 30,
  priceCents: 2500,
  visible: true,
  bookable: true,
});

const names = (items: readonly { name: string }[]) => items.map((item) => item.name);

describe("Service", () => {
  it("accepts durations in 5-minute steps from 5 min to 8 h", () => {
    const isValid = Schema.is(Service.fields.durationMinutes);
    expect([5, 30, 480].every(isValid)).toBe(true);
    expect([0, 32, 485, 7.5].some(isValid)).toBe(false);
  });

  it("rejects negative or fractional prices", () => {
    const isValid = Schema.is(Service.fields.priceCents);
    expect([0, 8900].every(isValid)).toBe(true);
    expect([-1, 10.5, 10_000_001].some(isValid)).toBe(false);
  });
});

describe("catalog use cases", () => {
  it.effect("groups services by category, in order", () =>
    Effect.gen(function* () {
      const nails = yield* createServiceCategory(BUSINESS_ID, { name: "Manucure" });
      const lashes = yield* createServiceCategory(BUSINESS_ID, { name: "Cils" });
      yield* createService(BUSINESS_ID, haircut(lashes.id, "Rehaussement"));
      yield* createService(BUSINESS_ID, haircut(nails.id, "Semi-permanent"));
      yield* createService(BUSINESS_ID, haircut(null, "Diagnostic"));
      yield* reorderServiceCategories(BUSINESS_ID, [lashes.id, nails.id]);

      const catalog = yield* getCatalog(BUSINESS_ID);
      expect(catalog.sections.map(({ category }) => category.name)).toEqual(["Cils", "Manucure"]);
      expect(names(catalog.sections[0]!.services)).toEqual(["Rehaussement"]);
      expect(names(catalog.uncategorized)).toEqual(["Diagnostic"]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("fails on an unknown business", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(getCatalog(UNKNOWN_BUSINESS_ID));
      expect(error._tag).toBe("BusinessNotFoundError");
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("rejects a category that does not belong to the business", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        createService(BUSINESS_ID, haircut(ServiceCategoryId.make(crypto.randomUUID()), "Coupe")),
      );
      expect(error).toBeInstanceOf(ServiceCategoryNotFoundError);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("rejects an order that is not exactly the section", () =>
    Effect.gen(function* () {
      const a = yield* createServiceCategory(BUSINESS_ID, { name: "A" });
      const b = yield* createServiceCategory(BUSINESS_ID, { name: "B" });
      const x = yield* createService(BUSINESS_ID, haircut(null, "X"));
      const y = yield* createService(BUSINESS_ID, haircut(null, "Y"));

      for (const ids of [[a.id], [a.id, a.id], [a.id, b.id, a.id]]) {
        const error = yield* Effect.flip(reorderServiceCategories(BUSINESS_ID, ids));
        expect(error._tag).toBe("InvalidOrderError");
      }
      const error = yield* Effect.flip(reorderServices(BUSINESS_ID, a.id, [x.id, y.id]));
      expect(error._tag).toBe("InvalidOrderError");

      yield* reorderServices(BUSINESS_ID, null, [y.id, x.id]);
      expect(names((yield* getCatalog(BUSINESS_ID)).uncategorized)).toEqual(["Y", "X"]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("moves a service to the end of its new section", () =>
    Effect.gen(function* () {
      const lashes = yield* createServiceCategory(BUSINESS_ID, { name: "Cils" });
      yield* createService(BUSINESS_ID, haircut(lashes.id, "Pose"));
      const moved = yield* createService(BUSINESS_ID, haircut(null, "Dépose"));
      yield* updateService(BUSINESS_ID, moved.id, { categoryId: lashes.id });

      const catalog = yield* getCatalog(BUSINESS_ID);
      expect(names(catalog.sections[0]!.services)).toEqual(["Pose", "Dépose"]);
      expect(catalog.uncategorized).toEqual([]);
    }).pipe(Effect.provide(TestLayer)),
  );
});
