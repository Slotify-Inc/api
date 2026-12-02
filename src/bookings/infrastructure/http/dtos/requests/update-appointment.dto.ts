import { CreateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/create-appointment.dto.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class UpdateAppointmentDto extends Schema.Class<UpdateAppointmentDto>(
  "UpdateAppointmentDto",
)({ ...CreateAppointmentDto.fields, employeeId: EmployeeId }) {}
