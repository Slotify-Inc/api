import { User } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class GetUserDto extends Schema.Class<GetUserDto>("GetUserDto")({
  id: User.fields.id,
  email: User.fields.email,
  firstName: User.fields.firstName,
  lastName: User.fields.lastName,
  phoneNumber: User.fields.phoneNumber,
  role: User.fields.role,
  createdAt: User.fields.createdAt,
}) {}
