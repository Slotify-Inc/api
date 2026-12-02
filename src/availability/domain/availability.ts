import {
  type OpeningHours,
  Time,
  type TimeRange,
  toMinutes,
} from "#src/businesses/domain/business-settings.ts";
import type { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { type Employee, EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { DateTime, Option, Schema } from "effect";

export const LocalDate = Schema.String.check(
  Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/, { message: "Expected a date in YYYY-MM-DD format" }),
  Schema.makeFilter((date: string) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    return (
      (!Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date)) ||
      "Expected a valid date"
    );
  }),
);

export class Slot extends Schema.Class<Slot>("Slot")({
  time: Time,
  start: Schema.DateTimeUtc,
  employeeIds: Schema.Array(EmployeeId),
}) {}

type Interval = { readonly start: number; readonly end: number };

const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export const intersectHours = (a: readonly TimeRange[], b: readonly TimeRange[]): Interval[] =>
  a
    .flatMap((x) =>
      b.map((y) => ({
        start: Math.max(toMinutes(x.start), toMinutes(y.start)),
        end: Math.min(toMinutes(x.end), toMinutes(y.end)),
      })),
    )
    .filter((range) => range.start < range.end)
    .sort((x, y) => x.start - y.start);

export const weekdayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export const addDays = (date: string, days: number) => {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
};

export const localToUtc = (
  date: string,
  minutes: number,
  timeZone: string,
  disambiguation: "reject" | "compatible" = "reject",
): Option.Option<DateTime.Utc> => {
  const local = new Date(`${date}T00:00:00Z`);
  local.setUTCMinutes(minutes);
  return DateTime.makeZoned(
    {
      year: local.getUTCFullYear(),
      month: local.getUTCMonth() + 1,
      day: local.getUTCDate(),
      hour: local.getUTCHours(),
      minute: local.getUTCMinutes(),
    },
    { timeZone, adjustForTimeZone: true, disambiguation },
  ).pipe(Option.map(DateTime.toUtc));
};

export type BusyPeriod = {
  readonly employeeId: EmployeeId;
  readonly startsAt: DateTime.Utc;
  readonly endsAt: DateTime.Utc;
};

export const computeSlots = (input: {
  readonly date: string;
  readonly timezone: string;
  readonly slotInterval: number;
  readonly openingHours: OpeningHours;
  readonly employees: readonly Employee[];
  readonly serviceId: ServiceId;
  readonly durationMinutes: number;
  readonly busy: readonly BusyPeriod[];
  readonly now: DateTime.Utc;
}): Slot[] => {
  const weekday = weekdayIndex(input.date);
  const byMinute = new Map<number, { start: DateTime.Utc; employeeIds: EmployeeId[] }>();

  for (const employee of input.employees) {
    if (!employee.active || !employee.serviceIds.includes(input.serviceId)) continue;
    const own = employee.openingHours ?? input.openingHours;
    const busy = input.busy.filter((period) => period.employeeId === employee.id);
    for (const range of intersectHours(input.openingHours[weekday]!, own[weekday]!)) {
      for (let t = range.start; t + input.durationMinutes <= range.end; t += input.slotInterval) {
        const start = localToUtc(input.date, t, input.timezone);
        if (Option.isNone(start) || DateTime.isLessThan(start.value, input.now)) continue;
        const end = DateTime.add(start.value, { minutes: input.durationMinutes });
        const taken = busy.some(
          (period) =>
            DateTime.isLessThan(period.startsAt, end) &&
            DateTime.isLessThan(start.value, period.endsAt),
        );
        if (taken) continue;
        const slot = byMinute.get(t) ?? { start: start.value, employeeIds: [] };
        slot.employeeIds.push(employee.id);
        byMinute.set(t, slot);
      }
    }
  }

  return [...byMinute]
    .sort(([a], [b]) => a - b)
    .map(([minutes, slot]) => new Slot({ time: toTime(minutes), ...slot }));
};
