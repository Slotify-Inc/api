import {
  DEFAULT_BUSINESS_SETTINGS,
  OpeningHours,
  TimeZone,
} from "#src/businesses/domain/business-settings.ts";
import { it as effectIt } from "@effect/vitest";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { createBusiness } from "#src/businesses/application/use-cases/create-business.use-case.ts";
import { deleteBusiness } from "#src/businesses/application/use-cases/delete-business.use-case.ts";
import { getAllBusinesses } from "#src/businesses/application/use-cases/get-all-businesses.use-case.ts";
import { reorderBusinesses } from "#src/businesses/application/use-cases/reorder-businesses.use-case.ts";
import { restoreBusiness } from "#src/businesses/application/use-cases/restore-business.use-case.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { DateTime, Effect, Layer, Schema } from "effect";
import { describe, expect, it } from "vitest";

const week = (monday: unknown) => [monday, [], [], [], [], [], []];
const isValid = (value: unknown) => Schema.is(OpeningHours)(value);

describe("OpeningHours", () => {
  it("accepts the default week", () => {
    expect(isValid(DEFAULT_BUSINESS_SETTINGS.openingHours)).toBe(true);
  });

  it("rejects a range ending before it starts", () => {
    expect(isValid(week([{ start: "18:00", end: "09:00" }]))).toBe(false);
  });

  it("rejects overlapping or unsorted ranges", () => {
    expect(
      isValid(
        week([
          { start: "09:00", end: "13:00" },
          { start: "12:00", end: "18:00" },
        ]),
      ),
    ).toBe(false);
    expect(
      isValid(
        week([
          { start: "14:00", end: "18:00" },
          { start: "09:00", end: "12:00" },
        ]),
      ),
    ).toBe(false);
  });

  it("accepts touching ranges", () => {
    expect(
      isValid(
        week([
          { start: "09:00", end: "12:00" },
          { start: "12:00", end: "18:00" },
        ]),
      ),
    ).toBe(true);
  });

  it("rejects malformed times and weeks without 7 days", () => {
    expect(isValid(week([{ start: "9:00", end: "12:00" }]))).toBe(false);
    expect(isValid(week([{ start: "24:00", end: "25:00" }]))).toBe(false);
    expect(isValid([[], []])).toBe(false);
  });
});

describe("TimeZone", () => {
  it("accepts IANA zones only", () => {
    expect(Schema.is(TimeZone)("Europe/Paris")).toBe(true);
    expect(Schema.is(TimeZone)("UTC")).toBe(true);
    expect(Schema.is(TimeZone)("Mars/Olympus")).toBe(false);
  });
});

describe("reorderBusinesses", () => {
  const ids = [crypto.randomUUID(), crypto.randomUUID()].map((id) => BusinessId.make(id));
  const InMemoryBusinessRepository = Layer.effect(
    BusinessRepository,
    Effect.sync(() => {
      let order = [...ids];
      const toBusiness = (id: BusinessId) =>
        new Business({
          ...DEFAULT_BUSINESS_SETTINGS,
          id,
          name: id,
          description: "Salon",
          createdAt: DateTime.nowUnsafe(),
          updatedAt: DateTime.nowUnsafe(),
        });
      return BusinessRepository.of({
        findAll: () => Effect.sync(() => order.map(toBusiness)),
        findArchived: () => Effect.die("unused"),
        findById: () => Effect.die("unused"),
        create: () => Effect.die("unused"),
        update: () => Effect.die("unused"),
        archive: () => Effect.die("unused"),
        restore: () => Effect.die("unused"),
        delete: () => Effect.die("unused"),
        reorder: (next) =>
          Effect.sync(() => {
            order = [...next];
          }),
      });
    }),
  );

  effectIt.effect("reorders only with every business exactly once", () =>
    Effect.gen(function* () {
      const [first, second] = ids as [BusinessId, BusinessId];
      const missing = yield* Effect.flip(reorderBusinesses([second]));
      const duplicated = yield* Effect.flip(reorderBusinesses([second, second]));
      yield* reorderBusinesses([second, first]);
      const businesses = yield* getAllBusinesses();
      expect([missing._tag, duplicated._tag]).toEqual(["InvalidOrderError", "InvalidOrderError"]);
      expect(businesses.map((business) => business.id)).toEqual([second, first]);
    }).pipe(Effect.provide(InMemoryBusinessRepository)),
  );
});

