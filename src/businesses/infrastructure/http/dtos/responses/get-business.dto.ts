import { Business } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export class GetBusinessDto extends Schema.Class<GetBusinessDto>("GetBusinessDto")({
  id: Business.fields.id,
  name: Business.fields.name,
  description: Business.fields.description,
}) {}
