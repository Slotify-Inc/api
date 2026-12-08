import { AuthLive, AuthMiddlewareLive, AuthServiceLive } from "#src/auth/auth.layer.ts";
import { AppConfig } from "#src/_shared/config/app.config.ts";
import { DatabaseLive } from "#src/_shared/database/database.layer.ts";
import { Api } from "#src/_shared/http/api.ts";
import { NodeHttpServer } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { HttpApiBuilder, HttpApiMiddleware, HttpApiScalar } from "effect/http-api";
import { createServer } from "node:http";
import { UsersLive } from "#src/users/users.layer.ts";
import { BusinessesLive } from "#src/businesses/businesses.layer.ts";
import { CatalogLive } from "#src/catalog/catalog.layer.ts";
import { EmployeesLive } from "#src/employees/employees.layer.ts";
import { AvailabilityLive } from "#src/availability/availability.layer.ts";
import { BookingsLive } from "#src/bookings/bookings.layer.ts";

const ApiRoutes = HttpApiBuilder.layer(Api, { openapiPath: "/api/docs/openapi.json" }).pipe(
  Layer.provide([
    AuthLive,
    UsersLive,
    BusinessesLive,
    CatalogLive,
    EmployeesLive,
    AvailabilityLive,
    BookingsLive,
  ]),
  Layer.provide([
    AuthMiddlewareLive,
    AuthServiceLive,
    HttpApiMiddleware.layerProblemDetails({ includeDetails: true }),
  ]),
);

const DocsRoutes = HttpApiScalar.layer(Api, {
  path: "/api/docs",
  scalar: { authentication: { preferredSecurityScheme: "bearer" }, theme: "laserwave" },
});

const HttpServerLive = Layer.unwrap(
  Effect.gen(function* () {
    const config = yield* AppConfig;
    return NodeHttpServer.layer(createServer, { port: config.port });
  }),
);

export const AppLayer = HttpRouter.serve(Layer.mergeAll(ApiRoutes, DocsRoutes)).pipe(
  Layer.provide(DatabaseLive),
  Layer.provide(HttpServerLive),
  Layer.provide(AppConfig.layer),
);
