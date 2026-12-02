import { verifyPassword } from "#src/auth/application/use-cases/verify-password.use-case.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { Email, User } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const changeEmail = Effect.fn("changeEmail")(function* (
  actor: User,
  email: Email,
  currentPassword: Redacted.Redacted<string>,
) {
  yield* verifyPassword(actor, currentPassword);
  const usersRepository = yield* UserRepository;
  return yield* usersRepository.updateEmail(actor.id, email);
});
