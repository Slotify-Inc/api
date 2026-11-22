import { Api } from "#src/_shared/http/api.ts";
import { CurrentUser } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetUserDto = (user: User) => new GetUserDto(user);

export const UsersHandlersLive = HttpApiBuilder.group(Api, "users", (handlers) =>
  Effect.gen(function* () {
    const _ports = yield* Effect.context<UserRepository>();
    return handlers.handleAll({
      me: Effect.fn("users.me")(function* () {
        const user = yield* CurrentUser;
        return toGetUserDto(user);
      }),
    });
  }),
);
