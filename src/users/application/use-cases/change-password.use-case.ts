import { AuthService } from "#src/auth/application/services/auth.service.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const changePassword = Effect.fn("changePassword")(function* (
  actor: User,
  currentPassword: Redacted.Redacted<string>,
  newPassword: Redacted.Redacted<string>,
) {
  const auth = yield* AuthService;
  const usersRepository = yield* UserRepository;
  yield* auth.verifyPassword(actor, currentPassword);
  yield* usersRepository.updatePasswordHash(actor.id, yield* auth.hashPassword(newPassword));
  return yield* auth.resetSessions(actor.id);
});
