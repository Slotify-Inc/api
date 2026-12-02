import { Schema } from "effect";

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

export const Time = Schema.String.check(
  Schema.isPattern(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "Expected a time in HH:MM format" }),
);

export const TimeRange = Schema.Struct({ start: Time, end: Time }).check(
  Schema.makeFilter(
    ({ start, end }) => toMinutes(start) < toMinutes(end) || "start must be before end",
  ),
);
export type TimeRange = typeof TimeRange.Type;

export const DayHours = Schema.Array(TimeRange).check(
  Schema.makeFilter(
    (ranges) =>
      ranges.every(
        (range, i) => i === 0 || toMinutes(ranges[i - 1]!.end) <= toMinutes(range.start),
      ) || "ranges must be sorted and must not overlap",
  ),
);

export const OpeningHours = Schema.Tuple([
  DayHours,
  DayHours,
  DayHours,
  DayHours,
  DayHours,
  DayHours,
  DayHours,
]);
export type OpeningHours = typeof OpeningHours.Type;

const isTimeZone = (zone: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

export const TimeZone = Schema.String.check(
  Schema.makeFilter((zone: string) => isTimeZone(zone) || "Expected an IANA time zone"),
);

export const SlotInterval = Schema.Literals([5, 10, 15, 20, 30, 60]);
export type SlotInterval = typeof SlotInterval.Type;

const WEEKDAY: readonly TimeRange[] = [
  { start: "09:00", end: "12:00" },
  { start: "14:00", end: "18:00" },
];

export const DEFAULT_BUSINESS_SETTINGS = {
  timezone: "Europe/Paris",
  slotInterval: 15,
  openingHours: [WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, [], []],
} satisfies { timezone: string; slotInterval: SlotInterval; openingHours: OpeningHours };
