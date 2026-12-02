import { Employee } from "#src/employees/domain/employee.entity.ts";
import { CreateEmployeeDto } from "#src/employees/infrastructure/http/dtos/requests/create-employee.dto.ts";
import { Schema, Struct } from "effect";

export class UpdateEmployeeDto extends Schema.Class<UpdateEmployeeDto>("UpdateEmployeeDto")({
  ...CreateEmployeeDto.mapFields(Struct.map(Schema.optionalKey)).fields,
  color: Schema.optionalKey(Employee.fields.color),
}) {}
