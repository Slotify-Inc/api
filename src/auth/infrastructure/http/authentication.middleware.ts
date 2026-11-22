import { ForbiddenError, UnauthorizedError } from "#src/auth/domain/auth.errors.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Context } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";

export class CurrentUser extends Context.Service<CurrentUser, User>()("auth/CurrentUser") {}

const security = { bearer: { ...HttpApiSecurity.bearer, scheme: "bearer" } } as const;

// N'importe quel utilisateur connecté.
export class Auth extends HttpApiMiddleware.Service<
  Auth,
  { provides: CurrentUser; requires: never }
>()("auth/Auth", { security, error: UnauthorizedError }) {}

// Connecté et admin. Vérifie le token lui-même : à utiliser seul, pas en plus d'Auth.
export class AdminAuth extends HttpApiMiddleware.Service<
  AdminAuth,
  { provides: CurrentUser; requires: never }
>()("auth/AdminAuth", { security, error: [UnauthorizedError, ForbiddenError] }) {}
