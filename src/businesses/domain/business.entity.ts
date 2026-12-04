import { OpeningHours, SlotInterval, TimeZone } from "#src/businesses/domain/business-settings.ts";
import { Schema } from "effect";

export const BusinessId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("BusinessId"));
export type BusinessId = typeof BusinessId.Type;

export class Business extends Schema.Class<Business>("Business")({
  id: BusinessId,
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(255)),
  description: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(1024)),
  timezone: TimeZone,
  slotInterval: SlotInterval,
  openingHours: OpeningHours,
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export const BusinessRemoval = Schema.Literals(["deleted", "archived"]);
export type BusinessRemoval = typeof BusinessRemoval.Type;

export type CreateBusiness = Pick<Business, "name" | "description">;
export type UpdateBusiness = Partial<Omit<Business, "id" | "createdAt" | "updatedAt">>;
