import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const deleteBusiness = Effect.fn("deleteBusiness")(function* (id: BusinessId) {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.delete(id);
});
