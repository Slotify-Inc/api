import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { CustomerKey, CustomerUpdate } from "#src/bookings/domain/customer.entity.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Effect } from "effect";

export const updateCustomer = Effect.fn("updateCustomer")(function* (
  businessId: BusinessId,
  key: CustomerKey,
  data: CustomerUpdate,
) {
  yield* (yield* BusinessRepository).findById(businessId);
  yield* (yield* BookingRepository).updateCustomer(businessId, key, {
    customerName: data.customerName,
    customerPhone: data.customerPhone?.trim() || null,
  });
});
