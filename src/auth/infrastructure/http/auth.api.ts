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
    }).annotate(OpenApi.Summary, "Register"),
    HttpApiEndpoint.post("login", "/login", {
      payload: LoginDto,
      success: AuthDto,
      error: UnauthorizedError,
    }).annotate(OpenApi.Summary, "Login"),
  )
  .prefix("/auth") {}
