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

export const computeSlots = (input: {
  readonly date: string;
  readonly timezone: string;
  readonly slotInterval: number;
  readonly openingHours: OpeningHours;
  readonly employees: readonly Employee[];
  readonly serviceId: ServiceId;
  readonly durationMinutes: number;
  readonly now: DateTime.Utc;
}): Slot[] => {
  const weekday = weekdayIndex(input.date);
  const year = Number(input.date.slice(0, 4));
  const month = Number(input.date.slice(5, 7));
  const day = Number(input.date.slice(8, 10));
  const byMinute = new Map<number, EmployeeId[]>();

  for (const employee of input.employees) {
    if (!employee.active || !employee.serviceIds.includes(input.serviceId)) continue;
    const own = employee.openingHours ?? input.openingHours;
    for (const range of intersectHours(input.openingHours[weekday]!, own[weekday]!)) {
      for (let t = range.start; t + input.durationMinutes <= range.end; t += input.slotInterval) {
        byMinute.set(t, [...(byMinute.get(t) ?? []), employee.id]);
      }
    }
  }

  return [...byMinute]
    .sort(([a], [b]) => a - b)
    .flatMap(([minutes, employeeIds]) => {
      const start = DateTime.makeZoned(
        { year, month, day, hour: Math.floor(minutes / 60), minute: minutes % 60 },
        { timeZone: input.timezone, adjustForTimeZone: true, disambiguation: "reject" },
      );
      if (Option.isNone(start)) return [];
      const utc = DateTime.toUtc(start.value);
      return DateTime.isLessThan(utc, input.now)
        ? []
        : [new Slot({ time: toTime(minutes), start: utc, employeeIds })];
    });
};
