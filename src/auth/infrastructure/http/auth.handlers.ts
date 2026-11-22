import { Api } from "#src/_shared/http/api.ts";
import type { TokenService } from "#src/auth/application/ports/token.service.ts";
import type { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { loginUser } from "#src/auth/application/use-cases/login-user.use-case.ts";
import { registerUser } from "#src/auth/application/use-cases/register-user.use-case.ts";
import { AuthDto } from "#src/auth/infrastructure/http/dtos/responses/auth.dto.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import type { AccessToken } from "#src/auth/domain/auth.entity.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toAuthDto = ({ user, token }: { user: User; token: AccessToken }) =>
  new AuthDto({ user: new GetUserDto(user), token });

export const AuthHandlersLive = HttpApiBuilder.group(Api, "auth", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<UserRepository | PasswordHasher | TokenService>();
    const run = Effect.provideContext(ports);
    return handlers.handleAll({
      register: Effect.fn("auth.register")(function* ({ payload: { password, ...data } }) {
        return toAuthDto(yield* run(registerUser(data, password)));
      }),
      login: Effect.fn("auth.login")(function* ({ payload }) {
        return toAuthDto(yield* run(loginUser(payload.email, payload.password)));
      }),
    });
  }),
);
