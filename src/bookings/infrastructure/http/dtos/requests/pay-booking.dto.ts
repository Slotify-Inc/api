import { Payment } from "#src/bookings/domain/booking.entity.ts";
import { Schema } from "effect";

export class PayBookingDto extends Schema.Class<PayBookingDto>("PayBookingDto")({
  amountCents: Payment.fields.amountCents.annotate({ examples: [2500] }),
  method: Payment.fields.method,
}) {}
