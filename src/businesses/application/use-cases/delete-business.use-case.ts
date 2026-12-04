import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId, BusinessRemoval } from "#src/businesses/domain/business.entity.ts";
import { BusinessHasUpcomingAppointmentsError } from "#src/businesses/domain/business.errors.ts";
import { DateTime, Effect } from "effect";

export const deleteBusiness = Effect.fn("deleteBusiness")(function* (id: BusinessId) {
  const businesses = yield* BusinessRepository;
  const bookings = yield* BookingRepository;
  yield* businesses.findById(id);
  if (yield* bookings.hasAppointments(id, { endingAfter: yield* DateTime.now }))
    return yield* new BusinessHasUpcomingAppointmentsError({
      message: "Cancel this business's upcoming appointments first",
    });
  if (yield* bookings.hasAppointments(id, {})) {
    yield* businesses.archive(id);
    return "archived" satisfies BusinessRemoval;
  }
  yield* businesses.delete(id);
  return "deleted" satisfies BusinessRemoval;
});
