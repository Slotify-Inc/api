import { Api } from "#src/_shared/http/api.ts";
import type { TokenService } from "#src/auth/application/ports/token.service.ts";
import type { PasswordHasher } from "#src/auth/application/ports/password.hasher.ts";
import { changeEmail } from "#src/auth/application/use-cases/change-email.use-case.ts";
import { changePassword } from "#src/auth/application/use-cases/change-password.use-case.ts";
import { createAdmin } from "#src/auth/application/use-cases/create-admin.use-case.ts";
import { deleteAdmin } from "#src/auth/application/use-cases/delete-admin.use-case.ts";
import { updateAdmin } from "#src/auth/application/use-cases/update-admin.use-case.ts";
import { getAdmins } from "#src/auth/application/use-cases/get-admins.use-case.ts";
import { CurrentUser } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { loginUser } from "#src/auth/application/use-cases/login-user.use-case.ts";
import { registerUser } from "#src/auth/application/use-cases/register-user.use-case.ts";
import { AuthDto } from "#src/auth/infrastructure/http/dtos/responses/auth.dto.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import type { AccessToken } from "#src/auth/domain/auth.entity.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetUserDto = (user: User) => new GetUserDto(user);

const toAuthDto = ({ user, token }: { user: User; token: AccessToken }) =>
  new AuthDto({ user: toGetUserDto(user), token });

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
      changeEmail: Effect.fn("auth.changeEmail")(function* ({ payload }) {
        const actor = yield* CurrentUser;
        return toGetUserDto(yield* run(changeEmail(actor, payload.email, payload.currentPassword)));
      }),
      changePassword: Effect.fn("auth.changePassword")(function* ({ payload }) {
        const actor = yield* CurrentUser;
        yield* run(changePassword(actor, payload.currentPassword, payload.newPassword));
      }),
      admins: Effect.fn("auth.admins")(function* () {
        const admins = yield* run(getAdmins());
        return admins.map(toGetUserDto);
      }),
      createAdmin: Effect.fn("auth.createAdmin")(function* ({ payload: { password, ...data } }) {
        return toGetUserDto(yield* run(createAdmin(data, password)));
      }),
      updateAdmin: Effect.fn("auth.updateAdmin")(function* ({ params: { id }, payload }) {
        return toGetUserDto(yield* run(updateAdmin(id, payload)));
      }),
      deleteAdmin: Effect.fn("auth.deleteAdmin")(function* ({ params: { id } }) {
        yield* run(deleteAdmin(id));
      }),
    });
  }),
);
