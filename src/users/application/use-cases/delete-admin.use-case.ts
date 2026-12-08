import { LastAdminError } from "#src/users/domain/user.errors.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { UserId } from "#src/users/domain/user.entity.ts";
import { UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { Effect } from "effect";

export const deleteAdmin = Effect.fn("deleteAdmin")(function* (id: UserId) {
  const usersRepository = yield* UserRepository;
  const admins = yield* usersRepository.findByRole("admin");
  if (!admins.some((admin) => admin.id === id)) {
    return yield* new UserNotFoundError({ message: "Admin not found" });
  }
  if (admins.length <= 1) {
    return yield* new LastAdminError({ message: "The last admin cannot be deleted" });
  }
  yield* usersRepository.delete(id);
});
