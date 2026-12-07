import { Schema } from "effect";

export class BusinessNameTakenError extends Schema.TaggedError<BusinessNameTakenError>()(
  "BusinessNameTakenError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class BusinessNotFoundError extends Schema.TaggedError<BusinessNotFoundError>()(
  "BusinessNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class BusinessHasUpcomingAppointmentsError extends Schema.TaggedError<BusinessHasUpcomingAppointmentsError>()(
  "BusinessHasUpcomingAppointmentsError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class BusinessAlreadyExistsError extends Schema.TaggedError<BusinessAlreadyExistsError>()(
  "BusinessAlreadyExistsError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}
