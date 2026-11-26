import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { Effect } from "effect";

export const getAllBusinesses = Effect.fn("getAllBusinesses")(function* () {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.findAll();
});
