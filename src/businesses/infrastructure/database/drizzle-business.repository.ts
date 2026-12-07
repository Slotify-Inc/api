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
  BusinessAlreadyExistsError,
  BusinessNameTakenError,
  BusinessNotFoundError,
} from "#src/businesses/domain/business.errors.ts";
import {
  BUSINESSES_NAME_UNIQUE_CONSTRAINT,
  BUSINESSES_SINGLE_ACTIVE_CONSTRAINT,
  businessesTable,
  type BusinessRow,
} from "#src/businesses/infrastructure/database/businesses.table.ts";
import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { DateTime, Effect, Layer } from "effect";

const active = (id: BusinessId) =>
  and(eq(businessesTable.id, id), isNull(businessesTable.archivedAt));

const toDomainError = (error: {
  readonly cause: unknown;
}): Effect.Effect<never, BusinessAlreadyExistsError | BusinessNameTakenError> => {
  if (isUniqueViolation(error, BUSINESSES_SINGLE_ACTIVE_CONSTRAINT))
    return Effect.fail(
      new BusinessAlreadyExistsError({ message: "This instance already has a business" }),
    );
  if (isUniqueViolation(error, BUSINESSES_NAME_UNIQUE_CONSTRAINT))
    return Effect.fail(new BusinessNameTakenError({ message: "Business name is already taken" }));
  return Effect.die(error);
};

const nameTaken = (error: { readonly cause: unknown }) =>
  isUniqueViolation(error, BUSINESSES_NAME_UNIQUE_CONSTRAINT)
    ? Effect.fail(new BusinessNameTakenError({ message: "Business name is already taken" }))
    : Effect.die(error);

const nextPosition = sql<number>`(select coalesce(max(${businessesTable.position}) + 1, 0) from ${businessesTable})`;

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
        .where(isNull(businessesTable.archivedAt))
        .orderBy(asc(businessesTable.position), asc(businessesTable.createdAt))
        .pipe(Effect.orDie);
      return rows.map(toBusiness);
    });

    const findArchived = Effect.fn("BusinessRepository.findArchived")(function* () {
      const rows = yield* db
        .select()
        .from(businessesTable)
        .where(isNotNull(businessesTable.archivedAt))
        .orderBy(desc(businessesTable.archivedAt))
        .pipe(Effect.orDie);
      return rows.map(toBusiness);
    });

    const findById = Effect.fn("BusinessRepository.findById")(function* (id: BusinessId) {
      const rows = yield* db.select().from(businessesTable).where(active(id)).pipe(Effect.orDie);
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
          position: nextPosition,
        })
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", toDomainError));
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
        .where(active(id))
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", nameTaken));
      const row = rows[0];
      if (row === undefined)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
      return toBusiness(row);
    });

    const archive = Effect.fn("BusinessRepository.archive")(function* (id: BusinessId) {
      const rows = yield* db
        .update(businessesTable)
        .set({ archivedAt: new Date() })
        .where(active(id))
        .returning({ id: businessesTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
    });

    const restore = Effect.fn("BusinessRepository.restore")(function* (id: BusinessId) {
      const rows = yield* db
        .update(businessesTable)
        .set({ archivedAt: null, position: nextPosition })
        .where(and(eq(businessesTable.id, id), isNotNull(businessesTable.archivedAt)))
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", toDomainError));
      const row = rows[0];
      if (row === undefined)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
      return toBusiness(row);
    });

    const remove = Effect.fn("BusinessRepository.delete")(function* (id: BusinessId) {
      const rows = yield* db
        .delete(businessesTable)
        .where(active(id))
        .returning({ id: businessesTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new BusinessNotFoundError({ message: "Business not found" });
    });

    const reorder = Effect.fn("BusinessRepository.reorder")(function* (ids: readonly BusinessId[]) {
      yield* db
        .transaction((tx) =>
          Effect.forEach(ids, (id, position) =>
            tx.update(businessesTable).set({ position }).where(active(id)),
          ),
        )
        .pipe(Effect.orDie);
    });

    return BusinessRepository.of({
      findAll,
      findArchived,
      findById,
      create,
      update,
      archive,
      restore,
      delete: remove,
      reorder,
    });
  }),
);
