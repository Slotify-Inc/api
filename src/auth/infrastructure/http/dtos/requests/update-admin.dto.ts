import { RegisterDto } from "#src/auth/infrastructure/http/dtos/requests/register.dto.ts";
import { Schema, Struct } from "effect";

export class UpdateAdminDto extends Schema.Class<UpdateAdminDto>("UpdateAdminDto")(
  RegisterDto.mapFields((fields) =>
    Struct.map(Struct.omit(fields, ["password"]), Schema.optionalKey),
  ).fields,
) {}
