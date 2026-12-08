import { Schema } from "effect";

export class EmailTakenError extends Schema.TaggedError<EmailTakenError>()(
  "EmailTakenError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class UserNotFoundError extends Schema.TaggedError<UserNotFoundError>()(
  "UserNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class LastAdminError extends Schema.TaggedError<LastAdminError>()(
  "LastAdminError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}
