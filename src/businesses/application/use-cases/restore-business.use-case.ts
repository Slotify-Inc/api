import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { ensureNoActiveBusiness } from "#src/businesses/application/use-cases/ensure-no-active-business.use-case.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const restoreBusiness = Effect.fn("restoreBusiness")(function* (id: BusinessId) {
  yield* ensureNoActiveBusiness();
  return yield* (yield* BusinessRepository).restore(id);
});
