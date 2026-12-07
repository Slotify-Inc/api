import { Api } from "#src/_shared/http/api.ts";
import type { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { createEmployee } from "#src/employees/application/use-cases/create-employee.use-case.ts";
import { deleteEmployee } from "#src/employees/application/use-cases/delete-employee.use-case.ts";
import { getBookableEmployees } from "#src/employees/application/use-cases/get-bookable-employees.use-case.ts";
import { getEmployees } from "#src/employees/application/use-cases/get-employees.use-case.ts";
import { restoreEmployee } from "#src/employees/application/use-cases/restore-employee.use-case.ts";
import { reorderEmployees } from "#src/employees/application/use-cases/reorder-employees.use-case.ts";
import { updateEmployee } from "#src/employees/application/use-cases/update-employee.use-case.ts";
import type { Employee } from "#src/employees/domain/employee.entity.ts";
import { DeleteEmployeeResultDto } from "#src/employees/infrastructure/http/dtos/responses/delete-employee-result.dto.ts";
import { GetPublicEmployeeDto } from "#src/employees/infrastructure/http/dtos/responses/get-public-employee.dto.ts";
import { GetEmployeeDto } from "#src/employees/infrastructure/http/dtos/responses/get-employee.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetEmployeeDto = (employee: Employee) => new GetEmployeeDto(employee);

export const EmployeesHandlersLive = HttpApiBuilder.group(Api, "employees", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<
      BookingRepository | BusinessRepository | CatalogRepository | EmployeeRepository
    >();
    const run = Effect.provideContext(ports);

    return handlers.handleAll({
      getEmployees: Effect.fn("employees.getEmployees")(function* ({ params: { businessId } }) {
        return (yield* run(getEmployees(businessId))).map(toGetEmployeeDto);
      }),

      getPublicEmployees: Effect.fn("employees.getPublicEmployees")(function* ({
        params: { businessId },
      }) {
        return (yield* run(getBookableEmployees(businessId))).map(
          (employee) => new GetPublicEmployeeDto(employee),
        );
      }),

      createEmployee: Effect.fn("employees.createEmployee")(function* ({
        params: { businessId },
        payload,
      }) {
        return toGetEmployeeDto(yield* run(createEmployee(businessId, payload)));
      }),

      orderEmployees: Effect.fn("employees.orderEmployees")(function* ({
        params: { businessId },
        payload,
      }) {
        yield* run(reorderEmployees(businessId, payload.ids));
      }),

      updateEmployee: Effect.fn("employees.updateEmployee")(function* ({
        params: { businessId, employeeId },
        payload,
      }) {
        return toGetEmployeeDto(yield* run(updateEmployee(businessId, employeeId, payload)));
      }),

      deleteEmployee: Effect.fn("employees.deleteEmployee")(function* ({
        params: { businessId, employeeId },
      }) {
        return new DeleteEmployeeResultDto({
          outcome: yield* run(deleteEmployee(businessId, employeeId)),
        });
      }),

      restoreEmployee: Effect.fn("employees.restoreEmployee")(function* ({
        params: { businessId, employeeId },
      }) {
        return toGetEmployeeDto(yield* run(restoreEmployee(businessId, employeeId)));
      }),
    });
  }),
);
