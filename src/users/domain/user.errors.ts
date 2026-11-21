import { Schema } from "effect";

export class EmailTakenError extends Schema.TaggedError<EmailTakenError>()(
  "EmailTakenError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}
