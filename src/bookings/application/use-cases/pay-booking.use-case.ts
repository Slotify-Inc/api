import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { ensurePaymentOpen } from "#src/bookings/application/use-cases/ensure-payment-open.use-case.ts";
import { type BookingId, type NewPayment, Payment } from "#src/bookings/domain/booking.entity.ts";
import { BookingNotFoundError } from "#src/bookings/domain/booking.errors.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { DateTime, Effect, Option } from "effect";

export const payBooking = Effect.fn("payBooking")(function* (
  businessId: BusinessId,
  id: BookingId,
  data: NewPayment,
) {
  const bookings = yield* BookingRepository;
  const booking = yield* bookings.findById(businessId, id);
  if (Option.isNone(booking))
    return yield* new BookingNotFoundError({ message: "Appointment not found" });
  yield* ensurePaymentOpen(booking.value);
  const payment = new Payment({ ...data, paidAt: yield* DateTime.now });
  return yield* bookings.setPayment(businessId, id, payment);
});
