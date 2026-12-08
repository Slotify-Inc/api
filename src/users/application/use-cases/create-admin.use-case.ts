import { AuthService } from "#src/auth/application/services/auth.service.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { CreateUser } from "#src/users/domain/user.entity.ts";
import { Effect, type Redacted } from "effect";

export const createAdmin = Effect.fn("createAdmin")(function* (
  data: CreateUser,
  password: Redacted.Redacted<string>,
) {
  const auth = yield* AuthService;
  const usersRepository = yield* UserRepository;
  const passwordHash = yield* auth.hashPassword(password);
  return yield* usersRepository.create(data, passwordHash, "admin");
});
