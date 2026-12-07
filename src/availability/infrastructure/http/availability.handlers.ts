import { Api } from "#src/_shared/http/api.ts";
import { getPublicAvailability } from "#src/availability/application/use-cases/get-public-availability.use-case.ts";
import { getAvailability } from "#src/availability/application/use-cases/get-availability.use-case.ts";
import { GetSlotDto } from "#src/availability/infrastructure/http/dtos/responses/get-slot.dto.ts";
import type { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

export const AvailabilityHandlersLive = HttpApiBuilder.group(Api, "availability", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<
      BookingRepository | BusinessRepository | CatalogRepository | EmployeeRepository
    >();
    const run = Effect.provideContext(ports);

    return handlers.handleAll({
      getAvailability: Effect.fn("availability.getAvailability")(function* ({
        params: { businessId },
        query,
      }) {
        return (yield* run(getAvailability(businessId, query))).map((slot) => new GetSlotDto(slot));
      }),

      getPublicAvailability: Effect.fn("availability.getPublicAvailability")(function* ({
        params: { businessId },
        query,
      }) {
        return (yield* run(getPublicAvailability(businessId, query))).map(
          (slot) => new GetSlotDto(slot),
        );
      }),
    });
  }),
);
