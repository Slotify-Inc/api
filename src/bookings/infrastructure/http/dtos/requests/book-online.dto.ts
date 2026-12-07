import { CreateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/create-appointment.dto.ts";
import { CustomerPhone } from "#src/bookings/domain/booking.entity.ts";
import { FRENCH_PHONE_PATTERN } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

const { serviceId, employeeId, date, time, customerName, note } = CreateAppointmentDto.fields;

export class BookOnlineDto extends Schema.Class<BookOnlineDto>("BookOnlineDto")({
  serviceId,
  employeeId,
  date,
  time,
  customerName,
  customerPhone: CustomerPhone.check(
    Schema.isPattern(FRENCH_PHONE_PATTERN, { message: "Expected a French phone number" }),
  ).annotate({ examples: ["06 12 34 56 78"] }),
  note,
}) {}
