import { Business } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export class CreateBusinessDto extends Schema.Class<CreateBusinessDto>("CreateBusinessDto")({
  name: Business.fields.name,
  description: Business.fields.description,
}) {}
