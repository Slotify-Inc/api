import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const restoreBusiness = Effect.fn("restoreBusiness")(function* (id: BusinessId) {
  return yield* (yield* BusinessRepository).restore(id);
});
