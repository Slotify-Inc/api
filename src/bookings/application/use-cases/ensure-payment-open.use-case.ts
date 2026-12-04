import { ClosureRepository } from "#src/bookings/application/ports/closure.repository.ts";
import type { Booking } from "#src/bookings/domain/booking.entity.ts";
import { PaymentClosedError } from "#src/bookings/domain/booking.errors.ts";
import { DateTime, Effect, Option } from "effect";

export const ensurePaymentOpen = Effect.fn("ensurePaymentOpen")(function* (booking: Booking) {
  if (booking.payment === null) return;
  const lastClosedAt = yield* (yield* ClosureRepository).lastClosedAt(booking.businessId);
  if (
    Option.isSome(lastClosedAt) &&
    DateTime.isLessThanOrEqualTo(booking.payment.paidAt, lastClosedAt.value)
  )
    return yield* new PaymentClosedError({
      message: "This payment is part of a register closure and can no longer be changed",
    });
});
