import type { CustomerName, CustomerPhone } from "#src/bookings/domain/booking.entity.ts";
import { UserId } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export const CustomerKey = Schema.String.check(
  Schema.isPattern(/^[upn]:/),
  Schema.isMaxLength(200),
).pipe(Schema.brand("CustomerKey"));
export type CustomerKey = typeof CustomerKey.Type;

export class Customer extends Schema.Class<Customer>("Customer")({
  key: CustomerKey,
  userId: Schema.NullOr(UserId),
  name: Schema.String,
  phone: Schema.NullOr(Schema.String),
  email: Schema.NullOr(Schema.String),
  appointmentCount: Schema.Int,
  lastAppointmentAt: Schema.NullOr(Schema.DateTimeUtc),
  nextAppointmentAt: Schema.NullOr(Schema.DateTimeUtc),
}) {}

export const CUSTOMERS_PAGE_SIZE = 20;

export type CustomerQuery = {
  readonly search?: string;
  readonly accountsOnly: boolean;
  readonly page: number;
};

export type CustomerSearch = CustomerQuery & { readonly matchingUserIds: readonly UserId[] };

export type CustomerPage = { readonly items: Customer[]; readonly total: number };

export type CustomerUpdate = {
  readonly customerName: typeof CustomerName.Type;
  readonly customerPhone: typeof CustomerPhone.Type | null;
};
