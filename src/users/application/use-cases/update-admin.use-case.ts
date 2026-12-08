import { getAdmin } from "#src/users/application/use-cases/get-admin.use-case.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { CreateUser, UserId } from "#src/users/domain/user.entity.ts";
import { Effect } from "effect";

export const updateAdmin = Effect.fn("updateAdmin")(function* (
  id: UserId,
  data: Partial<CreateUser>,
) {
  yield* getAdmin(id);
  const usersRepository = yield* UserRepository;
  return yield* usersRepository.update(id, data);
});
