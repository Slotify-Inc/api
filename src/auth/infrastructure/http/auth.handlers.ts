import { Api } from "#src/_shared/http/api.ts";
import type { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import type { TokenService } from "#src/auth/application/ports/token.service.ts";
import { loginUser } from "#src/auth/application/use-cases/login-user.use-case.ts";
import { registerUser } from "#src/auth/application/use-cases/register-user.use-case.ts";
import { AuthDto } from "#src/auth/infrastructure/http/dtos/responses/auth.dto.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import type { Session } from "#src/auth/domain/auth.entity.ts";
import type { RefreshTokenRepository } from "#src/auth/application/ports/refresh-token.repository.ts";
import { endSession } from "#src/auth/application/use-cases/end-session.use-case.ts";
import { refreshSession } from "#src/auth/application/use-cases/refresh-session.use-case.ts";
import {
  clearRefreshTokenCookie,
  readRefreshTokenCookie,
  setRefreshTokenCookie,
} from "#src/auth/infrastructure/http/refresh-token.cookie.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetUserDto = (user: User) => new GetUserDto(user);

const toAuthDto = Effect.fn("auth.toAuthDto")(function* ({
  user,
  session,
}: {
  user: User;
  session: Session;
}) {
  yield* setRefreshTokenCookie(session);
  return new AuthDto({ user: toGetUserDto(user), token: session.accessToken });
});

export const AuthHandlersLive = HttpApiBuilder.group(Api, "auth", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<
      UserRepository | PasswordHasher | TokenService | RefreshTokenRepository
    >();
    const run = Effect.provideContext(ports);
    return handlers.handleAll({
      register: Effect.fn("auth.register")(function* ({ payload: { password, ...data } }) {
        return yield* toAuthDto(yield* run(registerUser(data, password)));
      }),
      login: Effect.fn("auth.login")(function* ({ payload }) {
        return yield* toAuthDto(yield* run(loginUser(payload.email, payload.password)));
      }),
      refresh: Effect.fn("auth.refresh")(function* () {
        return yield* toAuthDto(yield* run(refreshSession(yield* readRefreshTokenCookie)));
      }),
      logout: Effect.fn("auth.logout")(function* () {
        yield* run(endSession(yield* readRefreshTokenCookie));
        yield* clearRefreshTokenCookie;
      }),
    });
  }),
);
