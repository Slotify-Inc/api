import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { CreateBusiness } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const createBusiness = Effect.fn("createBusiness")(function* (data: CreateBusiness) {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.create(data);
});
