import { CreateBusinessDto } from "#src/businesses/infrastructure/http/dtos/requests/create-business.dto.ts";
import { Schema, Struct } from "effect";

export class UpdateBusinessDto extends Schema.Class<UpdateBusinessDto>("UpdateBusinessDto")(
  CreateBusinessDto.mapFields(Struct.map(Schema.optionalKey)).fields,
) {}
