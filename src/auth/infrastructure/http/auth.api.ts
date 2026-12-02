import {
  IncorrectPasswordError,
  LastAdminError,
  UnauthorizedError,
} from "#src/auth/domain/auth.errors.ts";
import { AdminAuth, Auth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { ChangeEmailDto } from "#src/auth/infrastructure/http/dtos/requests/change-email.dto.ts";
import { ChangePasswordDto } from "#src/auth/infrastructure/http/dtos/requests/change-password.dto.ts";
import { LoginDto } from "#src/auth/infrastructure/http/dtos/requests/login.dto.ts";
import { RegisterDto } from "#src/auth/infrastructure/http/dtos/requests/register.dto.ts";
import { UpdateAdminDto } from "#src/auth/infrastructure/http/dtos/requests/update-admin.dto.ts";
import { AuthDto } from "#src/auth/infrastructure/http/dtos/responses/auth.dto.ts";
import { UserId } from "#src/users/domain/user.entity.ts";
import { EmailTakenError, UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

export class AuthApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.post("register", "/register", {
      payload: RegisterDto,
      success: AuthDto,
      error: EmailTakenError,
    }).annotate(OpenApi.Summary, "Register"),
    HttpApiEndpoint.post("login", "/login", {
      payload: LoginDto,
      success: AuthDto,
      error: UnauthorizedError,
    }).annotate(OpenApi.Summary, "Login"),
    HttpApiEndpoint.patch("changeEmail", "/me/email", {
      payload: ChangeEmailDto,
      success: GetUserDto,
      error: [IncorrectPasswordError, EmailTakenError, UserNotFoundError],
    })
      .middleware(Auth)
      .annotate(OpenApi.Summary, "Change the current user's email"),
    HttpApiEndpoint.put("changePassword", "/me/password", {
      payload: ChangePasswordDto,
      error: [IncorrectPasswordError, UserNotFoundError],
    })
      .middleware(Auth)
      .annotate(OpenApi.Summary, "Change the current user's password"),
    HttpApiEndpoint.get("admins", "/admins", {
      success: Schema.Array(GetUserDto),
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "List admin accounts"),
    HttpApiEndpoint.post("createAdmin", "/admins", {
      payload: RegisterDto,
      success: GetUserDto,
      error: EmailTakenError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Create an admin account"),
    HttpApiEndpoint.patch("updateAdmin", "/admins/:id", {
      params: { id: UserId },
      payload: UpdateAdminDto,
      success: GetUserDto,
      error: [EmailTakenError, UserNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Update an admin account"),
    HttpApiEndpoint.delete("deleteAdmin", "/admins/:id", {
      params: { id: UserId },
      error: [LastAdminError, UserNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Delete an admin account"),
  )
  .prefix("/auth") {}
