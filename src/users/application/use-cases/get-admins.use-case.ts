import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Effect } from "effect";

export const getAdmins = Effect.fn("getAdmins")(function* () {
  const usersRepository = yield* UserRepository;
  return yield* usersRepository.findByRole("admin");
});
