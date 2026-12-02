import { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import { authenticateUser } from "#src/auth/application/use-cases/authenticate-user.use-case.ts";
import { startSession } from "#src/auth/application/use-cases/start-session.use-case.ts";
import { Effect, type Redacted } from "effect";

export const loginUser = Effect.fn("loginUser")(function* (
  email: string,
  password: Redacted.Redacted<string>,
) {
  const user = yield* authenticateUser(email, password);
  const refreshTokens = yield* RefreshTokenRepository;
  yield* refreshTokens.deleteExpired();
  const session = yield* startSession(user.id);
  return { user, session };
});
