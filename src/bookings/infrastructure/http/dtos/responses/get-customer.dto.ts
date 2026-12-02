import { Customer } from "#src/bookings/domain/customer.entity.ts";
import { Schema } from "effect";

export class GetCustomerDto extends Schema.Class<GetCustomerDto>("GetCustomerDto")(
  Customer.fields,
) {}

export class GetCustomerPageDto extends Schema.Class<GetCustomerPageDto>("GetCustomerPageDto")({
  items: Schema.Array(GetCustomerDto),
  total: Schema.Int,
}) {}
