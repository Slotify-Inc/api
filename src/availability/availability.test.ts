import { getAvailability } from "#src/availability/application/use-cases/get-availability.use-case.ts";
import { computeSlots, LocalDate } from "#src/availability/domain/availability.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import {
  DEFAULT_BUSINESS_SETTINGS,
  type OpeningHours,
} from "#src/businesses/domain/business-settings.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { Service, ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { Employee, EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { describe, expect, it } from "@effect/vitest";
import { DateTime, Effect, Layer, Schema } from "effect";

const BUSINESS_ID = BusinessId.make(crypto.randomUUID());
const SERVICE_ID = ServiceId.make(crypto.randomUUID());
const LONG_AGO = DateTime.makeUnsafe("2000-01-01T00:00:00Z");
const MONDAY = "2026-12-14";
const SUNDAY = "2026-12-20";

const employee = (name: string, data: Partial<Employee> = {}) =>
  new Employee({
    id: EmployeeId.make(crypto.randomUUID()),
    businessId: BUSINESS_ID,
    name,
    color: "#6e4bff",
    active: true,
    openingHours: null,
    serviceIds: [SERVICE_ID],
    position: 0,
    archived: false,
    createdAt: LONG_AGO,
    updatedAt: LONG_AGO,
    ...data,
  });

const everyDay = (start: string, end: string): OpeningHours => {
  const day = [{ start, end }];
  return [day, day, day, day, day, day, day];
};

const slots = (
  employees: readonly Employee[],
  overrides: Partial<Parameters<typeof computeSlots>[0]> = {},
) =>
  computeSlots({
    date: MONDAY,
    timezone: "Europe/Paris",
    slotInterval: 30,
    openingHours: DEFAULT_BUSINESS_SETTINGS.openingHours,
    employees,
    serviceId: SERVICE_ID,
    durationMinutes: 60,
    busy: [],
    now: LONG_AGO,
    ...overrides,
  });

const times = (result: ReturnType<typeof computeSlots>) => result.map((slot) => slot.time);

describe("computeSlots", () => {
  it("fits the service inside each range, never across the break", () => {
    expect(times(slots([employee("Léa")]))).toEqual([
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "14:00",
      "14:30",
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
    ]);
  });

  it("returns nothing on a closed day", () => {
    expect(slots([employee("Léa")], { date: SUNDAY })).toEqual([]);
  });

  it("uses the employee's own hours, even outside the business hours", () => {
    const own = everyDay("05:00", "08:00");
    expect(times(slots([employee("Léa", { openingHours: own })]))).toEqual([
      "05:00",
      "05:30",
      "06:00",
      "06:30",
      "07:00",
    ]);
  });

  it("skips inactive employees and those who do not perform the service", () => {
    const result = slots([
      employee("Off", { active: false }),
      employee("Other", { serviceIds: [] }),
    ]);
    expect(result).toEqual([]);
  });

  it("lists every free employee at a time, so two can be booked at once", () => {
    const lea = employee("Léa");
    const sam = employee("Sam", { openingHours: everyDay("10:00", "11:00") });
    const result = slots([lea, sam]);
    const at = (time: string) => result.find((slot) => slot.time === time)?.employeeIds;
    expect(at("09:00")).toEqual([lea.id]);
    expect(at("10:00")).toEqual([lea.id, sam.id]);
  });

  it("converts local times to UTC with the business time zone, across DST", () => {
    const [winter] = slots([employee("Léa")]);
    const [summer] = slots([employee("Léa")], { date: "2026-07-06" });
    expect(DateTime.formatIso(winter!.start)).toBe("2026-12-14T08:00:00.000Z");
    expect(DateTime.formatIso(summer!.start)).toBe("2026-07-06T07:00:00.000Z");
  });

  it("skips local times that do not exist on the spring DST night", () => {
    const night = everyDay("01:00", "04:00");
    const result = slots([employee("Léa", { openingHours: night })], {
      date: "2026-03-29",
      openingHours: night,
    });
    expect(times(result)).toEqual(["01:00", "01:30", "03:00"]);
  });

  it("drops the times already past", () => {
    const now = DateTime.makeUnsafe("2026-12-14T13:45:00Z");
    expect(times(slots([employee("Léa")], { now }))).toEqual([
      "15:00",
      "15:30",
      "16:00",
      "16:30",
      "17:00",
    ]);
  });

  it("drops the times that overlap a booking of that employee only", () => {
    const lea = employee("Léa");
    const sam = employee("Sam");
    const busy = [
      {
        employeeId: lea.id,
        startsAt: DateTime.makeUnsafe("2026-12-14T09:00:00Z"),
        endsAt: DateTime.makeUnsafe("2026-12-14T09:30:00Z"),
      },
    ];
    const result = slots([lea, sam], { busy });
    const at = (time: string) => result.find((slot) => slot.time === time)?.employeeIds;
    expect(at("09:00")).toEqual([lea.id, sam.id]);
    expect(at("09:30")).toEqual([sam.id]);
    expect(at("10:00")).toEqual([sam.id]);
    expect(at("10:30")).toEqual([lea.id, sam.id]);
  });

  it("steps by the business slot interval", () => {
    const result = slots([employee("Léa")], { slotInterval: 15, durationMinutes: 165 });
    expect(times(result)).toEqual([
      "09:00",
      "09:15",
      "14:00",
      "14:15",
      "14:30",
      "14:45",
      "15:00",
      "15:15",
    ]);
  });
});

