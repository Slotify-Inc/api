import { Booking } from "#src/bookings/domain/booking.entity.ts";
import { Schema } from "effect";

export class GetBookingDto extends Schema.Class<GetBookingDto>("GetBookingDto")({
  id: Booking.fields.id,
  employeeId: Booking.fields.employeeId,
  kind: Booking.fields.kind,
  serviceId: Booking.fields.serviceId,
  customerId: Booking.fields.customerId,
  customerName: Booking.fields.customerName,
  customerPhone: Booking.fields.customerPhone,
  note: Booking.fields.note,
  startsAt: Booking.fields.startsAt,
  endsAt: Booking.fields.endsAt,
  payment: Booking.fields.payment,
}) {}
