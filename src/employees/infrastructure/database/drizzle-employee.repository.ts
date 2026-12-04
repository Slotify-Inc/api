import { Database } from "#src/_shared/database/database.service.ts";
import { isUniqueViolation } from "#src/_shared/database/sql.errors.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import {
  type CreateEmployee,
  Employee,
  EmployeeId,
  type UpdateEmployee,
} from "#src/employees/domain/employee.entity.ts";
import {
  EmployeeNameTakenError,
  EmployeeNotFoundError,
} from "#src/employees/domain/employee.errors.ts";
import { employeeServicesTable } from "#src/employees/infrastructure/database/employee-services.table.ts";
import {
  EMPLOYEES_NAME_UNIQUE_CONSTRAINT,
  type EmployeeRow,
  employeesTable,
} from "#src/employees/infrastructure/database/employees.table.ts";
import { and, asc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { DateTime, Effect, Layer } from "effect";

const toEmployee = (row: EmployeeRow, serviceIds: readonly string[]): Employee =>
  new Employee({
    id: EmployeeId.make(row.id),
    businessId: BusinessId.make(row.businessId),
    name: row.name,
    color: row.color,
    active: row.active,
    openingHours: row.openingHours,
    serviceIds: serviceIds.map((id) => ServiceId.make(id)),
    position: row.position,
    archived: row.archivedAt !== null,
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
    updatedAt: DateTime.fromDateUnsafe(row.updatedAt),
  });

const nameTaken = (error: { readonly cause: unknown }) =>
  isUniqueViolation(error, EMPLOYEES_NAME_UNIQUE_CONSTRAINT)
    ? Effect.fail(new EmployeeNameTakenError({ message: "Employee name is already taken" }))
    : Effect.die(error);

const nextPosition = (businessId: BusinessId) =>
  sql<number>`(select coalesce(max(${employeesTable.position}) + 1, 0) from ${employeesTable} where ${employeesTable.businessId} = ${businessId})`;

export const DrizzleEmployeeRepositoryLive = Layer.effect(
  EmployeeRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const findAll = Effect.fn("EmployeeRepository.findAll")(function* (businessId: BusinessId) {
      const [rows, links] = yield* Effect.all([
        db
          .select()
          .from(employeesTable)
          .where(eq(employeesTable.businessId, businessId))
          .orderBy(asc(employeesTable.position)),
        db
          .select({
            employeeId: employeeServicesTable.employeeId,
            serviceId: employeeServicesTable.serviceId,
          })
          .from(employeeServicesTable)
          .innerJoin(employeesTable, eq(employeesTable.id, employeeServicesTable.employeeId))
          .where(eq(employeesTable.businessId, businessId)),
      ]).pipe(Effect.orDie);
      return rows.map((row) =>
        toEmployee(
          row,
          links.filter((link) => link.employeeId === row.id).map((link) => link.serviceId),
        ),
      );
    });

    const create = Effect.fn("EmployeeRepository.create")(function* (
      businessId: BusinessId,
      { serviceIds, ...data }: CreateEmployee,
    ) {
      const row = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            const [inserted] = yield* tx
              .insert(employeesTable)
              .values({ ...data, businessId, position: nextPosition(businessId) })
              .returning();
            if (inserted === undefined)
              return yield* Effect.die("INSERT ... RETURNING returned no rows");
            if (serviceIds.length > 0)
              yield* tx
                .insert(employeeServicesTable)
                .values(serviceIds.map((serviceId) => ({ employeeId: inserted.id, serviceId })));
            return inserted;
          }),
        )
        .pipe(
          Effect.catchTag("EffectDrizzleQueryError", nameTaken),
          Effect.catchTag("SqlError", Effect.die),
        );
      return toEmployee(row, serviceIds);
    });

    const update = Effect.fn("EmployeeRepository.update")(function* (
      businessId: BusinessId,
      id: EmployeeId,
      { serviceIds, ...data }: UpdateEmployee,
    ) {
      const result = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            const [row] = yield* tx
              .update(employeesTable)
              .set({ ...data, updatedAt: new Date() })
              .where(and(eq(employeesTable.id, id), eq(employeesTable.businessId, businessId)))
              .returning();
            if (row === undefined) return undefined;
            if (serviceIds !== undefined) {
              yield* tx
                .delete(employeeServicesTable)
                .where(eq(employeeServicesTable.employeeId, id));
              if (serviceIds.length > 0)
                yield* tx
                  .insert(employeeServicesTable)
                  .values(serviceIds.map((serviceId) => ({ employeeId: id, serviceId })));
            }
            const links = yield* tx
              .select({ serviceId: employeeServicesTable.serviceId })
              .from(employeeServicesTable)
              .where(eq(employeeServicesTable.employeeId, id));
            return toEmployee(
              row,
              links.map((link) => link.serviceId),
            );
          }),
        )
        .pipe(
          Effect.catchTag("EffectDrizzleQueryError", nameTaken),
          Effect.catchTag("SqlError", Effect.die),
        );
      if (result === undefined)
        return yield* new EmployeeNotFoundError({ message: "Employee not found" });
      return result;
    });

    const archive = Effect.fn("EmployeeRepository.archive")(function* (
      businessId: BusinessId,
      id: EmployeeId,
    ) {
      const rows = yield* db
        .update(employeesTable)
        .set({ archivedAt: new Date() })
        .where(
          and(
            eq(employeesTable.id, id),
            eq(employeesTable.businessId, businessId),
            isNull(employeesTable.archivedAt),
          ),
        )
        .returning({ id: employeesTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new EmployeeNotFoundError({ message: "Employee not found" });
    });

    const restore = Effect.fn("EmployeeRepository.restore")(function* (
      businessId: BusinessId,
      id: EmployeeId,
    ) {
      const result = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            const [row] = yield* tx
              .update(employeesTable)
              .set({ archivedAt: null, position: nextPosition(businessId) })
              .where(
                and(
                  eq(employeesTable.id, id),
                  eq(employeesTable.businessId, businessId),
                  isNotNull(employeesTable.archivedAt),
                ),
              )
              .returning();
            if (row === undefined) return undefined;
            const links = yield* tx
              .select({ serviceId: employeeServicesTable.serviceId })
              .from(employeeServicesTable)
              .where(eq(employeeServicesTable.employeeId, id));
            return toEmployee(
              row,
              links.map((link) => link.serviceId),
            );
          }),
        )
        .pipe(
          Effect.catchTag("EffectDrizzleQueryError", nameTaken),
          Effect.catchTag("SqlError", Effect.die),
        );
      if (result === undefined)
        return yield* new EmployeeNotFoundError({ message: "Employee not found" });
      return result;
    });

    const remove = Effect.fn("EmployeeRepository.delete")(function* (
      businessId: BusinessId,
      id: EmployeeId,
    ) {
      const rows = yield* db
        .delete(employeesTable)
        .where(and(eq(employeesTable.id, id), eq(employeesTable.businessId, businessId)))
        .returning({ id: employeesTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new EmployeeNotFoundError({ message: "Employee not found" });
    });

    const reorder = Effect.fn("EmployeeRepository.reorder")(function* (
      businessId: BusinessId,
      ids: readonly EmployeeId[],
    ) {
      yield* db
        .transaction((tx) =>
          Effect.forEach(ids, (id, position) =>
            tx
              .update(employeesTable)
              .set({ position })
              .where(and(eq(employeesTable.id, id), eq(employeesTable.businessId, businessId))),
          ),
        )
        .pipe(Effect.orDie);
    });

    return EmployeeRepository.of({
      findAll,
      create,
      update,
      archive,
      restore,
      delete: remove,
      reorder,
    });
  }),
);
