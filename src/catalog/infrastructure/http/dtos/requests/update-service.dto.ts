import { CreateServiceDto } from "#src/catalog/infrastructure/http/dtos/requests/create-service.dto.ts";
import { Schema, Struct } from "effect";

export class UpdateServiceDto extends Schema.Class<UpdateServiceDto>("UpdateServiceDto")(
  CreateServiceDto.mapFields(Struct.map(Schema.optionalKey)).fields,
) {}
