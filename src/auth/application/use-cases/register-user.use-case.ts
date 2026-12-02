import { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { TokenService } from "#src/auth/application/ports/token.service.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { CreateUser } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const registerUser = Effect.fn("registerUser")(function* (
  data: CreateUser,
  password: Redacted.Redacted<string>,
) {
  const hasher = yield* PasswordHasher;
  const usersRepository = yield* UserRepository;
  const passwordHash = yield* hasher.hash(password);
  const user = yield* usersRepository.create(data, passwordHash, "user");
  const tokens = yield* TokenService;
  const token = yield* tokens.issue(user.id);
  return { user, token };
});
