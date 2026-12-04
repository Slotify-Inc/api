import { localToUtc } from "#src/availability/domain/availability.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { summarizeAccounting } from "#src/bookings/domain/accounting.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { DateTime, Effect, Option } from "effect";

export const getAccounting = Effect.fn("getAccounting")(function* (
  businessId: BusinessId,
  year: number,
) {
  const business = yield* (yield* BusinessRepository).findById(businessId);
  const from = localToUtc(`${year - 1}-01-01`, 0, business.timezone, "compatible");
  const to = localToUtc(`${year + 1}-01-01`, 0, business.timezone, "compatible");
  if (Option.isNone(from) || Option.isNone(to))
    return yield* Effect.die(`Invalid business time zone: ${business.timezone}`);
  const bookings = yield* (yield* BookingRepository).findBetween(businessId, from.value, to.value);
  return summarizeAccounting({
    year,
    timezone: business.timezone,
    appointments: bookings.filter((booking) => booking.kind === "appointment"),
    now: yield* DateTime.now,
  });
});
