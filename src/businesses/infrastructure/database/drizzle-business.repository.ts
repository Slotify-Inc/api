import { Database } from "#src/_shared/database/database.service.ts";
import { isUniqueViolation } from "#src/_shared/database/sql.errors.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import {
  Business,
  BusinessId,
  type CreateBusiness,
} from "#src/businesses/domain/business.entity.ts";
import { BusinessNameTakenError } from "#src/businesses/domain/business.errors.ts";
import {
  BUSINESSES_NAME_UNIQUE_CONSTRAINT,
  businessesTable,
  type BusinessRow,
} from "#src/businesses/infrastructure/database/businesses.table.ts";
import { DateTime, Effect, Layer } from "effect";

const toBusiness = (row: BusinessRow): Business =>
  new Business({
    id: BusinessId.make(row.id),
    name: row.name,
    description: row.description,
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
  });

export const DrizzleBusinessRepositoryLive = Layer.effect(
  BusinessRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const findAll = Effect.fn("BusinessRepository.findAll")(function* () {
      const rows = yield* db.select().from(businessesTable).pipe(Effect.orDie);
      return rows.map(toBusiness);
    });

    const create = Effect.fn("BusinessRepository.create")(function* (data: CreateBusiness) {
      const rows = yield* db
        .insert(businessesTable)
        .values({
          name: data.name,
          description: data.description,
        })
        .returning()
        .pipe(
          Effect.catchTag("EffectDrizzleQueryError", (error) =>
            isUniqueViolation(error, BUSINESSES_NAME_UNIQUE_CONSTRAINT)
              ? Effect.fail(
                  new BusinessNameTakenError({ message: "Business name is already taken" }),
                )
              : Effect.die(error),
          ),
        );
      const row = rows[0];
      if (row === undefined) return yield* Effect.die("INSERT ... RETURNING returned no rows");
      return toBusiness(row);
    });

    return BusinessRepository.of({ create, findAll });
  }),
);
