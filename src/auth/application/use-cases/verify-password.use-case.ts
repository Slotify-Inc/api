import { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { IncorrectPasswordError } from "#src/auth/domain/auth.errors.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Effect, Option, type Redacted } from "effect";

export const verifyPassword = Effect.fn("verifyPassword")(function* (
  user: User,
  password: Redacted.Redacted<string>,
) {
  const usersRepository = yield* UserRepository;
  const hasher = yield* PasswordHasher;
  const credentials = yield* usersRepository.findCredentials(user.email);
  const valid = yield* hasher.verify(
    password,
    Option.map(credentials, (c) => c.passwordHash),
  );
  if (!valid) return yield* new IncorrectPasswordError({ message: "Incorrect password" });
});
