import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { DEFAULT_BUSINESS_SETTINGS } from "#src/businesses/domain/business-settings.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { Service, ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { createEmployee } from "#src/employees/application/use-cases/create-employee.use-case.ts";
import { getEmployees } from "#src/employees/application/use-cases/get-employees.use-case.ts";
import { reorderEmployees } from "#src/employees/application/use-cases/reorder-employees.use-case.ts";
import { updateEmployee } from "#src/employees/application/use-cases/update-employee.use-case.ts";
import {
  EMPLOYEE_COLORS,
  Employee,
  EmployeeId,
  type NewEmployee,
} from "#src/employees/domain/employee.entity.ts";
import { EmployeeNameTakenError } from "#src/employees/domain/employee.errors.ts";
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
    deleteService: () => Effect.die("unused"),
    reorderServices: () => Effect.die("unused"),
  }),
);

const InMemoryEmployeeRepository = Layer.sync(EmployeeRepository, () => {
  let employees: Employee[] = [];
  const nameTaken = (name: string, except?: EmployeeId) =>
    employees.some((employee) => employee.name === name && employee.id !== except);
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
    delete: () => Effect.die("unused"),
    reorder: (_, ids) =>
      Effect.sync(() => {
        employees = employees.map(
          (employee) => new Employee({ ...employee, position: ids.indexOf(employee.id) }),
        );
      }),
  });
});

const TestLayer = Layer.mergeAll(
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
});
