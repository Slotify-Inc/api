import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export const ServiceCategoryId = Schema.String.check(Schema.isUUID()).pipe(
  Schema.brand("ServiceCategoryId"),
);
export type ServiceCategoryId = typeof ServiceCategoryId.Type;

export class ServiceCategory extends Schema.Class<ServiceCategory>("ServiceCategory")({
  id: ServiceCategoryId,
  businessId: BusinessId,
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(100)),
  position: Schema.Int,
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export type CreateServiceCategory = Pick<ServiceCategory, "name">;
