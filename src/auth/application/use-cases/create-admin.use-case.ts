import { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { CreateUser } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const createAdmin = Effect.fn("createAdmin")(function* (
  data: CreateUser,
  password: Redacted.Redacted<string>,
) {
  const hasher = yield* PasswordHasher;
  const usersRepository = yield* UserRepository;
  const passwordHash = yield* hasher.hash(password);
  return yield* usersRepository.create(data, passwordHash, "admin");
});
