import { AdminAuth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import {
  BusinessAlreadyExistsError,
  BusinessHasUpcomingAppointmentsError,
  BusinessNameTakenError,
  BusinessNotFoundError,
} from "#src/businesses/domain/business.errors.ts";
import { InvalidOrderError } from "#src/catalog/domain/catalog.errors.ts";
import { OrderBusinessesDto } from "#src/businesses/infrastructure/http/dtos/requests/order-businesses.dto.ts";
import { CreateBusinessDto } from "#src/businesses/infrastructure/http/dtos/requests/create-business.dto.ts";
import { UpdateBusinessSettingsDto } from "#src/businesses/infrastructure/http/dtos/requests/update-business-settings.dto.ts";
import { UpdateBusinessDto } from "#src/businesses/infrastructure/http/dtos/requests/update-business.dto.ts";
import { DeleteBusinessResultDto } from "#src/businesses/infrastructure/http/dtos/responses/delete-business-result.dto.ts";
import { GetBusinessLiteDto } from "#src/businesses/infrastructure/http/dtos/responses/get-business-lite.dto.ts";
import { GetBusinessDto } from "#src/businesses/infrastructure/http/dtos/responses/get-business.dto.ts";
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

export class BusinessesApi extends HttpApiGroup.make("businesses")
  .add(
    HttpApiEndpoint.get("findAll", "/", {
      success: Schema.Array(GetBusinessLiteDto),
    }).annotate(OpenApi.Summary, "Get all businesses, in display order"),
    HttpApiEndpoint.get("findArchived", "/archived", {
      success: Schema.Array(GetBusinessLiteDto),
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Get archived businesses, most recently archived first"),
    HttpApiEndpoint.put("order", "/order", {
      payload: OrderBusinessesDto,
      error: InvalidOrderError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Reorder every business"),
    HttpApiEndpoint.get("findById", "/:id", {
      params: { id: BusinessId },
      success: GetBusinessDto,
      error: BusinessNotFoundError,
    }).annotate(OpenApi.Summary, "Get a business by id"),
    HttpApiEndpoint.post("create", "/", {
      payload: CreateBusinessDto,
      success: GetBusinessDto,
      error: [BusinessAlreadyExistsError, BusinessNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Create the instance's business; refused while one is active"),
    HttpApiEndpoint.patch("update", "/:id", {
      params: { id: BusinessId },
      payload: UpdateBusinessDto,
      success: GetBusinessDto,
      error: [BusinessNameTakenError, BusinessNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Update a business"),
    HttpApiEndpoint.put("updateSettings", "/:id/settings", {
      params: { id: BusinessId },
      payload: UpdateBusinessSettingsDto,
      success: GetBusinessDto,
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Replace a business's opening hours, time zone and slot interval"),
    HttpApiEndpoint.delete("delete", "/:id", {
      params: { id: BusinessId },
      success: DeleteBusinessResultDto,
      error: [BusinessNotFoundError, BusinessHasUpcomingAppointmentsError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Delete a business, or archive it when it has past appointments; refused while it has upcoming ones",
      ),
    HttpApiEndpoint.post("restore", "/:id/restore", {
      params: { id: BusinessId },
      success: GetBusinessDto,
      error: [BusinessAlreadyExistsError, BusinessNotFoundError, BusinessNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Restore an archived business; refused while one is active"),
  )
  .prefix("/businesses") {}
