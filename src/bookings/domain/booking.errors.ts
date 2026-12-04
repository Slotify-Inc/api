import { Schema } from "effect";

export class BookingNotFoundError extends Schema.TaggedError<BookingNotFoundError>()(
  "BookingNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class BookingConflictError extends Schema.TaggedError<BookingConflictError>()(
  "BookingConflictError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class InvalidBookingTimeError extends Schema.TaggedError<InvalidBookingTimeError>()(
  "InvalidBookingTimeError",
  { message: Schema.String },
  { httpApiStatus: 400 },
) {}

export class ServiceNotOfferedError extends Schema.TaggedError<ServiceNotOfferedError>()(
  "ServiceNotOfferedError",
  { message: Schema.String },
  { httpApiStatus: 400 },
) {}

export class CustomerNotFoundError extends Schema.TaggedError<CustomerNotFoundError>()(
  "CustomerNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class BookingPaidError extends Schema.TaggedError<BookingPaidError>()(
  "BookingPaidError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class PaymentClosedError extends Schema.TaggedError<PaymentClosedError>()(
  "PaymentClosedError",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}
