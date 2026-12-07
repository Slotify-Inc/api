import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { UserId } from "#src/users/domain/user.entity.ts";
import { Schema } from "effect";

export const BookingId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("BookingId"));
export type BookingId = typeof BookingId.Type;

export const BookingKind = Schema.Literals(["appointment", "block"]);

export const CustomerName = Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(100));
export const CustomerPhone = Schema.String.check(Schema.isMaxLength(30));
export const BookingNote = Schema.String.check(Schema.isMaxLength(500));

export const PaymentMethod = Schema.Literals(["cash", "card", "check"]);
export type PaymentMethod = typeof PaymentMethod.Type;

export const AmountCents = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 10_000_000 }));

export class Payment extends Schema.Class<Payment>("Payment")({
  amountCents: AmountCents,
  method: PaymentMethod,
  paidAt: Schema.DateTimeUtc,
}) {}

export type NewPayment = Pick<Payment, "amountCents" | "method">;

export class Booking extends Schema.Class<Booking>("Booking")({
  id: BookingId,
  businessId: BusinessId,
  employeeId: EmployeeId,
  kind: BookingKind,
  serviceId: Schema.NullOr(ServiceId),
  customerId: Schema.NullOr(UserId),
  customerName: Schema.NullOr(CustomerName),
  customerPhone: Schema.NullOr(CustomerPhone),
  note: BookingNote,
  startsAt: Schema.DateTimeUtc,
  endsAt: Schema.DateTimeUtc,
  payment: Schema.NullOr(Payment),
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export type CreateBooking = Omit<
  Booking,
  "id" | "businessId" | "payment" | "createdAt" | "updatedAt"
>;

export type NewAppointment = {
  readonly serviceId: ServiceId;
  readonly employeeId?: EmployeeId;
  readonly date: string;
  readonly time: string;
  readonly customerId?: UserId;
  readonly customerName: string;
  readonly customerPhone?: string;
  readonly note?: string;
};

export type OnlineAppointment = Omit<NewAppointment, "customerId" | "customerPhone"> & {
  readonly customerPhone: string;
};

export type ExistingAppointment = NewAppointment & { readonly employeeId: EmployeeId };

export type NewBlock = {
  readonly employeeId: EmployeeId;
  readonly date: string;
  readonly endDate?: string;
  readonly start?: string;
  readonly end?: string;
  readonly note?: string;
};
