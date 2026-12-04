import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import type {
  CreateEmployee,
  Employee,
  EmployeeId,
  UpdateEmployee,
} from "#src/employees/domain/employee.entity.ts";
import type {
  EmployeeNameTakenError,
  EmployeeNotFoundError,
} from "#src/employees/domain/employee.errors.ts";
import { Context, type Effect } from "effect";

export class EmployeeRepository extends Context.Service<
  EmployeeRepository,
  {
    readonly findAll: (businessId: BusinessId) => Effect.Effect<Employee[]>;
    readonly create: (
      businessId: BusinessId,
      data: CreateEmployee,
    ) => Effect.Effect<Employee, EmployeeNameTakenError>;
    readonly update: (
      businessId: BusinessId,
      id: EmployeeId,
      data: UpdateEmployee,
    ) => Effect.Effect<Employee, EmployeeNameTakenError | EmployeeNotFoundError>;
    readonly archive: (
      businessId: BusinessId,
      id: EmployeeId,
    ) => Effect.Effect<void, EmployeeNotFoundError>;
    readonly restore: (
      businessId: BusinessId,
      id: EmployeeId,
    ) => Effect.Effect<Employee, EmployeeNameTakenError | EmployeeNotFoundError>;
    readonly delete: (
      businessId: BusinessId,
      id: EmployeeId,
    ) => Effect.Effect<void, EmployeeNotFoundError>;
    readonly reorder: (businessId: BusinessId, ids: readonly EmployeeId[]) => Effect.Effect<void>;
  }
>()("employees/EmployeeRepository") {}
