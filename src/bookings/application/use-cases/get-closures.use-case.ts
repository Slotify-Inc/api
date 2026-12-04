import { ClosureRepository } from "#src/bookings/application/ports/closure.repository.ts";
import { Closures } from "#src/bookings/domain/closure.entity.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { DateTime, Effect } from "effect";

export const getClosures = Effect.fn("getClosures")(function* (businessId: BusinessId) {
  yield* (yield* BusinessRepository).findById(businessId);
  const closures = yield* ClosureRepository;
  return new Closures({
    pending: yield* closures.pending(businessId, yield* DateTime.now),
    closures: yield* closures.findAll(businessId),
  });
});
