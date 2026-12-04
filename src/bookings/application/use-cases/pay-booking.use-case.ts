import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { type BookingId, type NewPayment, Payment } from "#src/bookings/domain/booking.entity.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { DateTime, Effect } from "effect";

export const payBooking = Effect.fn("payBooking")(function* (
  businessId: BusinessId,
  id: BookingId,
  data: NewPayment,
) {
  const payment = new Payment({ ...data, paidAt: yield* DateTime.now });
  return yield* (yield* BookingRepository).setPayment(businessId, id, payment);
});
