import { AdminAuth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { LocalDate } from "#src/availability/domain/availability.ts";
import { GetSlotDto } from "#src/availability/infrastructure/http/dtos/responses/get-slot.dto.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { EmployeeNotFoundError } from "#src/employees/domain/employee.errors.ts";
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

const availabilityQuery = {
  serviceId: ServiceId,
  date: LocalDate.annotate({ examples: ["2026-12-14"] }),
  employeeId: Schema.optionalKey(EmployeeId),
};

export class AvailabilityApi extends HttpApiGroup.make("availability")
  .add(
    HttpApiEndpoint.get("getAvailability", "/availability", {
      params: { businessId: BusinessId },
      query: availabilityQuery,
      success: Schema.Array(GetSlotDto),
      error: [BusinessNotFoundError, ServiceNotFoundError, EmployeeNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Get the free start times of a service on a day, in the business's time zone, with the employees free at each",
      ),
    HttpApiEndpoint.get("getPublicAvailability", "/availability/public", {
      params: { businessId: BusinessId },
      query: availabilityQuery,
      success: Schema.Array(GetSlotDto),
      error: [BusinessNotFoundError, ServiceNotFoundError, EmployeeNotFoundError],
    }).annotate(
      OpenApi.Summary,
      "Get the free start times of a service customers can book online, on a local day",
    ),
  )
  .prefix("/businesses/:businessId") {}
