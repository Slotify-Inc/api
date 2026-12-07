import { getPublicAvailability } from "#src/availability/application/use-cases/get-public-availability.use-case.ts";
import { createAppointment } from "#src/bookings/application/use-cases/create-appointment.use-case.ts";
import type { OnlineAppointment } from "#src/bookings/domain/booking.entity.ts";
import { BookingConflictError } from "#src/bookings/domain/booking.errors.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Effect, Option } from "effect";

export const bookOnline = Effect.fn("bookOnline")(function* (
  customer: Option.Option<User>,
  businessId: BusinessId,
  data: OnlineAppointment,
) {
  const slots = yield* getPublicAvailability(businessId, {
    serviceId: data.serviceId,
    date: data.date,
    ...(data.employeeId === undefined ? {} : { employeeId: data.employeeId }),
  });
  const employeeId = slots.find((slot) => slot.time === data.time)?.employeeIds[0];
  if (employeeId === undefined)
    return yield* new BookingConflictError({ message: "This time is no longer available" });
  return yield* createAppointment(businessId, {
    ...data,
    employeeId,
    ...(Option.isSome(customer) ? { customerId: customer.value.id } : {}),
  });
});
