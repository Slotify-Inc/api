import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId, CreateBusiness } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const updateBusiness = Effect.fn("updateBusiness")(function* (
  id: BusinessId,
  data: Partial<CreateBusiness>,
) {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.update(id, data);
});
