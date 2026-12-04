import { EmployeeRemoval } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class DeleteEmployeeResultDto extends Schema.Class<DeleteEmployeeResultDto>(
  "DeleteEmployeeResultDto",
)({
  outcome: EmployeeRemoval,
}) {}
