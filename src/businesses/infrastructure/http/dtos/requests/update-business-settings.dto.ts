import { Business } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export class UpdateBusinessSettingsDto extends Schema.Class<UpdateBusinessSettingsDto>(
  "UpdateBusinessSettingsDto",
)({
  timezone: Business.fields.timezone,
  slotInterval: Business.fields.slotInterval,
  openingHours: Business.fields.openingHours,
}) {}
