import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { UserId } from "#src/users/domain/user.entity.ts";
import { UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { Effect, Option } from "effect";

export const getAdmin = Effect.fn("getAdmin")(function* (id: UserId) {
  const usersRepository = yield* UserRepository;
  const user = yield* usersRepository.findById(id);
  if (Option.isNone(user) || user.value.role !== "admin") {
    return yield* new UserNotFoundError({ message: "Admin not found" });
  }
  return user.value;
});
