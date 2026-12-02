import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId, UpdateBusiness } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const updateBusiness = Effect.fn("updateBusiness")(function* (
  id: BusinessId,
  data: UpdateBusiness,
) {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.update(id, data);
});
