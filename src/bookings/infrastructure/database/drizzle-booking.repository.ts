import { Database } from "#src/_shared/database/database.service.ts";
import { isConstraintViolation } from "#src/_shared/database/sql.errors.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import {
  Booking,
  BookingId,
  type BookingKind,
  type CreateBooking,
} from "#src/bookings/domain/booking.entity.ts";
import { BookingConflictError, BookingNotFoundError } from "#src/bookings/domain/booking.errors.ts";
import {
  BOOKINGS_NO_OVERLAP_CONSTRAINT,
  type BookingRow,
  bookingsTable,
} from "#src/bookings/infrastructure/database/bookings.table.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { and, asc, eq, gt, lt } from "drizzle-orm";
import { DateTime, Effect, Layer } from "effect";

const toBooking = (row: BookingRow): Booking =>
  new Booking({
    id: BookingId.make(row.id),
    businessId: BusinessId.make(row.businessId),
    employeeId: EmployeeId.make(row.employeeId),
    kind: row.kind,
    serviceId: row.serviceId === null ? null : ServiceId.make(row.serviceId),
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    note: row.note,
    startsAt: DateTime.fromDateUnsafe(row.startsAt),
    endsAt: DateTime.fromDateUnsafe(row.endsAt),
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
    updatedAt: DateTime.fromDateUnsafe(row.updatedAt),
  });

export const DrizzleBookingRepositoryLive = Layer.effect(
  BookingRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const findBetween = Effect.fn("BookingRepository.findBetween")(function* (
      businessId: BusinessId,
      from: DateTime.Utc,
      to: DateTime.Utc,
    ) {
      const rows = yield* db
        .select()
        .from(bookingsTable)
        .where(
          and(
            eq(bookingsTable.businessId, businessId),
            lt(bookingsTable.startsAt, DateTime.toDateUtc(to)),
            gt(bookingsTable.endsAt, DateTime.toDateUtc(from)),
          ),
        )
        .orderBy(asc(bookingsTable.startsAt))
        .pipe(Effect.orDie);
      return rows.map(toBooking);
    });

    const toRow = (data: CreateBooking) => ({
      ...data,
      startsAt: DateTime.toDateUtc(data.startsAt),
      endsAt: DateTime.toDateUtc(data.endsAt),
    });

    const onOverlap = (error: { readonly cause: unknown }) =>
      isConstraintViolation(error, BOOKINGS_NO_OVERLAP_CONSTRAINT)
        ? Effect.fail(
            new BookingConflictError({
              message: "The employee already has a booking at this time",
            }),
          )
        : Effect.die(error);

    const create = Effect.fn("BookingRepository.create")(function* (
      businessId: BusinessId,
      data: CreateBooking,
    ) {
      const [row] = yield* db
        .insert(bookingsTable)
        .values({ ...toRow(data), businessId })
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", onOverlap));
      if (row === undefined) return yield* Effect.die("INSERT ... RETURNING returned no rows");
      return toBooking(row);
    });

    const update = Effect.fn("BookingRepository.update")(function* (
      businessId: BusinessId,
      id: BookingId,
      kind: typeof BookingKind.Type,
      data: CreateBooking,
    ) {
      const [row] = yield* db
        .update(bookingsTable)
        .set(toRow(data))
        .where(
          and(
            eq(bookingsTable.id, id),
            eq(bookingsTable.businessId, businessId),
            eq(bookingsTable.kind, kind),
          ),
        )
        .returning()
        .pipe(Effect.catchTag("EffectDrizzleQueryError", onOverlap));
      if (row === undefined)
        return yield* new BookingNotFoundError({ message: "Booking not found" });
      return toBooking(row);
    });

    const remove = Effect.fn("BookingRepository.delete")(function* (
      businessId: BusinessId,
      id: BookingId,
    ) {
      const rows = yield* db
        .delete(bookingsTable)
        .where(and(eq(bookingsTable.id, id), eq(bookingsTable.businessId, businessId)))
        .returning({ id: bookingsTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new BookingNotFoundError({ message: "Booking not found" });
    });

    return BookingRepository.of({ findBetween, create, update, delete: remove });
  }),
);
