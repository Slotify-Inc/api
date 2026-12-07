import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { ensureNoActiveBusiness } from "#src/businesses/application/use-cases/ensure-no-active-business.use-case.ts";
import type { CreateBusiness } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const createBusiness = Effect.fn("createBusiness")(function* (data: CreateBusiness) {
  yield* ensureNoActiveBusiness();
  return yield* (yield* BusinessRepository).create(data);
});
