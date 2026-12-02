import type {
  Booking,
  BookingId,
  BookingKind,
  CreateBooking,
} from "#src/bookings/domain/booking.entity.ts";
import type {
  BookingConflictError,
  BookingNotFoundError,
} from "#src/bookings/domain/booking.errors.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Context, type DateTime, type Effect } from "effect";

export class BookingRepository extends Context.Service<
  BookingRepository,
  {
    readonly findBetween: (
      businessId: BusinessId,
      from: DateTime.Utc,
      to: DateTime.Utc,
    ) => Effect.Effect<Booking[]>;
    readonly create: (
      businessId: BusinessId,
      data: CreateBooking,
    ) => Effect.Effect<Booking, BookingConflictError>;
    readonly update: (
      businessId: BusinessId,
      id: BookingId,
      kind: typeof BookingKind.Type,
      data: CreateBooking,
    ) => Effect.Effect<Booking, BookingNotFoundError | BookingConflictError>;
    readonly delete: (
      businessId: BusinessId,
      id: BookingId,
    ) => Effect.Effect<void, BookingNotFoundError>;
  }
>()("bookings/BookingRepository") {}
