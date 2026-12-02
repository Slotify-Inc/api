import { Email, User } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class ChangeEmailDto extends Schema.Class<ChangeEmailDto>("ChangeEmailDto")({
  email: User.fields.email.annotate({ examples: [Email.make("admin@example.com")] }),
  currentPassword: Schema.Redacted(Schema.String.annotate({ examples: ["Test1234**"] })),
}) {}
