import { Slot } from "#src/availability/domain/availability.ts";
import { Schema } from "effect";

export class GetSlotDto extends Schema.Class<GetSlotDto>("GetSlotDto")({
  time: Slot.fields.time,
  start: Slot.fields.start,
  employeeIds: Slot.fields.employeeIds,
}) {}
