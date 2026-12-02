import { Business } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export class GetBusinessLiteDto extends Schema.Class<GetBusinessLiteDto>("GetBusinessLiteDto")({
  id: Business.fields.id,
  name: Business.fields.name,
  description: Business.fields.description,
}) {}
