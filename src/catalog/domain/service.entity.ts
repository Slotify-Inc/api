import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { Schema } from "effect";

export const ServiceId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("ServiceId"));
export type ServiceId = typeof ServiceId.Type;

export class Service extends Schema.Class<Service>("Service")({
  id: ServiceId,
  businessId: BusinessId,
  categoryId: Schema.NullOr(ServiceCategoryId),
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(100)),
  description: Schema.String.check(Schema.isMaxLength(500)),
  durationMinutes: Schema.Int.check(
    Schema.isBetween({ minimum: 5, maximum: 480 }),
    Schema.isMultipleOf(5),
  ),
  priceCents: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 10_000_000 })),
  visible: Schema.Boolean,
  bookable: Schema.Boolean,
  position: Schema.Int,
  archived: Schema.Boolean,
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export const isBookableOnline = (service: Service) =>
  service.visible && service.bookable && !service.archived;

export const ServiceRemoval = Schema.Literals(["deleted", "archived"]);
export type ServiceRemoval = typeof ServiceRemoval.Type;

export type CreateService = Pick<
  Service,
  "categoryId" | "name" | "description" | "durationMinutes" | "priceCents" | "visible" | "bookable"
>;
export type UpdateService = Partial<CreateService>;
