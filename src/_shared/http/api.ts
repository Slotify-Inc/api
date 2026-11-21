import { HttpApi, HttpApiMiddleware } from "effect/http-api";

export class Api extends HttpApi.make("api")
  .middleware(HttpApiMiddleware.ProblemDetails)
  .prefix("/api/v1") {}
