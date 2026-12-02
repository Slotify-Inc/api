import { Database } from "#src/_shared/database/database.service.ts";
import { isUniqueViolation } from "#src/_shared/database/sql.errors.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import {
  Business,
  BusinessId,
  type CreateBusiness,
  type UpdateBusiness,
} from "#src/businesses/domain/business.entity.ts";
import {
  BusinessNameTakenError,
  BusinessNotFoundError,
} from "#src/businesses/domain/business.errors.ts";
import {
  BUSINESSES_NAME_UNIQUE_CONSTRAINT,
  businessesTable,
  type BusinessRow,
} from "#src/businesses/infrastructure/database/businesses.table.ts";
import { asc, eq, sql } from "drizzle-orm";
import { DateTime, Effect, Layer } from "effect";

const toBusiness = (row: BusinessRow): Business =>
  new Business({
    id: BusinessId.make(row.id),
    name: row.name,
    description: row.description,
    timezone: row.timezone,
    slotInterval: row.slotInterval,
    openingHours: row.openingHours,
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
    updatedAt: DateTime.fromDateUnsafe(row.updatedAt),
  });

export const DrizzleBusinessRepositoryLive = Layer.effect(
  BusinessRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const findAll = Effect.fn("BusinessRepository.findAll")(function* () {
      const rows = yield* db
        .select()
        .from(businessesTable)
        .orderBy(asc(businessesTable.position), asc(businessesTable.createdAt))
        .pipe(Effect.orDie);
      return rows.map(toBusiness);
    });

    const findById = Effect.fn("BusinessRepository.findById")(function* (id: BusinessId) {
      const rows = yield* db
        .select()
        .from(businessesTable)
        .where(eq(businessesTable.id, id))
        .pipe(Effect.orDie);
      const row = rows[0];
      if (row === undefined)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
      return toBusiness(row);
    });

    const create = Effect.fn("BusinessRepository.create")(function* (data: CreateBusiness) {
      const rows = yield* db
        .insert(businessesTable)
        .values({
          name: data.name,
          description: data.description,
          position: sql<number>`(select coalesce(max(${businessesTable.position}) + 1, 0) from ${businessesTable})`,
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

    const update = Effect.fn("BusinessRepository.update")(function* (
      id: BusinessId,
      data: UpdateBusiness,
    ) {
      const rows = yield* db
        .update(businessesTable)
        .set(data)
        .where(eq(businessesTable.id, id))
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
      if (row === undefined)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
      return toBusiness(row);
    });

    const remove = Effect.fn("BusinessRepository.delete")(function* (id: BusinessId) {
      const rows = yield* db
        .delete(businessesTable)
        .where(eq(businessesTable.id, id))
        .returning({ id: businessesTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
    });

    const reorder = Effect.fn("BusinessRepository.reorder")(function* (ids: readonly BusinessId[]) {
      yield* db
        .transaction((tx) =>
          Effect.forEach(ids, (id, position) =>
            tx.update(businessesTable).set({ position }).where(eq(businessesTable.id, id)),
          ),
        )
        .pipe(Effect.orDie);
    });

    return BusinessRepository.of({ create, delete: remove, findAll, findById, update, reorder });
  }),
);
