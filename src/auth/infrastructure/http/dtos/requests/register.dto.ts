import { Email, Password, PhoneNumber, User } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class RegisterDto extends Schema.Class<RegisterDto>("RegisterDto")({
  email: User.fields.email.annotate({ examples: [Email.make("jane.doe@example.com")] }),
  firstName: User.fields.firstName.annotate({ examples: ["Jane"] }),
  lastName: User.fields.lastName.annotate({ examples: ["Doe"] }),
  phoneNumber: User.fields.phoneNumber.annotate({ examples: [PhoneNumber.make("0612345678")] }),
  password: Schema.Redacted(Password.annotate({ examples: ["correct-horse-battery"] })),
}) {}
