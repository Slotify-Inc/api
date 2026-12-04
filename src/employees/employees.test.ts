import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { DEFAULT_BUSINESS_SETTINGS } from "#src/businesses/domain/business-settings.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { Service, ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { createEmployee } from "#src/employees/application/use-cases/create-employee.use-case.ts";
import { deleteEmployee } from "#src/employees/application/use-cases/delete-employee.use-case.ts";
import { getEmployees } from "#src/employees/application/use-cases/get-employees.use-case.ts";
import { restoreEmployee } from "#src/employees/application/use-cases/restore-employee.use-case.ts";
import { reorderEmployees } from "#src/employees/application/use-cases/reorder-employees.use-case.ts";
import { updateEmployee } from "#src/employees/application/use-cases/update-employee.use-case.ts";
import {
  EMPLOYEE_COLORS,
  Employee,
  EmployeeId,
  type NewEmployee,
} from "#src/employees/domain/employee.entity.ts";
import {
  EmployeeNameTakenError,
  EmployeeNotFoundError,
} from "#src/employees/domain/employee.errors.ts";
import { describe, expect, it } from "@effect/vitest";
import { DateTime, Effect, Layer, Schema } from "effect";

const BUSINESS_ID = BusinessId.make(crypto.randomUUID());
const UNKNOWN_BUSINESS_ID = BusinessId.make(crypto.randomUUID());
const SERVICE_ID = ServiceId.make(crypto.randomUUID());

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

