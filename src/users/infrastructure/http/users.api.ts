import { Authentication } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

export class UsersApi extends HttpApiGroup.make("users")
  .add(
    HttpApiEndpoint.get("me", "/me", { success: GetUserDto })
      .middleware(Authentication)
      .annotate(OpenApi.Summary, "Current user"),
  )
  .prefix("/users") {}
