import {
  Accounting,
  EmployeeRevenue,
  MonthRevenue,
  ServiceRevenue,
} from "#src/bookings/domain/accounting.ts";
import { GetBookingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-booking.dto.ts";
import { Schema } from "effect";

export class GetAccountingDto extends Schema.Class<GetAccountingDto>("GetAccountingDto")({
  year: Accounting.fields.year,
  months: Schema.Array(MonthRevenue),
  byEmployee: Schema.Array(EmployeeRevenue),
  byService: Schema.Array(ServiceRevenue),
  unpaidCount: Accounting.fields.unpaidCount,
  unpaid: Schema.Array(GetBookingDto),
}) {}
