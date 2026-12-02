import {
  DEFAULT_BUSINESS_SETTINGS,
  OpeningHours,
  TimeZone,
} from "#src/businesses/domain/business-settings.ts";
import { Schema } from "effect";
import { describe, expect, it } from "vitest";

const week = (monday: unknown) => [monday, [], [], [], [], [], []];
const isValid = (value: unknown) => Schema.is(OpeningHours)(value);

describe("OpeningHours", () => {
  it("accepts the default week", () => {
    expect(isValid(DEFAULT_BUSINESS_SETTINGS.openingHours)).toBe(true);
  });

  it("rejects a range ending before it starts", () => {
    expect(isValid(week([{ start: "18:00", end: "09:00" }]))).toBe(false);
  });

  it("rejects overlapping or unsorted ranges", () => {
    expect(
      isValid(
        week([
          { start: "09:00", end: "13:00" },
          { start: "12:00", end: "18:00" },
        ]),
      ),
    ).toBe(false);
    expect(
      isValid(
        week([
          { start: "14:00", end: "18:00" },
          { start: "09:00", end: "12:00" },
        ]),
      ),
    ).toBe(false);
  });

  it("accepts touching ranges", () => {
    expect(
      isValid(
        week([
          { start: "09:00", end: "12:00" },
          { start: "12:00", end: "18:00" },
        ]),
      ),
    ).toBe(true);
  });

  it("rejects malformed times and weeks without 7 days", () => {
    expect(isValid(week([{ start: "9:00", end: "12:00" }]))).toBe(false);
    expect(isValid(week([{ start: "24:00", end: "25:00" }]))).toBe(false);
    expect(isValid([[], []])).toBe(false);
  });
});

describe("TimeZone", () => {
  it("accepts IANA zones only", () => {
    expect(Schema.is(TimeZone)("Europe/Paris")).toBe(true);
    expect(Schema.is(TimeZone)("UTC")).toBe(true);
    expect(Schema.is(TimeZone)("Mars/Olympus")).toBe(false);
  });
});
