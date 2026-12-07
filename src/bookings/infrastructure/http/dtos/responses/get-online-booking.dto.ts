import { Booking } from "#src/bookings/domain/booking.entity.ts";
import { Schema } from "effect";

export class GetOnlineBookingDto extends Schema.Class<GetOnlineBookingDto>("GetOnlineBookingDto")({
  id: Booking.fields.id,
  serviceId: Booking.fields.serviceId,
  employeeId: Booking.fields.employeeId,
  startsAt: Booking.fields.startsAt,
  endsAt: Booking.fields.endsAt,
}) {}
