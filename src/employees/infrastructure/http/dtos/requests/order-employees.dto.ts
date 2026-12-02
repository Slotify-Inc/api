import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class OrderEmployeesDto extends Schema.Class<OrderEmployeesDto>("OrderEmployeesDto")({
  ids: Schema.Array(EmployeeId),
}) {}
