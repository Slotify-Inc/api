import { UnauthorizedError } from "#src/auth/domain/auth.errors.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Context } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";

export class CurrentUser extends Context.Service<CurrentUser, User>()("auth/CurrentUser") {}

export class Authentication extends HttpApiMiddleware.Service<
  Authentication,
  { provides: CurrentUser; requires: never }
>()("auth/Authentication", {
  security: { bearer: { ...HttpApiSecurity.bearer, scheme: "bearer" } },
  error: UnauthorizedError,
}) {}
