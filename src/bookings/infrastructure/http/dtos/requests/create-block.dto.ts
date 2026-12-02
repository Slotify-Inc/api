import { LocalDate } from "#src/availability/domain/availability.ts";
import { BookingNote } from "#src/bookings/domain/booking.entity.ts";
import { Time } from "#src/businesses/domain/business-settings.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { Schema } from "effect";

export class CreateBlockDto extends Schema.Class<CreateBlockDto>("CreateBlockDto")({
  employeeId: EmployeeId,
  date: LocalDate.annotate({ examples: ["2026-12-14"] }),
  endDate: Schema.optionalKey(LocalDate.annotate({ examples: ["2026-12-20"] })),
  start: Schema.optionalKey(Time.annotate({ examples: ["12:00"] })),
  end: Schema.optionalKey(Time.annotate({ examples: ["13:00"] })),
  note: Schema.optionalKey(BookingNote.annotate({ examples: ["Rendez-vous médical"] })),
}) {}
