import { addDays, localToUtc } from "#src/availability/domain/availability.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { CreateBooking, NewBlock } from "#src/bookings/domain/booking.entity.ts";
import { InvalidBookingTimeError } from "#src/bookings/domain/booking.errors.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { toMinutes } from "#src/businesses/domain/business-settings.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { EmployeeNotFoundError } from "#src/employees/domain/employee.errors.ts";
import { DateTime, Effect, Option } from "effect";

const MAX_DAYS = 62;

export const blockBooking = Effect.fn("blockBooking")(function* (
  businessId: BusinessId,
  data: NewBlock,
) {
  if ((data.start === undefined) !== (data.end === undefined))
    return yield* new InvalidBookingTimeError({
      message: "Give both start and end, or neither to block whole days",
    });
  const endDate = data.endDate ?? data.date;
  if (endDate < data.date || addDays(data.date, MAX_DAYS) < endDate)
    return yield* new InvalidBookingTimeError({
      message: `endDate must be on or after date, at most ${MAX_DAYS} days later`,
    });

  const business = yield* (yield* BusinessRepository).findById(businessId);
  const employees = yield* (yield* EmployeeRepository).findAll(businessId);
  if (!employees.some((employee) => employee.id === data.employeeId && !employee.archived))
    return yield* new EmployeeNotFoundError({ message: "Employee not found" });

  const startsAt =
    data.start === undefined
      ? localToUtc(data.date, 0, business.timezone, "compatible")
      : localToUtc(data.date, toMinutes(data.start), business.timezone);
  const endsAt =
    data.end === undefined
      ? localToUtc(addDays(endDate, 1), 0, business.timezone, "compatible")
      : localToUtc(endDate, toMinutes(data.end), business.timezone);
  if (Option.isNone(startsAt) || Option.isNone(endsAt))
    return yield* new InvalidBookingTimeError({ message: "This local time does not exist" });
  if (!DateTime.isLessThan(startsAt.value, endsAt.value))
    return yield* new InvalidBookingTimeError({ message: "start must be before end" });

  const booking: CreateBooking = {
    employeeId: data.employeeId,
    kind: "block",
    serviceId: null,
    customerName: null,
    customerId: null,
    customerPhone: null,
    note: data.note ?? "",
    startsAt: startsAt.value,
    endsAt: endsAt.value,
  };
  return booking;
});

export const createBlock = Effect.fn("createBlock")(function* (
  businessId: BusinessId,
  data: NewBlock,
) {
  const booking = yield* blockBooking(businessId, data);
  return yield* (yield* BookingRepository).create(businessId, booking);
});