describe("deleteBusiness", () => {
  const make = (name: string) =>
    new Business({
      ...DEFAULT_BUSINESS_SETTINGS,
      id: BusinessId.make(crypto.randomUUID()),
      name,
      description: "Salon",
      createdAt: DateTime.nowUnsafe(),
      updatedAt: DateTime.nowUnsafe(),
    });
  const [busy, past, fresh] = [make("Busy"), make("Past"), make("Fresh")];
  const removed = new Map<BusinessId, string>();

  const TestLayer = Layer.mergeAll(
    Layer.succeed(
      BusinessRepository,
      BusinessRepository.of({
        findAll: () => Effect.die("unused"),
        findArchived: () => Effect.die("unused"),
        findById: (id) =>
          Effect.succeed([busy, past, fresh].find((business) => business.id === id)!),
        create: () => Effect.die("unused"),
        update: () => Effect.die("unused"),
        archive: (id) => Effect.sync(() => void removed.set(id, "archived")),
        restore: () => Effect.die("unused"),
        delete: (id) => Effect.sync(() => void removed.set(id, "deleted")),
        reorder: () => Effect.die("unused"),
      }),
    ),
    Layer.succeed(
      BookingRepository,
      BookingRepository.of({
        hasAppointments: (businessId, { endingAfter }) =>
          Effect.succeed(
            businessId === busy.id || (businessId === past.id && endingAfter === undefined),
          ),
        findBetween: () => Effect.die("unused"),
        findById: () => Effect.die("unused"),
        create: () => Effect.die("unused"),
        update: () => Effect.die("unused"),
        setPayment: () => Effect.die("unused"),
        delete: () => Effect.die("unused"),
        findCustomers: () => Effect.die("unused"),
        updateCustomer: () => Effect.die("unused"),
      }),
    ),
  );

  effectIt.effect(
    "deletes without history, archives with past appointments, refuses upcoming ones",
    () =>
      Effect.gen(function* () {
        const error = yield* Effect.flip(deleteBusiness(busy.id));
        expect(error._tag).toBe("BusinessHasUpcomingAppointmentsError");
        expect(yield* deleteBusiness(past.id)).toBe("archived");
        expect(yield* deleteBusiness(fresh.id)).toBe("deleted");
        expect([...removed]).toEqual([
          [past.id, "archived"],
          [fresh.id, "deleted"],
        ]);
      }).pipe(Effect.provide(TestLayer)),
  );
});

describe("single business per instance", () => {
  const archivedId = BusinessId.make(crypto.randomUUID());
  const InMemoryBusinessRepository = Layer.effect(
    BusinessRepository,
    Effect.sync(() => {
      const active: Business[] = [];
      const make = (id: BusinessId, name: string) =>
        new Business({
          ...DEFAULT_BUSINESS_SETTINGS,
          id,
          name,
          description: "Salon",
          createdAt: DateTime.nowUnsafe(),
          updatedAt: DateTime.nowUnsafe(),
        });
      return BusinessRepository.of({
        findAll: () => Effect.sync(() => [...active]),
        findArchived: () => Effect.die("unused"),
        findById: () => Effect.die("unused"),
        create: ({ name }) =>
          Effect.sync(() => {
            const business = make(BusinessId.make(crypto.randomUUID()), name);
            active.push(business);
            return business;
          }),
        update: () => Effect.die("unused"),
        archive: () => Effect.die("unused"),
        restore: (id) =>
          Effect.sync(() => {
            const business = make(id, "Archived");
            active.push(business);
            return business;
          }),
        delete: () => Effect.die("unused"),
        reorder: () => Effect.die("unused"),
      });
    }),
  );

  effectIt.effect("refuses to create or restore a second active business", () =>
    Effect.gen(function* () {
      const first = yield* createBusiness({
        ...DEFAULT_BUSINESS_SETTINGS,
        name: "Salon Jane",
        description: "Coiffure",
      });
      const created = yield* Effect.flip(
        createBusiness({ ...DEFAULT_BUSINESS_SETTINGS, name: "Autre", description: "Barbier" }),
      );
      const restored = yield* Effect.flip(restoreBusiness(archivedId));
      expect(first.name).toBe("Salon Jane");
      expect([created._tag, restored._tag]).toEqual([
        "BusinessAlreadyExistsError",
        "BusinessAlreadyExistsError",
      ]);
      expect((yield* getAllBusinesses()).map((business) => business.id)).toEqual([first.id]);
    }).pipe(Effect.provide(InMemoryBusinessRepository)),
  );
});
