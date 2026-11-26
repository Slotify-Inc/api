import { Email, User } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class LoginDto extends Schema.Class<LoginDto>("LoginDto")({
  email: User.fields.email.annotate({ examples: [Email.make("alexmonac13@gmail.com")] }),
  password: Schema.Redacted(Schema.String.annotate({ examples: ["Test1234**"] })),
}) {}
