import { Schema } from "effect";

export class LoginDto extends Schema.Class<LoginDto>("LoginDto")({
  email: Schema.String,
  password: Schema.Redacted(Schema.String),
}) {}
