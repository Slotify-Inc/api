import { Email, Password, PhoneNumber, User } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export class RegisterDto extends Schema.Class<RegisterDto>("RegisterDto")({
  email: User.fields.email.annotate({ examples: [Email.make("alexmonac13@gmail.com")] }),
  firstName: User.fields.firstName.annotate({ examples: ["Alexandru"] }),
  lastName: User.fields.lastName.annotate({ examples: ["Rusescu"] }),
  phoneNumber: User.fields.phoneNumber.annotate({ examples: [PhoneNumber.make("0612345678")] }),
  password: Schema.Redacted(Password.annotate({ examples: ["Test1234**"] })),
}) {}
