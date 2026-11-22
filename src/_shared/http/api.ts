import { AuthApi } from "#src/auth/infrastructure/http/auth.api.ts";
import { AdminAuth, Auth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { UsersApi } from "#src/users/infrastructure/http/users.api.ts";
import { HttpApi, HttpApiMiddleware, OpenApi } from "effect/http-api";

// Badge Scalar (x-badges) affiché à côté de chaque route protégée, déduit de ses middlewares.
const securityBadges = new Map<unknown, { name: string; color: string }>([
  [Auth, { name: "Auth", color: "var(--scalar-color-blue)" }],
  [AdminAuth, { name: "Admin", color: "var(--scalar-color-red)" }],
]);

export class Api extends HttpApi.make("api")
  .add(AuthApi)
  .add(UsersApi)
  .middleware(HttpApiMiddleware.ProblemDetails)
  .prefix("/api/v1")
  .annotate(OpenApi.Transform, (spec) => {
    const badgeByOperationId = new Map<string, { name: string; color: string }>();
    for (const group of Object.values(Api.groups)) {
      for (const endpoint of Object.values(group.endpoints)) {
        for (const middleware of endpoint.middlewares) {
          const badge = securityBadges.get(middleware);
          if (badge) badgeByOperationId.set(`${group.identifier}.${endpoint.identifier}`, badge);
        }
      }
    }
    for (const operations of Object.values(spec.paths)) {
      for (const operation of Object.values(
        operations as Record<string, { operationId?: string }>,
      )) {
        const badge = badgeByOperationId.get(operation.operationId ?? "");
        if (badge) Object.assign(operation, { "x-badges": [{ ...badge, position: "after" }] });
      }
    }
    return spec;
  }) {}
