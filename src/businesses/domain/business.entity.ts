import { Schema } from "effect";

export const BusinessId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("BusinessId"));
export type BusinessId = typeof BusinessId.Type;

export class Business extends Schema.Class<Business>("Business")({
  id: BusinessId,
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(255)),
  description: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(1024)),
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export type CreateBusiness = Omit<Business, "id" | "createdAt" | "updatedAt">;