const FakeCatalogRepository = Layer.succeed(
  CatalogRepository,
  CatalogRepository.of({
    findCategories: () => Effect.succeed([]),
    findServices: (businessId) =>
      Effect.succeed([
        new Service({
          id: SERVICE_ID,
          businessId,
          categoryId: null,
          name: "Coupe",
          description: "",
          durationMinutes: 30,
          priceCents: 2500,
          visible: true,
          bookable: true,
          position: 0,
          archived: false,
          createdAt: DateTime.nowUnsafe(),
          updatedAt: DateTime.nowUnsafe(),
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
);

const InMemoryEmployeeRepository = Layer.sync(EmployeeRepository, () => {
  let employees: Employee[] = [];
  const nameTaken = (name: string, except?: EmployeeId) =>
    employees.some(
      (employee) => !employee.archived && employee.name === name && employee.id !== except,
    );
  return EmployeeRepository.of({
    findAll: () => Effect.sync(() => employees.toSorted((a, b) => a.position - b.position)),
    create: (businessId, data) =>
      nameTaken(data.name)
        ? Effect.fail(new EmployeeNameTakenError({ message: "taken" }))
        : Effect.sync(() => {
            const now = DateTime.nowUnsafe();
            const employee = new Employee({
              ...data,
              id: EmployeeId.make(crypto.randomUUID()),
              businessId,
              position: employees.length,
              archived: false,
              createdAt: now,
              updatedAt: now,
            });
            employees = [...employees, employee];
            return employee;
          }),
    update: (_, id, data) =>
      data.name !== undefined && nameTaken(data.name, id)
        ? Effect.fail(new EmployeeNameTakenError({ message: "taken" }))
        : Effect.sync(() => {
            const updated = new Employee({ ...employees.find((e) => e.id === id)!, ...data });
            employees = employees.map((employee) => (employee.id === id ? updated : employee));
            return updated;
          }),
    archive: (_, id) =>
      Effect.sync(() => {
        employees = employees.map((employee) =>
          employee.id === id ? new Employee({ ...employee, archived: true }) : employee,
        );
      }),
    restore: (_, id) =>
      Effect.suspend(
        (): Effect.Effect<Employee, EmployeeNameTakenError | EmployeeNotFoundError> => {
          const employee = employees.find((e) => e.id === id && e.archived);
          if (employee === undefined)
            return Effect.fail(new EmployeeNotFoundError({ message: "not found" }));
          if (nameTaken(employee.name))
            return Effect.fail(new EmployeeNameTakenError({ message: "taken" }));
          const restored = new Employee({ ...employee, archived: false });
          employees = employees.map((e) => (e.id === id ? restored : e));
          return Effect.succeed(restored);
        },
      ),
    delete: (_, id) =>
      Effect.sync(() => {
        employees = employees.filter((employee) => employee.id !== id);
      }),
    reorder: (_, ids) =>
      Effect.sync(() => {
        employees = employees.map(
          (employee) => new Employee({ ...employee, position: ids.indexOf(employee.id) }),
        );
      }),
  });
});

const busyEmployees = new Set<EmployeeId>();
const pastEmployees = new Set<EmployeeId>();

const FakeBookingRepository = Layer.succeed(
  BookingRepository,
  BookingRepository.of({
    hasAppointments: (_, { employeeId, endingAfter }) =>
      Effect.succeed(
        employeeId !== undefined &&
          (busyEmployees.has(employeeId) ||
            (endingAfter === undefined && pastEmployees.has(employeeId))),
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
);

const TestLayer = Layer.mergeAll(
  FakeBookingRepository,
  FakeBusinessRepository,
  FakeCatalogRepository,
  InMemoryEmployeeRepository,
);

const newEmployee = (name: string, data: Partial<NewEmployee> = {}): NewEmployee => ({
  name,
  active: true,
  openingHours: null,
  serviceIds: [],
  ...data,
});

describe("Employee", () => {
  it("accepts only lowercase #rrggbb colors", () => {
    const isValid = Schema.is(Employee.fields.color);
    expect(EMPLOYEE_COLORS.every(isValid)).toBe(true);
    expect(["#FFF", "6e4bff", "#6E4BFF", "#6e4bffaa"].some(isValid)).toBe(false);
  });
});

describe("employees use cases", () => {
  it.effect("picks the first unused palette color when none is given", () =>
    Effect.gen(function* () {
      yield* createEmployee(BUSINESS_ID, newEmployee("Léa", { color: EMPLOYEE_COLORS[0] }));
      const second = yield* createEmployee(BUSINESS_ID, newEmployee("Sam"));
      const custom = yield* createEmployee(BUSINESS_ID, newEmployee("Ana", { color: "#123456" }));
      expect(second.color).toBe(EMPLOYEE_COLORS[1]);
      expect(custom.color).toBe("#123456");
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("fails on an unknown business", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(createEmployee(UNKNOWN_BUSINESS_ID, newEmployee("Léa")));
      expect(error._tag).toBe("BusinessNotFoundError");
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("rejects a service that does not belong to the business", () =>
    Effect.gen(function* () {
      const lea = yield* createEmployee(
        BUSINESS_ID,
        newEmployee("Léa", { serviceIds: [SERVICE_ID] }),
      );
      expect(lea.serviceIds).toEqual([SERVICE_ID]);
      const unknown = [ServiceId.make(crypto.randomUUID())];
      const created = yield* Effect.flip(
        createEmployee(BUSINESS_ID, newEmployee("Sam", { serviceIds: unknown })),
      );
      const updated = yield* Effect.flip(
        updateEmployee(BUSINESS_ID, lea.id, { serviceIds: unknown }),
      );
      expect([created._tag, updated._tag]).toEqual([
        "ServiceNotFoundError",
        "ServiceNotFoundError",
      ]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("rejects a duplicate name", () =>
    Effect.gen(function* () {
      yield* createEmployee(BUSINESS_ID, newEmployee("Léa"));
      const error = yield* Effect.flip(createEmployee(BUSINESS_ID, newEmployee("Léa")));
      expect(error._tag).toBe("EmployeeNameTakenError");
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("reorders only with every employee exactly once", () =>
    Effect.gen(function* () {
      const a = yield* createEmployee(BUSINESS_ID, newEmployee("A"));
      const b = yield* createEmployee(BUSINESS_ID, newEmployee("B"));
      for (const ids of [[a.id], [a.id, a.id]]) {
        const error = yield* Effect.flip(reorderEmployees(BUSINESS_ID, ids));
        expect(error._tag).toBe("InvalidOrderError");
      }
      yield* reorderEmployees(BUSINESS_ID, [b.id, a.id]);
      expect((yield* getEmployees(BUSINESS_ID)).map((e) => e.name)).toEqual(["B", "A"]);
    }).pipe(Effect.provide(TestLayer)),
  );

  it.effect("deletes without history, archives with past appointments, refuses upcoming ones", () =>
    Effect.gen(function* () {
      const lea = yield* createEmployee(BUSINESS_ID, newEmployee("Léa"));
      const sam = yield* createEmployee(BUSINESS_ID, newEmployee("Sam"));
      const tom = yield* createEmployee(BUSINESS_ID, newEmployee("Tom"));
      pastEmployees.add(lea.id);
      busyEmployees.add(sam.id);
      const error = yield* Effect.flip(deleteEmployee(BUSINESS_ID, sam.id));
      expect(error._tag).toBe("EmployeeHasUpcomingAppointmentsError");

      expect(yield* deleteEmployee(BUSINESS_ID, lea.id)).toBe("archived");
      expect(yield* deleteEmployee(BUSINESS_ID, tom.id)).toBe("deleted");
      const employees = yield* getEmployees(BUSINESS_ID);
      expect(employees.map((e) => [e.name, e.archived])).toEqual([
        ["Léa", true],
        ["Sam", false],
      ]);
      yield* reorderEmployees(BUSINESS_ID, [sam.id]);

      const newLea = yield* createEmployee(BUSINESS_ID, newEmployee("Léa"));
      const conflict = yield* Effect.flip(restoreEmployee(BUSINESS_ID, lea.id));
      expect(conflict._tag).toBe("EmployeeNameTakenError");
      yield* updateEmployee(BUSINESS_ID, newLea.id, { name: "Léa B." });
      expect((yield* restoreEmployee(BUSINESS_ID, lea.id)).archived).toBe(false);
    }).pipe(Effect.provide(TestLayer)),
  );
});
