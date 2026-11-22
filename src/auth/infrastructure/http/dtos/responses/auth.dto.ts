import { AccessToken } from "#src/auth/domain/auth.entity.ts";
import { GetUserDto } from "#src/users/infrastructure/http/dtos/responses/get-user.dto.ts";
import { Schema } from "effect";

export class AuthDto extends Schema.Class<AuthDto>("AuthDto")({
  user: GetUserDto,
  token: AccessToken,
}) {}
