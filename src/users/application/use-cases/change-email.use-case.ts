import { AuthService } from "#src/auth/application/services/auth.service.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { Email, User } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const changeEmail = Effect.fn("changeEmail")(function* (
  actor: User,
  email: Email,
  currentPassword: Redacted.Redacted<string>,
) {
  const auth = yield* AuthService;
  yield* auth.verifyPassword(actor, currentPassword);
  const usersRepository = yield* UserRepository;
  return yield* usersRepository.update(actor.id, { email });
});
