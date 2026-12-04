import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BookingId } from "#src/bookings/domain/booking.entity.ts";
import { BookingNotFoundError, BookingPaidError } from "#src/bookings/domain/booking.errors.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect, Option } from "effect";

export const deleteBooking = Effect.fn("deleteBooking")(function* (
  businessId: BusinessId,
  id: BookingId,
) {
  const bookings = yield* BookingRepository;
  const booking = yield* bookings.findById(businessId, id);
  if (Option.isNone(booking))
    return yield* new BookingNotFoundError({ message: "Booking not found" });
  if (booking.value.payment !== null)
    return yield* new BookingPaidError({
      message: "Cancel the payment before deleting this appointment",
    });
  return yield* bookings.delete(businessId, id);
});
