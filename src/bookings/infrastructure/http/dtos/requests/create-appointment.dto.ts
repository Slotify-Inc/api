import { LocalDate } from "#src/availability/domain/availability.ts";
import { BookingNote, CustomerName, CustomerPhone } from "#src/bookings/domain/booking.entity.ts";
import { Time } from "#src/businesses/domain/business-settings.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { FRENCH_PHONE_PATTERN, UserId } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class CreateAppointmentDto extends Schema.Class<CreateAppointmentDto>(
  "CreateAppointmentDto",
)({
  serviceId: ServiceId,
  employeeId: Schema.optionalKey(EmployeeId),
  date: LocalDate.annotate({ examples: ["2026-12-14"] }),
  time: Time.annotate({ examples: ["14:30"] }),
  customerId: Schema.optionalKey(UserId),
  customerName: CustomerName.annotate({ examples: ["Inès Martin"] }),
  customerPhone: Schema.optionalKey(
    CustomerPhone.check(
      Schema.isPattern(FRENCH_PHONE_PATTERN, { message: "Expected a French phone number" }),
    ).annotate({ examples: ["06 12 34 56 78"] }),
  ),
  note: Schema.optionalKey(BookingNote),
}) {}
