import { Database } from "#src/_shared/database/database.service.ts";
import { ClosureRepository } from "#src/bookings/application/ports/closure.repository.ts";
import { Closure, ClosureId, ClosureTotals } from "#src/bookings/domain/closure.entity.ts";
import { bookingsTable } from "#src/bookings/infrastructure/database/bookings.table.ts";
import {
  type ClosureRow,
  closuresTable,
} from "#src/bookings/infrastructure/database/closures.table.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { and, desc, eq, gt, isNotNull, lte, sql } from "drizzle-orm";
import { DateTime, Effect, Layer, Option } from "effect";

const toClosure = (row: ClosureRow): Closure =>
  new Closure({
    id: ClosureId.make(row.id),
    businessId: BusinessId.make(row.businessId),
    number: row.number,
    openedAt: row.openedAt === null ? null : DateTime.fromDateUnsafe(row.openedAt),
    closedAt: DateTime.fromDateUnsafe(row.closedAt),
    revenueCents: row.revenueCents,
    cashCents: row.cashCents,
    cardCents: row.cardCents,
    checkCents: row.checkCents,
    paidCount: row.paidCount,
  });

const sumOf = (method?: "cash" | "card" | "check") =>
  method === undefined
    ? sql<number>`coalesce(sum(${bookingsTable.paidAmountCents}), 0)::int`
    : sql<number>`coalesce(sum(${bookingsTable.paidAmountCents}) filter (where ${bookingsTable.paymentMethod} = ${method}), 0)::int`;

export const DrizzleClosureRepositoryLive = Layer.effect(
  ClosureRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    type Executor = Pick<typeof db, "select">;

    const lastOf = (executor: Executor, businessId: BusinessId) =>
      executor
        .select({ number: closuresTable.number, closedAt: closuresTable.closedAt })
        .from(closuresTable)
        .where(eq(closuresTable.businessId, businessId))
        .orderBy(desc(closuresTable.number))
        .limit(1);

    const totalsOf = (executor: Executor, businessId: BusinessId, from: Date | null, to: Date) =>
      executor
        .select({
          revenueCents: sumOf(),
          cashCents: sumOf("cash"),
          cardCents: sumOf("card"),
          checkCents: sumOf("check"),
          paidCount: sql<number>`count(*)::int`,
        })
        .from(bookingsTable)
        .where(
          and(
            eq(bookingsTable.businessId, businessId),
            isNotNull(bookingsTable.paidAt),
            from === null ? undefined : gt(bookingsTable.paidAt, from),
            lte(bookingsTable.paidAt, to),
          ),
        );

    const findAll = Effect.fn("ClosureRepository.findAll")(function* (businessId: BusinessId) {
      const rows = yield* db
        .select()
        .from(closuresTable)
        .where(eq(closuresTable.businessId, businessId))
        .orderBy(desc(closuresTable.number))
        .pipe(Effect.orDie);
      return rows.map(toClosure);
    });

    const lastClosedAt = Effect.fn("ClosureRepository.lastClosedAt")(function* (
      businessId: BusinessId,
    ) {
      const [last] = yield* lastOf(db, businessId).pipe(Effect.orDie);
      return Option.fromNullishOr(last).pipe(
        Option.map((row) => DateTime.fromDateUnsafe(row.closedAt)),
      );
    });

    const pending = Effect.fn("ClosureRepository.pending")(function* (
      businessId: BusinessId,
      until: DateTime.Utc,
    ) {
      const [last] = yield* lastOf(db, businessId).pipe(Effect.orDie);
      const openedAt = last?.closedAt ?? null;
      const [totals] = yield* totalsOf(db, businessId, openedAt, DateTime.toDateUtc(until)).pipe(
        Effect.orDie,
      );
      if (totals === undefined) return yield* Effect.die("Aggregate returned no row");
      return new ClosureTotals({
        ...totals,
        openedAt: openedAt === null ? null : DateTime.fromDateUnsafe(openedAt),
      });
    });

    const close = Effect.fn("ClosureRepository.close")(function* (
      businessId: BusinessId,
      closedAt: DateTime.Utc,
    ) {
      const rows = yield* db
        .transaction((tx) =>
          Effect.gen(function* () {
            yield* tx.execute(sql`select pg_advisory_xact_lock(hashtext(${businessId}))`);
            const [last] = yield* lastOf(tx, businessId);
            const openedAt = last?.closedAt ?? null;
            const to = DateTime.toDateUtc(closedAt);
            const [totals] = yield* totalsOf(tx, businessId, openedAt, to);
            return yield* tx
              .insert(closuresTable)
              .values({
                businessId,
                number: (last?.number ?? 0) + 1,
                openedAt,
                closedAt: to,
                revenueCents: totals?.revenueCents ?? 0,
                cashCents: totals?.cashCents ?? 0,
                cardCents: totals?.cardCents ?? 0,
                checkCents: totals?.checkCents ?? 0,
                paidCount: totals?.paidCount ?? 0,
              })
              .returning();
          }),
        )
        .pipe(Effect.orDie);
      const [row] = rows;
      if (row === undefined) return yield* Effect.die("Closure insert returned no row");
      return toClosure(row);
    });

    return ClosureRepository.of({ findAll, lastClosedAt, pending, close });
  }),
);
