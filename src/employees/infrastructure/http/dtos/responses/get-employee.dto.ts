import { Employee } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class GetEmployeeDto extends Schema.Class<GetEmployeeDto>("GetEmployeeDto")({
  id: Employee.fields.id,
  name: Employee.fields.name,
  color: Employee.fields.color,
  active: Employee.fields.active,
  openingHours: Employee.fields.openingHours,
  serviceIds: Employee.fields.serviceIds,
  archived: Employee.fields.archived,
}) {}
