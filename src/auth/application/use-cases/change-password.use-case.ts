import { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { verifyPassword } from "#src/auth/application/use-cases/verify-password.use-case.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const changePassword = Effect.fn("changePassword")(function* (
  actor: User,
  currentPassword: Redacted.Redacted<string>,
  newPassword: Redacted.Redacted<string>,
) {
  yield* verifyPassword(actor, currentPassword);
  const hasher = yield* PasswordHasher;
  const usersRepository = yield* UserRepository;
  const passwordHash = yield* hasher.hash(newPassword);
  yield* usersRepository.updatePasswordHash(actor.id, passwordHash);
});
