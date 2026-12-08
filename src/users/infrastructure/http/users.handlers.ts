import { Api } from "#src/_shared/http/api.ts";
import type { AuthService } from "#src/auth/application/services/auth.service.ts";
import { CurrentUser } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { setRefreshTokenCookie } from "#src/auth/infrastructure/http/refresh-token.cookie.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { changeEmail } from "#src/users/application/use-cases/change-email.use-case.ts";
import { changePassword } from "#src/users/application/use-cases/change-password.use-case.ts";
import { createAdmin } from "#src/users/application/use-cases/create-admin.use-case.ts";
import { deleteAdmin } from "#src/users/application/use-cases/delete-admin.use-case.ts";
import { getAdmins } from "#src/users/application/use-cases/get-admins.use-case.ts";
import { updateAdmin } from "#src/users/application/use-cases/update-admin.use-case.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetUserDto = (user: User) => new GetUserDto(user);

export const UsersHandlersLive = HttpApiBuilder.group(Api, "users", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<UserRepository | AuthService>();
    const run = Effect.provideContext(ports);
    return handlers.handleAll({
      me: Effect.fn("users.me")(function* () {
        const user = yield* CurrentUser;
        return toGetUserDto(user);
      }),
      changeEmail: Effect.fn("users.changeEmail")(function* ({ payload }) {
        const actor = yield* CurrentUser;
        return toGetUserDto(yield* run(changeEmail(actor, payload.email, payload.currentPassword)));
      }),
      changePassword: Effect.fn("users.changePassword")(function* ({ payload }) {
        const actor = yield* CurrentUser;
        const session = yield* run(
          changePassword(actor, payload.currentPassword, payload.newPassword),
        );
        yield* setRefreshTokenCookie(session);
      }),
      admins: Effect.fn("users.admins")(function* () {
        const admins = yield* run(getAdmins());
        return admins.map(toGetUserDto);
      }),
      createAdmin: Effect.fn("users.createAdmin")(function* ({ payload: { password, ...data } }) {
        return toGetUserDto(yield* run(createAdmin(data, password)));
      }),
      updateAdmin: Effect.fn("users.updateAdmin")(function* ({ params: { id }, payload }) {
        return toGetUserDto(yield* run(updateAdmin(id, payload)));
      }),
      deleteAdmin: Effect.fn("users.deleteAdmin")(function* ({ params: { id } }) {
        yield* run(deleteAdmin(id));
      }),
    });
  }),
);
