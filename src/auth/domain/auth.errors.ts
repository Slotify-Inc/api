import { Schema } from "effect";

export class UnauthorizedError extends Schema.TaggedError<UnauthorizedError>()(
  "UnauthorizedError",
  { message: Schema.String },
  { httpApiStatus: 401 },
) {}

export class IncorrectPasswordError extends Schema.TaggedError<IncorrectPasswordError>()(
  "IncorrectPasswordError",
  { message: Schema.String },
  { httpApiStatus: 403 },
) {}

export class ForbiddenError extends Schema.TaggedError<ForbiddenError>()(
  "ForbiddenError",
  { message: Schema.String },
  { httpApiStatus: 403 },
) {}
