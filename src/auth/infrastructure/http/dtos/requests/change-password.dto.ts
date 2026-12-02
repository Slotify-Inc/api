import { Password } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class ChangePasswordDto extends Schema.Class<ChangePasswordDto>("ChangePasswordDto")({
  currentPassword: Schema.Redacted(Schema.String.annotate({ examples: ["Test1234**"] })),
  newPassword: Schema.Redacted(Password.annotate({ examples: ["Nouveau1234**"] })),
}) {}
