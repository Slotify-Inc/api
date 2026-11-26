import { Schema } from "effect";

export class BusinessNameTakenError extends Schema.TaggedError<BusinessNameTakenError>()(
  "BusinessNameTakenError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}
