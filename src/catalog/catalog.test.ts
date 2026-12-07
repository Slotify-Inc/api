import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { DEFAULT_BUSINESS_SETTINGS } from "#src/businesses/domain/business-settings.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { createService } from "#src/catalog/application/use-cases/create-service.use-case.ts";
import { createServiceCategory } from "#src/catalog/application/use-cases/create-service-category.use-case.ts";
import { deleteService } from "#src/catalog/application/use-cases/delete-service.use-case.ts";
import { getCatalog } from "#src/catalog/application/use-cases/get-catalog.use-case.ts";
import { getPublicCatalog } from "#src/catalog/application/use-cases/get-public-catalog.use-case.ts";
import { reorderServiceCategories } from "#src/catalog/application/use-cases/reorder-service-categories.use-case.ts";
import { reorderServices } from "#src/catalog/application/use-cases/reorder-services.use-case.ts";
import { restoreService } from "#src/catalog/application/use-cases/restore-service.use-case.ts";
import { updateService } from "#src/catalog/application/use-cases/update-service.use-case.ts";
import {
  ServiceCategoryNotFoundError,
  ServiceNotFoundError,
} from "#src/catalog/domain/catalog.errors.ts";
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
    findArchived: () => Effect.die("unused"),
    archive: () => Effect.die("unused"),
    restore: () => Effect.die("unused"),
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
    services.filter((service) => !service.archived && service.categoryId === categoryId).length;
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
          archived: false,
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
    archiveService: (_, id) =>
      Effect.sync(() => {
        services = services.map((service) =>
          service.id === id ? new Service({ ...service, archived: true }) : service,
        );
      }),
    restoreService: (_, id) =>
      Effect.suspend((): Effect.Effect<Service, ServiceNotFoundError> => {
        const service = services.find((s) => s.id === id && s.archived);
        if (service === undefined)
          return Effect.fail(new ServiceNotFoundError({ message: "not found" }));
        const restored = new Service({
          ...service,
          archived: false,
          position: nextPosition(service.categoryId),
        });
        services = services.map((s) => (s.id === id ? restored : s));
        return Effect.succeed(restored);
      }),
    deleteService: (_, id) =>
      Effect.sync(() => {
        services = services.filter((service) => service.id !== id);
      }),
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

const bookedServices = new Set<ServiceId>();

const FakeBookingRepository = Layer.succeed(
  BookingRepository,
  BookingRepository.of({
    hasAppointments: (_, { serviceId }) =>
      Effect.succeed(serviceId !== undefined && bookedServices.has(serviceId)),
    findBetween: () => Effect.die("unused"),
    findById: () => Effect.die("unused"),
    create: () => Effect.die("unused"),
    update: () => Effect.die("unused"),
    setPayment: () => Effect.die("unused"),
    delete: () => Effect.die("unused"),
    findCustomers: () => Effect.die("unused"),
    updateCustomer: () => Effect.die("unused"),
  }),
);

const TestLayer = Layer.mergeAll(
  FakeBookingRepository,
  FakeBusinessRepository,
  InMemoryCatalogRepository,
);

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

  it.effect("shows customers only visible services, without empty categories", () =>
    Effect.gen(function* () {
      const nails = yield* createServiceCategory(BUSINESS_ID, { name: "Manucure" });
      const lashes = yield* createServiceCategory(BUSINESS_ID, { name: "Cils" });
      yield* createService(BUSINESS_ID, haircut(nails.id, "Semi-permanent"));
      yield* createService(BUSINESS_ID, { ...haircut(nails.id, "Dépose"), visible: false });
      yield* createService(BUSINESS_ID, { ...haircut(lashes.id, "Rehaussement"), visible: false });
      yield* createService(BUSINESS_ID, { ...haircut(null, "Diagnostic"), visible: false });

      const catalog = yield* getPublicCatalog(BUSINESS_ID);
      expect(catalog.sections.map(({ category }) => category.name)).toEqual(["Manucure"]);
      expect(names(catalog.sections[0]!.services)).toEqual(["Semi-permanent"]);
      expect(catalog.uncategorized).toEqual([]);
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

  it.effect("deletes an unbooked service, archives a booked one and restores it", () =>
    Effect.gen(function* () {
      const cut = yield* createService(BUSINESS_ID, haircut(null, "Coupe"));
      const color = yield* createService(BUSINESS_ID, haircut(null, "Couleur"));
      const trial = yield* createService(BUSINESS_ID, haircut(null, "Essai"));
      bookedServices.add(cut.id);

      expect(yield* deleteService(BUSINESS_ID, cut.id)).toBe("archived");
      expect(yield* deleteService(BUSINESS_ID, trial.id)).toBe("deleted");
      const again = yield* Effect.flip(deleteService(BUSINESS_ID, cut.id));
      expect(again._tag).toBe("ServiceNotFoundError");

      const catalog = yield* getCatalog(BUSINESS_ID);
      expect(names(catalog.uncategorized)).toEqual(["Couleur"]);
      expect(names(catalog.archived)).toEqual(["Coupe"]);
      yield* reorderServices(BUSINESS_ID, null, [color.id]);

      expect((yield* restoreService(BUSINESS_ID, cut.id)).archived).toBe(false);
      expect(names((yield* getCatalog(BUSINESS_ID)).uncategorized)).toEqual(["Couleur", "Coupe"]);
      const missing = yield* Effect.flip(restoreService(BUSINESS_ID, color.id));
      expect(missing._tag).toBe("ServiceNotFoundError");
    }).pipe(Effect.provide(TestLayer)),
  );
});
