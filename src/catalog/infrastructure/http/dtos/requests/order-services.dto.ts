import { Service, ServiceId } from "#src/catalog/domain/service.entity.ts";
import { Schema } from "effect";

export class OrderServicesDto extends Schema.Class<OrderServicesDto>("OrderServicesDto")({
  categoryId: Service.fields.categoryId,
  ids: Schema.Array(ServiceId),
}) {}
