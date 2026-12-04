import { ClosureRepository } from "#src/bookings/application/ports/closure.repository.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { DateTime, Effect } from "effect";

export const closeRegister = Effect.fn("closeRegister")(function* (businessId: BusinessId) {
  yield* (yield* BusinessRepository).findById(businessId);
  return yield* (yield* ClosureRepository).close(businessId, yield* DateTime.now);
});
