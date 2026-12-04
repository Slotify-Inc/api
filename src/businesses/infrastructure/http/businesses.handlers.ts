import { Api } from "#src/_shared/http/api.ts";
import type { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { createBusiness } from "#src/businesses/application/use-cases/create-business.use-case.ts";
import { getBusiness } from "#src/businesses/application/use-cases/get-business.use-case.ts";
import { deleteBusiness } from "#src/businesses/application/use-cases/delete-business.use-case.ts";
import { getArchivedBusinesses } from "#src/businesses/application/use-cases/get-archived-businesses.use-case.ts";
import { getAllBusinesses } from "#src/businesses/application/use-cases/get-all-businesses.use-case.ts";
import { restoreBusiness } from "#src/businesses/application/use-cases/restore-business.use-case.ts";
import { reorderBusinesses } from "#src/businesses/application/use-cases/reorder-businesses.use-case.ts";
import { updateBusiness } from "#src/businesses/application/use-cases/update-business.use-case.ts";
import type { Business } from "#src/businesses/domain/business.entity.ts";
import { DeleteBusinessResultDto } from "#src/businesses/infrastructure/http/dtos/responses/delete-business-result.dto.ts";
import { GetBusinessLiteDto } from "#src/businesses/infrastructure/http/dtos/responses/get-business-lite.dto.ts";
import { GetBusinessDto } from "#src/businesses/infrastructure/http/dtos/responses/get-business.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetBusinessDto = (business: Business) => new GetBusinessDto(business);

const toGetBusinessLiteDto = ({ id, name, description }: Business) =>
  new GetBusinessLiteDto({ id, name, description });

export const BusinessesHandlersLive = HttpApiBuilder.group(Api, "businesses", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<BookingRepository | BusinessRepository>();
    const run = Effect.provideContext(ports);

    return handlers.handleAll({
      findAll: Effect.fn("businesses.findAll")(function* () {
        return (yield* run(getAllBusinesses())).map(toGetBusinessLiteDto);
      }),

      findArchived: Effect.fn("businesses.findArchived")(function* () {
        return (yield* run(getArchivedBusinesses())).map(toGetBusinessLiteDto);
      }),

      order: Effect.fn("businesses.order")(function* ({ payload }) {
        yield* run(reorderBusinesses(payload.ids));
      }),

      findById: Effect.fn("businesses.findById")(function* ({ params: { id } }) {
        return toGetBusinessDto(yield* run(getBusiness(id)));
      }),

      create: Effect.fn("businesses.create")(function* ({ payload }) {
        return toGetBusinessDto(yield* run(createBusiness(payload)));
      }),

      update: Effect.fn("businesses.update")(function* ({ params: { id }, payload }) {
        return toGetBusinessDto(yield* run(updateBusiness(id, payload)));
      }),

      updateSettings: Effect.fn("businesses.updateSettings")(function* ({
        params: { id },
        payload,
      }) {
        return toGetBusinessDto(
          yield* run(updateBusiness(id, payload)).pipe(
            Effect.catchTag("BusinessNameTakenError", Effect.die),
          ),
        );
      }),

      delete: Effect.fn("businesses.delete")(function* ({ params: { id } }) {
        return new DeleteBusinessResultDto({ outcome: yield* run(deleteBusiness(id)) });
      }),

      restore: Effect.fn("businesses.restore")(function* ({ params: { id } }) {
        return toGetBusinessDto(yield* run(restoreBusiness(id)));
      }),
    });
  }),
);
