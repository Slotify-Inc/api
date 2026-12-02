import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export class OrderBusinessesDto extends Schema.Class<OrderBusinessesDto>("OrderBusinessesDto")({
  ids: Schema.Array(BusinessId),
}) {}
