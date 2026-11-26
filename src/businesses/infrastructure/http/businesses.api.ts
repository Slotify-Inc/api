import { AdminAuth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { BusinessNameTakenError } from "#src/businesses/domain/business.errors.ts";
import { CreateBusinessDto } from "#src/businesses/infrastructure/http/dtos/requests/create-business.dto.ts";
import { GetBusinessDto } from "#src/businesses/infrastructure/http/dtos/responses/get-business.dto.ts";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

export class BusinessesApi extends HttpApiGroup.make("businesses")
  .add(
    HttpApiEndpoint.post("create", "/", {
      payload: CreateBusinessDto,
      success: GetBusinessDto,
      error: BusinessNameTakenError,
    }).annotate(OpenApi.Summary, "Create a new business"),
  )
  .middleware(AdminAuth)
  .prefix("/businesses") {}
