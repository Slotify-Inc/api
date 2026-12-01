import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const getBusiness = Effect.fn("getBusiness")(function* (id: BusinessId) {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.findById(id);
});
