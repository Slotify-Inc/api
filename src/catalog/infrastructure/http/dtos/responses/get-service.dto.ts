import { Service } from "#src/catalog/domain/service.entity.ts";
import { Schema } from "effect";

export class GetServiceDto extends Schema.Class<GetServiceDto>("GetServiceDto")({
  id: Service.fields.id,
  categoryId: Service.fields.categoryId,
  name: Service.fields.name,
  description: Service.fields.description,
  durationMinutes: Service.fields.durationMinutes,
  priceCents: Service.fields.priceCents,
  visible: Service.fields.visible,
  bookable: Service.fields.bookable,
}) {}
