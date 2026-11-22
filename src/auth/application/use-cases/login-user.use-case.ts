import { TokenService } from "#src/auth/application/ports/token.service.ts";
import { authenticateUser } from "#src/auth/application/use-cases/authenticate-user.use-case.ts";
import { Effect, type Redacted } from "effect";

export const loginUser = Effect.fn("loginUser")(function* (
  email: string,
  password: Redacted.Redacted<string>,
) {
  const user = yield* authenticateUser(email, password);
  const tokens = yield* TokenService;
  const token = yield* tokens.issue(user.id);
  return { user, token };
});
