import { AuthApi } from "#src/auth/infrastructure/http/auth.api.ts";
import { UsersApi } from "#src/users/infrastructure/http/users.api.ts";
import { HttpApi, HttpApiMiddleware } from "effect/http-api";

export class Api extends HttpApi.make("api")
  .add(AuthApi)
  .add(UsersApi)
  .middleware(HttpApiMiddleware.ProblemDetails)
  .prefix("/api/v1") {}
