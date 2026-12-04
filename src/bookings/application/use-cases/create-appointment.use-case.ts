import { getAvailability } from "#src/availability/application/use-cases/get-availability.use-case.ts";
import { localToUtc } from "#src/availability/domain/availability.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { CreateBooking, NewAppointment } from "#src/bookings/domain/booking.entity.ts";
import {
  BookingConflictError,
  InvalidBookingTimeError,
  ServiceNotOfferedError,
} from "#src/bookings/domain/booking.errors.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { toMinutes } from "#src/businesses/domain/business-settings.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { EmployeeNotFoundError } from "#src/employees/domain/employee.errors.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { DateTime, Effect, Option } from "effect";

export const appointmentBooking = Effect.fn("appointmentBooking")(function* (
  businessId: BusinessId,
  data: NewAppointment,
  currentServiceId: ServiceId | null = null,
) {
  const business = yield* (yield* BusinessRepository).findById(businessId);
  const services = yield* (yield* CatalogRepository).findServices(businessId);
  const service = services.find(
    (candidate) =>
      candidate.id === data.serviceId && (!candidate.archived || candidate.id === currentServiceId),
  );
  if (service === undefined)
    return yield* new ServiceNotFoundError({ message: "Service not found" });

  if (data.customerId !== undefined) {
    const customer = yield* (yield* UserRepository).findById(data.customerId);
    if (Option.isNone(customer))
      return yield* new UserNotFoundError({ message: "Customer account not found" });
  }

  const startsAt = localToUtc(data.date, toMinutes(data.time), business.timezone);
  if (Option.isNone(startsAt))
    return yield* new InvalidBookingTimeError({ message: "This local time does not exist" });

  let employeeId = data.employeeId;
  if (employeeId === undefined) {
    const slots = yield* getAvailability(businessId, { serviceId: service.id, date: data.date });
    employeeId = slots.find((slot) => slot.time === data.time)?.employeeIds[0];
    if (employeeId === undefined)
      return yield* new BookingConflictError({ message: "No employee is free at this time" });
  } else {
    const employees = yield* (yield* EmployeeRepository).findAll(businessId);
    const employee = employees.find(
      (candidate) => candidate.id === employeeId && !candidate.archived,
    );
    if (employee === undefined)
      return yield* new EmployeeNotFoundError({ message: "Employee not found" });
    if (!employee.serviceIds.includes(service.id))
      return yield* new ServiceNotOfferedError({
        message: "This employee does not offer this service",
      });
  }

  const booking: CreateBooking = {
    employeeId,
    kind: "appointment",
    serviceId: service.id,
    customerId: data.customerId ?? null,
    customerName: data.customerName,
    customerPhone: data.customerPhone ?? null,
    note: data.note ?? "",
    startsAt: startsAt.value,
    endsAt: DateTime.add(startsAt.value, { minutes: service.durationMinutes }),
  };
  return booking;
});

export const createAppointment = Effect.fn("createAppointment")(function* (
  businessId: BusinessId,
  data: NewAppointment,
) {
  const booking = yield* appointmentBooking(businessId, data);
  return yield* (yield* BookingRepository).create(businessId, booking);
});
