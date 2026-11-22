import { ForbiddenError, UnauthorizedError } from "#src/auth/domain/auth.errors.ts";
import type { User } from "#src/users/domain/user.entity.ts";
import { Context, type Option } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";

export class CurrentUser extends Context.Service<CurrentUser, User>()("auth/CurrentUser") {}

// Utilisateur connecté s'il a envoyé un token, sinon Option.none().
export class MaybeCurrentUser extends Context.Service<MaybeCurrentUser, Option.Option<User>>()(
  "auth/MaybeCurrentUser",
) {}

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

// Token facultatif : sans token on passe en anonyme, un token invalide reste une 401.
export class OptionalAuth extends HttpApiMiddleware.Service<
  OptionalAuth,
  { provides: MaybeCurrentUser; requires: never }
>()("auth/OptionalAuth", { security, error: UnauthorizedError }) {}
