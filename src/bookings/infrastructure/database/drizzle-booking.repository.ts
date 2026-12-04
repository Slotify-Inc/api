import { Database } from "#src/_shared/database/database.service.ts";
import { isConstraintViolation } from "#src/_shared/database/sql.errors.ts";
import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import {
  Booking,
  BookingId,
  type BookingKind,
  type CreateBooking,
  Payment,
} from "#src/bookings/domain/booking.entity.ts";
import {
  BookingConflictError,
  BookingNotFoundError,
  CustomerNotFoundError,
} from "#src/bookings/domain/booking.errors.ts";
import {
  CUSTOMERS_PAGE_SIZE,
  Customer,
  CustomerKey,
  type CustomerSearch,
  type CustomerUpdate,
} from "#src/bookings/domain/customer.entity.ts";
import {
  BOOKINGS_NO_OVERLAP_CONSTRAINT,
  type BookingRow,
  bookingsTable,
} from "#src/bookings/infrastructure/database/bookings.table.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { UserId } from "#src/users/domain/user.entity.ts";
import { and, asc, desc, eq, gt, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { DateTime, Effect, Layer, Option } from "effect";

const toBooking = (row: BookingRow): Booking =>
  new Booking({
    id: BookingId.make(row.id),
    businessId: BusinessId.make(row.businessId),
    employeeId: EmployeeId.make(row.employeeId),
    kind: row.kind,
    serviceId: row.serviceId === null ? null : ServiceId.make(row.serviceId),
    customerId: row.customerId === null ? null : UserId.make(row.customerId),
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    note: row.note,
    startsAt: DateTime.fromDateUnsafe(row.startsAt),
    endsAt: DateTime.fromDateUnsafe(row.endsAt),
    payment:
      row.paymentMethod === null || row.paidAmountCents === null || row.paidAt === null
        ? null
        : new Payment({
            amountCents: row.paidAmountCents,
            method: row.paymentMethod,
            paidAt: DateTime.fromDateUnsafe(row.paidAt),
          }),
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
    updatedAt: DateTime.fromDateUnsafe(row.updatedAt),
  });

const phoneDigits = sql`regexp_replace(coalesce(${bookingsTable.customerPhone}, ''), '\\D', '', 'g')`;

const customerKey = sql<string>`case
  when ${bookingsTable.customerId} is not null then 'u:' || ${bookingsTable.customerId}
  when ${phoneDigits} <> '' then 'p:' || ${phoneDigits}
  else 'n:' || lower(trim(coalesce(${bookingsTable.customerName}, '')))
end`;

const toDateTime = (value: Date | string | null) =>
  value === null ? null : DateTime.fromDateUnsafe(new Date(value));

export const DrizzleBookingRepositoryLive = Layer.effect(
  BookingRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const hasAppointments = Effect.fn("BookingRepository.hasAppointments")(function* (
      businessId: BusinessId,
      filter: {
        readonly employeeId?: EmployeeId;
        readonly serviceId?: ServiceId;
        readonly endingAfter?: DateTime.Utc;
      },
    ) {
      const rows = yield* db
        .select({ id: bookingsTable.id })
        .from(bookingsTable)
        .where(
          and(
            eq(bookingsTable.businessId, businessId),
            eq(bookingsTable.kind, "appointment"),
            filter.employeeId === undefined
              ? undefined
              : eq(bookingsTable.employeeId, filter.employeeId),
            filter.serviceId === undefined
              ? undefined
              : eq(bookingsTable.serviceId, filter.serviceId),
            filter.endingAfter === undefined
              ? undefined
              : gt(bookingsTable.endsAt, DateTime.toDateUtc(filter.endingAfter)),
          ),
        )
        .limit(1)
        .pipe(Effect.orDie);
      return rows.length > 0;
    });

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

    const findById = Effect.fn("BookingRepository.findById")(function* (
      businessId: BusinessId,
      id: BookingId,
    ) {
      const [row] = yield* db
        .select()
        .from(bookingsTable)
        .where(and(eq(bookingsTable.id, id), eq(bookingsTable.businessId, businessId)))
        .pipe(Effect.orDie);
      return Option.fromNullishOr(row).pipe(Option.map(toBooking));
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

    const setPayment = Effect.fn("BookingRepository.setPayment")(function* (
      businessId: BusinessId,
      id: BookingId,
      payment: Payment | null,
    ) {
      const [row] = yield* db
        .update(bookingsTable)
        .set({
          paidAmountCents: payment?.amountCents ?? null,
          paymentMethod: payment?.method ?? null,
          paidAt: payment === null ? null : DateTime.toDateUtc(payment.paidAt),
        })
        .where(
          and(
            eq(bookingsTable.id, id),
            eq(bookingsTable.businessId, businessId),
            eq(bookingsTable.kind, "appointment"),
          ),
        )
        .returning()
        .pipe(Effect.orDie);
      if (row === undefined)
        return yield* new BookingNotFoundError({ message: "Appointment not found" });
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

    const findCustomers = Effect.fn("BookingRepository.findCustomers")(function* (
      businessId: BusinessId,
      query: CustomerSearch,
    ) {
      const pattern =
        query.search === undefined ? undefined : `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
      const digits = query.search?.replace(/\D/g, "") ?? "";
      const rows = yield* db
        .select({
          key: customerKey,
          userId: sql<string | null>`(array_agg(${bookingsTable.customerId}))[1]`,
          name: sql<string>`coalesce((array_agg(${bookingsTable.customerName} order by ${bookingsTable.startsAt} desc))[1], '')`,
          phone: sql<
            string | null
          >`(array_agg(${bookingsTable.customerPhone} order by ${bookingsTable.startsAt} desc) filter (where ${bookingsTable.customerPhone} <> ''))[1]`,
          appointmentCount: sql<number>`count(*)::int`,
          lastAppointmentAt: sql<
            Date | string | null
          >`max(${bookingsTable.startsAt}) filter (where ${bookingsTable.startsAt} <= now())`,
          nextAppointmentAt: sql<
            Date | string | null
          >`min(${bookingsTable.startsAt}) filter (where ${bookingsTable.startsAt} > now())`,
          total: sql<number>`(count(*) over ())::int`,
        })
        .from(bookingsTable)
        .where(
          and(
            eq(bookingsTable.businessId, businessId),
            eq(bookingsTable.kind, "appointment"),
            query.accountsOnly ? isNotNull(bookingsTable.customerId) : undefined,
          ),
        )
        .groupBy(sql`1`)
        .having(
          pattern === undefined
            ? undefined
            : sql`bool_or(${bookingsTable.customerName} ilike ${pattern}${
                digits.length >= 2 ? sql` or ${phoneDigits} like ${`%${digits}%`}` : sql``
              }${
                query.matchingUserIds.length > 0
                  ? sql` or ${inArray(bookingsTable.customerId, [...query.matchingUserIds])}`
                  : sql``
              })`,
        )
        .orderBy(desc(sql`max(${bookingsTable.startsAt})`), asc(sql`1`))
        .limit(CUSTOMERS_PAGE_SIZE)
        .offset((query.page - 1) * CUSTOMERS_PAGE_SIZE)
        .pipe(Effect.orDie);
      return {
        total: rows[0]?.total ?? 0,
        items: rows.map(
          (row) =>
            new Customer({
              key: CustomerKey.make(row.key),
              userId: row.userId === null ? null : UserId.make(row.userId),
              name: row.name,
              phone: row.phone,
              email: null,
              appointmentCount: row.appointmentCount,
              lastAppointmentAt: toDateTime(row.lastAppointmentAt),
              nextAppointmentAt: toDateTime(row.nextAppointmentAt),
            }),
        ),
      };
    });

    const updateCustomer = Effect.fn("BookingRepository.updateCustomer")(function* (
      businessId: BusinessId,
      key: CustomerKey,
      data: CustomerUpdate,
    ) {
      const rows = yield* db
        .update(bookingsTable)
        .set(data)
        .where(
          and(
            eq(bookingsTable.businessId, businessId),
            eq(bookingsTable.kind, "appointment"),
            sql`${customerKey} = ${key}`,
          ),
        )
        .returning({ id: bookingsTable.id })
        .pipe(Effect.orDie);
      if (rows.length === 0)
        return yield* new CustomerNotFoundError({ message: "Customer not found" });
    });

    return BookingRepository.of({
      findBetween,
      hasAppointments,
      findById,
      create,
      update,
      setPayment,
      delete: remove,
      findCustomers,
      updateCustomer,
    });
  }),
);