describe("LocalDate", () => {
  it("accepts only real calendar dates", () => {
    const isValid = Schema.is(LocalDate);
    expect(["2026-12-14", "2028-02-29"].every(isValid)).toBe(true);
    expect(["2026-02-30", "2026-13-01", "14/12/2026", "2026-1-1"].some(isValid)).toBe(false);
  });
});

const lea = employee("Léa");

const TestLayer = Layer.mergeAll(
  Layer.succeed(
    BusinessRepository,
    BusinessRepository.of({
      findAll: () => Effect.die("unused"),
      findById: (id) =>
        Effect.succeed(
          new Business({
            ...DEFAULT_BUSINESS_SETTINGS,
            id,
            name: "Salon",
            description: "Salon",
            createdAt: LONG_AGO,
            updatedAt: LONG_AGO,
          }),
        ),
      create: () => Effect.die("unused"),
      update: () => Effect.die("unused"),
      findArchived: () => Effect.die("unused"),
      archive: () => Effect.die("unused"),
      restore: () => Effect.die("unused"),
      delete: () => Effect.die("unused"),
      reorder: () => Effect.die("unused"),
    }),
  ),
  Layer.succeed(
    CatalogRepository,
    CatalogRepository.of({
      findCategories: () => Effect.die("unused"),
      findServices: (businessId) =>
        Effect.succeed([
          new Service({
            id: SERVICE_ID,
            businessId,
            categoryId: null,
            name: "Coupe",
            description: "",
            durationMinutes: 60,
            priceCents: 2500,
            visible: true,
            bookable: true,
            position: 0,
            archived: false,
            createdAt: LONG_AGO,
            updatedAt: LONG_AGO,
          }),
        ]),
      createCategory: () => Effect.die("unused"),
      updateCategory: () => Effect.die("unused"),
      deleteCategory: () => Effect.die("unused"),
      reorderCategories: () => Effect.die("unused"),
      createService: () => Effect.die("unused"),
      updateService: () => Effect.die("unused"),
      archiveService: () => Effect.die("unused"),
      restoreService: () => Effect.die("unused"),
      deleteService: () => Effect.die("unused"),
      reorderServices: () => Effect.die("unused"),
    }),
  ),
  Layer.succeed(
    BookingRepository,
    BookingRepository.of({
      findBetween: () => Effect.succeed([]),
      hasAppointments: () => Effect.die("unused"),
      findById: () => Effect.die("unused"),
      create: () => Effect.die("unused"),
      update: () => Effect.die("unused"),
      setPayment: () => Effect.die("unused"),
      delete: () => Effect.die("unused"),
      findCustomers: () => Effect.die("unused"),
      updateCustomer: () => Effect.die("unused"),
    }),
  ),
  Layer.succeed(
    EmployeeRepository,
    EmployeeRepository.of({
      findAll: () => Effect.succeed([lea, employee("Sam")]),
      create: () => Effect.die("unused"),
      update: () => Effect.die("unused"),
      archive: () => Effect.die("unused"),
      restore: () => Effect.die("unused"),
      delete: () => Effect.die("unused"),
      reorder: () => Effect.die("unused"),
    }),
  ),
);

describe("getAvailability", () => {
  it.effect("restricts the slots to the requested employee", () =>
    Effect.gen(function* () {
      const result = yield* getAvailability(BUSINESS_ID, {
        serviceId: SERVICE_ID,
        date: "2099-12-14",
        employeeId: lea.id,
      });
      expect(result.length).toBeGreaterThan(0);
      expect(result.every((slot) => slot.employeeIds.join() === lea.id)).toBe(true);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("fails on an unknown service or employee", () =>
    Effect.gen(function* () {
      const service = yield* Effect.flip(
        getAvailability(BUSINESS_ID, {
          serviceId: ServiceId.make(crypto.randomUUID()),
          date: MONDAY,
        }),
      );
      const member = yield* Effect.flip(
        getAvailability(BUSINESS_ID, {
          serviceId: SERVICE_ID,
          date: MONDAY,
          employeeId: EmployeeId.make(crypto.randomUUID()),
        }),
      );
      expect([service._tag, member._tag]).toEqual([
        "ServiceNotFoundError",
        "EmployeeNotFoundError",
      ]);
    }).pipe(Effect.provide(TestLayer)),
  );
});
