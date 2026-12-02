import { CreateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/create-appointment.dto.ts";
import { Schema } from "effect";

export class UpdateCustomerDto extends Schema.Class<UpdateCustomerDto>("UpdateCustomerDto")({
  customerName: CreateAppointmentDto.fields.customerName,
  customerPhone: Schema.NullOr(CreateAppointmentDto.fields.customerPhone.schema),
}) {}
