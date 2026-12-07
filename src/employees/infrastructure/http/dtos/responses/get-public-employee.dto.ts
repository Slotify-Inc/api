import { Employee } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class GetPublicEmployeeDto extends Schema.Class<GetPublicEmployeeDto>(
  "GetPublicEmployeeDto",
)({
  id: Employee.fields.id,
  name: Employee.fields.name,
  serviceIds: Employee.fields.serviceIds,
}) {}
