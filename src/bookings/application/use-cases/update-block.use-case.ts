import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { blockBooking } from "#src/bookings/application/use-cases/create-block.use-case.ts";
import type { BookingId, NewBlock } from "#src/bookings/domain/booking.entity.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const updateBlock = Effect.fn("updateBlock")(function* (
  businessId: BusinessId,
  id: BookingId,
  data: NewBlock,
) {
  const booking = yield* blockBooking(businessId, data);
  return yield* (yield* BookingRepository).update(businessId, id, "block", booking);
});
