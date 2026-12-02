import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BookingId } from "#src/bookings/domain/booking.entity.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const deleteBooking = Effect.fn("deleteBooking")(function* (
  businessId: BusinessId,
  id: BookingId,
) {
  return yield* (yield* BookingRepository).delete(businessId, id);
});
