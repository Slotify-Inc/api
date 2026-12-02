import { AuthApi } from "#src/auth/infrastructure/http/auth.api.ts";
import {
  AdminAuth,
  Auth,
  OptionalAuth,
} from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { AvailabilityApi } from "#src/availability/infrastructure/http/availability.api.ts";
import { BookingsApi } from "#src/bookings/infrastructure/http/bookings.api.ts";
import { BusinessesApi } from "#src/businesses/infrastructure/http/businesses.api.ts";
import { CatalogApi } from "#src/catalog/infrastructure/http/catalog.api.ts";
import { EmployeesApi } from "#src/employees/infrastructure/http/employees.api.ts";
import { UsersApi } from "#src/users/infrastructure/http/users.api.ts";
import { HttpApi, HttpApiMiddleware, OpenApi } from "effect/http-api";

// Badge Scalar (x-badges) affiché à côté de chaque route protégée, déduit de ses middlewares.
const securityBadges = new Map<unknown, { name: string; color: string }>([
  [OptionalAuth, { name: "Optional auth", color: "var(--scalar-color-3)" }],
  [Auth, { name: "Auth", color: "var(--scalar-color-blue)" }],
  [AdminAuth, { name: "Admin", color: "var(--scalar-color-red)" }],
]);

export class Api extends HttpApi.make("api")
  .add(AuthApi)
  .add(UsersApi)
  .add(BusinessesApi)
  .add(CatalogApi)
  .add(EmployeesApi)
  .add(AvailabilityApi)
  .add(BookingsApi)
  .middleware(HttpApiMiddleware.ProblemDetails)
  .prefix("/api/v1")
  .annotate(OpenApi.Transform, (spec) => {
    const badgeByOperationId = new Map<string, { name: string; color: string }>();
    const optionalAuthOperationIds = new Set<string>();
    for (const group of Object.values(Api.groups)) {
      for (const endpoint of Object.values(group.endpoints)) {
        for (const middleware of endpoint.middlewares) {
          const operationId = `${group.identifier}.${endpoint.identifier}`;
          const badge = securityBadges.get(middleware);
          if (badge) badgeByOperationId.set(operationId, badge);
          if (middleware === OptionalAuth) optionalAuthOperationIds.add(operationId);
        }
      }
    }
    for (const operations of Object.values(spec.paths)) {
      for (const operation of Object.values(
        operations as Record<string, { operationId?: string; security?: Array<object> }>,
      )) {
        const operationId = operation.operationId ?? "";
        const badge = badgeByOperationId.get(operationId);
        if (badge) Object.assign(operation, { "x-badges": [{ ...badge, position: "after" }] });
        // {} = aucune sécurité requise : en OpenAPI, c'est ce qui rend le token facultatif.
        if (optionalAuthOperationIds.has(operationId)) {
          operation.security = [{}, ...(operation.security ?? [])];
        }
      }
    }
    return spec;
  }) {}
