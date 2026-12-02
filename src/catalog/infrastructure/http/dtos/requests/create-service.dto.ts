import { Service } from "#src/catalog/domain/service.entity.ts";
import { Schema } from "effect";

export class CreateServiceDto extends Schema.Class<CreateServiceDto>("CreateServiceDto")({
  categoryId: Service.fields.categoryId,
  name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(100)).pipe(
    Schema.decodeTo(Service.fields.name),
  ),
  description: Schema.Trim.pipe(Schema.decodeTo(Service.fields.description)),
  durationMinutes: Service.fields.durationMinutes,
  priceCents: Service.fields.priceCents,
  visible: Service.fields.visible,
  bookable: Service.fields.bookable,
}) {}
