import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { Effect } from "effect";

export const getArchivedBusinesses = Effect.fn("getArchivedBusinesses")(function* () {
  return yield* (yield* BusinessRepository).findArchived();
});
