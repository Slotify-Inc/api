import { Employee } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class CreateEmployeeDto extends Schema.Class<CreateEmployeeDto>("CreateEmployeeDto")({
  name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(100)).pipe(
    Schema.decodeTo(Employee.fields.name),
  ),
  color: Schema.optionalKey(Employee.fields.color),
  active: Employee.fields.active,
  openingHours: Employee.fields.openingHours,
  serviceIds: Employee.fields.serviceIds,
}) {}
