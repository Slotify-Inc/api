import {
  DEFAULT_BUSINESS_SETTINGS,
  OpeningHours,
  TimeZone,
} from "#src/businesses/domain/business-settings.ts";
import { it as effectIt } from "@effect/vitest";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { getAllBusinesses } from "#src/businesses/application/use-cases/get-all-businesses.use-case.ts";
import { reorderBusinesses } from "#src/businesses/application/use-cases/reorder-businesses.use-case.ts";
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
        findById: () => Effect.die("unused"),
        create: () => Effect.die("unused"),
        update: () => Effect.die("unused"),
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
