import { UnauthorizedError } from "#src/auth/domain/auth.errors.ts";
import { LoginDto } from "#src/auth/infrastructure/http/dtos/requests/login.dto.ts";
import { RegisterDto } from "#src/auth/infrastructure/http/dtos/requests/register.dto.ts";
import { AuthDto } from "#src/auth/infrastructure/http/dtos/responses/auth.dto.ts";
import { EmailTakenError } from "#src/users/domain/user.errors.ts";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

export class AuthApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.post("register", "/register", {
      payload: RegisterDto,
      success: AuthDto,
      error: EmailTakenError,
    })
      .annotate(OpenApi.Summary, "Register")
      .annotate(OpenApi.Description, "Sets the refresh token in an httpOnly cookie."),
    HttpApiEndpoint.post("login", "/login", {
      payload: LoginDto,
      success: AuthDto,
      error: UnauthorizedError,
    })
      .annotate(OpenApi.Summary, "Login")
      .annotate(OpenApi.Description, "Sets the refresh token in an httpOnly cookie."),
    HttpApiEndpoint.post("refresh", "/refresh", {
      success: AuthDto,
      error: UnauthorizedError,
    })
      .annotate(OpenApi.Summary, "Refresh the session")
      .annotate(
        OpenApi.Description,
        "Rotates the refresh token cookie and returns a new access token. Reusing a rotated token revokes the whole session.",
      ),
    HttpApiEndpoint.post("logout", "/logout").annotate(OpenApi.Summary, "Logout"),
  )
  .prefix("/auth") {}
