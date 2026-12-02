import { Schema } from "effect";

export class ServiceCategoryNotFoundError extends Schema.TaggedError<ServiceCategoryNotFoundError>()(
  "ServiceCategoryNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class ServiceCategoryNameTakenError extends Schema.TaggedError<ServiceCategoryNameTakenError>()(
  "ServiceCategoryNameTakenError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class ServiceNotFoundError extends Schema.TaggedError<ServiceNotFoundError>()(
  "ServiceNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class InvalidOrderError extends Schema.TaggedError<InvalidOrderError>()(
  "InvalidOrderError",
  { message: Schema.String },
  { httpApiStatus: 400 },
) {}
