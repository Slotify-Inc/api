import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { isPermutationOf } from "#src/catalog/domain/catalog.entity.ts";
import { InvalidOrderError } from "#src/catalog/domain/catalog.errors.ts";
import { Effect } from "effect";

export const reorderBusinesses = Effect.fn("reorderBusinesses")(function* (
  ids: readonly BusinessId[],
) {
  const businessRepository = yield* BusinessRepository;
  const businesses = yield* businessRepository.findAll();
  if (
    !isPermutationOf(
      businesses.map((business) => business.id),
      ids,
    )
  )
    return yield* new InvalidOrderError({
      message: "ids must list every business exactly once",
    });
  yield* businessRepository.reorder(ids);
});
