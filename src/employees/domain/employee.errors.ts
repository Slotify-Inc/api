import { Schema } from "effect";

export class EmployeeNotFoundError extends Schema.TaggedError<EmployeeNotFoundError>()(
  "EmployeeNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class EmployeeNameTakenError extends Schema.TaggedError<EmployeeNameTakenError>()(
  "EmployeeNameTakenError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class EmployeeHasUpcomingAppointmentsError extends Schema.TaggedError<EmployeeHasUpcomingAppointmentsError>()(
  "EmployeeHasUpcomingAppointmentsError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}
