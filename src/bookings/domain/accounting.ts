import { Booking } from "#src/bookings/domain/booking.entity.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { DateTime, Schema } from "effect";

export const AccountingYear = Schema.Int.check(Schema.isBetween({ minimum: 2000, maximum: 2100 }));

export const UNPAID_LIMIT = 50;

export class MonthRevenue extends Schema.Class<MonthRevenue>("MonthRevenue")({
  month: Schema.Int,
  revenueCents: Schema.Int,
  cashCents: Schema.Int,
  cardCents: Schema.Int,
  checkCents: Schema.Int,
  paidCount: Schema.Int,
  appointmentCount: Schema.Int,
  previousRevenueCents: Schema.Int,
}) {}

export class EmployeeRevenue extends Schema.Class<EmployeeRevenue>("EmployeeRevenue")({
  employeeId: EmployeeId,
  revenueCents: Schema.Int,
  paidCount: Schema.Int,
}) {}

export class ServiceRevenue extends Schema.Class<ServiceRevenue>("ServiceRevenue")({
  serviceId: Schema.NullOr(ServiceId),
  revenueCents: Schema.Int,
  paidCount: Schema.Int,
}) {}

export class Accounting extends Schema.Class<Accounting>("Accounting")({
  year: AccountingYear,
  months: Schema.Array(MonthRevenue),
  byEmployee: Schema.Array(EmployeeRevenue),
  byService: Schema.Array(ServiceRevenue),
  unpaidCount: Schema.Int,
  unpaid: Schema.Array(Booking),
}) {}

type Share = { revenueCents: number; paidCount: number };

const addTo = <K>(shares: Map<K, Share>, key: K, amountCents: number) => {
  const share = shares.get(key) ?? { revenueCents: 0, paidCount: 0 };
  share.revenueCents += amountCents;
  share.paidCount += 1;
  shares.set(key, share);
};

const byRevenue = (a: Share, b: Share) => b.revenueCents - a.revenueCents;

export const summarizeAccounting = (input: {
  readonly year: number;
  readonly timezone: string;
  readonly appointments: readonly Booking[];
  readonly now: DateTime.Utc;
}): Accounting => {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    revenueCents: 0,
    cashCents: 0,
    cardCents: 0,
    checkCents: 0,
    paidCount: 0,
    appointmentCount: 0,
    previousRevenueCents: 0,
  }));
  const byEmployee = new Map<EmployeeId, Share>();
  const byService = new Map<ServiceId | null, Share>();
  const unpaid: Booking[] = [];

  for (const booking of input.appointments) {
    const local = DateTime.toParts(DateTime.setZoneNamedUnsafe(booking.startsAt, input.timezone));
    const month = months[local.month - 1]!;
    const amountCents = booking.payment?.amountCents ?? 0;
    if (local.year === input.year - 1) {
      month.previousRevenueCents += amountCents;
      continue;
    }
    if (local.year !== input.year) continue;

    month.appointmentCount += 1;
    if (booking.payment === null) {
      if (DateTime.isLessThanOrEqualTo(booking.endsAt, input.now)) unpaid.push(booking);
      continue;
    }
    month.revenueCents += amountCents;
    month.paidCount += 1;
    month[`${booking.payment.method}Cents`] += amountCents;
    addTo(byEmployee, booking.employeeId, amountCents);
    addTo(byService, booking.serviceId, amountCents);
  }

  return new Accounting({
    year: input.year,
    months: months.map((month) => new MonthRevenue(month)),
    byEmployee: [...byEmployee]
      .sort(([, a], [, b]) => byRevenue(a, b))
      .map(([employeeId, share]) => new EmployeeRevenue({ employeeId, ...share })),
    byService: [...byService]
      .sort(([, a], [, b]) => byRevenue(a, b))
      .map(([serviceId, share]) => new ServiceRevenue({ serviceId, ...share })),
    unpaidCount: unpaid.length,
    unpaid: unpaid
      .sort((a, b) => (DateTime.isLessThan(a.startsAt, b.startsAt) ? 1 : -1))
      .slice(0, UNPAID_LIMIT),
  });
};
