import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { BusinessAlreadyExistsError } from "#src/businesses/domain/business.errors.ts";
import { Effect } from "effect";

export const ensureNoActiveBusiness = Effect.fn("ensureNoActiveBusiness")(function* () {
  const businesses = yield* (yield* BusinessRepository).findAll();
  if (businesses.length > 0)
    return yield* new BusinessAlreadyExistsError({
      message: "This instance already has a business",
    });
});
