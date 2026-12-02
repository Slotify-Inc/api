import { addDays, localToUtc } from "#src/availability/domain/availability.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { InvalidBookingTimeError } from "#src/bookings/domain/booking.errors.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect, Option } from "effect";

const MAX_DAYS = 62;

export const getBookings = Effect.fn("getBookings")(function* (
  businessId: BusinessId,
  query: { readonly from: string; readonly to: string },
) {
  if (query.to < query.from || addDays(query.from, MAX_DAYS) < query.to)
    return yield* new InvalidBookingTimeError({
      message: `to must be on or after from, at most ${MAX_DAYS} days later`,
    });
  const business = yield* (yield* BusinessRepository).findById(businessId);
  const from = localToUtc(query.from, 0, business.timezone, "compatible");
  const to = localToUtc(addDays(query.to, 1), 0, business.timezone, "compatible");
  if (Option.isNone(from) || Option.isNone(to)) return [];
  return yield* (yield* BookingRepository).findBetween(businessId, from.value, to.value);
});
