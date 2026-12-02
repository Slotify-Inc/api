import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { appointmentBooking } from "#src/bookings/application/use-cases/create-appointment.use-case.ts";
import type { BookingId, ExistingAppointment } from "#src/bookings/domain/booking.entity.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const updateAppointment = Effect.fn("updateAppointment")(function* (
  businessId: BusinessId,
  id: BookingId,
  data: ExistingAppointment,
) {
  const booking = yield* appointmentBooking(businessId, data);
  return yield* (yield* BookingRepository).update(businessId, id, "appointment", booking);
});
