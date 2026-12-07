import {
  AdminAuth,
  OptionalAuth,
} from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { LocalDate } from "#src/availability/domain/availability.ts";
import { BookingId } from "#src/bookings/domain/booking.entity.ts";
import {
  BookingConflictError,
  BookingNotFoundError,
  BookingPaidError,
  CustomerNotFoundError,
  InvalidBookingTimeError,
  PaymentClosedError,
  ServiceNotOfferedError,
} from "#src/bookings/domain/booking.errors.ts";
import { AccountingYear } from "#src/bookings/domain/accounting.ts";
import { CustomerKey } from "#src/bookings/domain/customer.entity.ts";
import { CreateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/create-appointment.dto.ts";
import { BookOnlineDto } from "#src/bookings/infrastructure/http/dtos/requests/book-online.dto.ts";
import { CreateBlockDto } from "#src/bookings/infrastructure/http/dtos/requests/create-block.dto.ts";
import { UpdateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/update-appointment.dto.ts";
import { PayBookingDto } from "#src/bookings/infrastructure/http/dtos/requests/pay-booking.dto.ts";
import { GetAccountingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-accounting.dto.ts";
import { UpdateCustomerDto } from "#src/bookings/infrastructure/http/dtos/requests/update-customer.dto.ts";
import { GetCustomerPageDto } from "#src/bookings/infrastructure/http/dtos/responses/get-customer.dto.ts";
import { GetOnlineBookingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-online-booking.dto.ts";
import { GetBookingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-booking.dto.ts";
import {
  GetClosureDto,
  GetClosuresDto,
} from "#src/bookings/infrastructure/http/dtos/responses/get-closures.dto.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import { EmployeeNotFoundError } from "#src/employees/domain/employee.errors.ts";
import { UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

const business = { businessId: BusinessId };

export class BookingsApi extends HttpApiGroup.make("bookings")
  .add(
    HttpApiEndpoint.get("getBookings", "/bookings", {
      params: business,
      query: {
        from: LocalDate.annotate({ examples: ["2026-12-14"] }),
        to: LocalDate.annotate({ examples: ["2026-12-20"] }),
      },
      success: Schema.Array(GetBookingDto),
      error: [BusinessNotFoundError, InvalidBookingTimeError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Get the appointments and blocks overlapping local days from..to (inclusive, at most 62 days)",
      ),
    HttpApiEndpoint.post("createAppointment", "/bookings/appointments", {
      params: business,
      payload: CreateAppointmentDto,
      success: GetBookingDto,
      error: [
        BusinessNotFoundError,
        ServiceNotFoundError,
        EmployeeNotFoundError,
        BookingConflictError,
        InvalidBookingTimeError,
        ServiceNotOfferedError,
        UserNotFoundError,
      ],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Book a service at a local date and time; without employeeId, assigns the first free employee",
      ),
    HttpApiEndpoint.post("bookOnline", "/bookings/online", {
      params: business,
      payload: BookOnlineDto,
      success: GetOnlineBookingDto,
      error: [
        BusinessNotFoundError,
        ServiceNotFoundError,
        EmployeeNotFoundError,
        BookingConflictError,
        InvalidBookingTimeError,
        ServiceNotOfferedError,
        UserNotFoundError,
      ],
    })
      .middleware(OptionalAuth)
      .annotate(
        OpenApi.Summary,
        "Book a free slot as a customer; signed in, the appointment is linked to the account",
      ),
    HttpApiEndpoint.post("createBlock", "/bookings/blocks", {
      params: business,
      payload: CreateBlockDto,
      success: GetBookingDto,
      error: [
        BusinessNotFoundError,
        EmployeeNotFoundError,
        BookingConflictError,
        InvalidBookingTimeError,
      ],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Block an employee from start on date to end on endDate (defaults to date), or whole local days without them",
      ),
    HttpApiEndpoint.put("updateAppointment", "/bookings/appointments/:bookingId", {
      params: { ...business, bookingId: BookingId },
      payload: UpdateAppointmentDto,
      success: GetBookingDto,
      error: [
        BusinessNotFoundError,
        BookingNotFoundError,
        ServiceNotFoundError,
        EmployeeNotFoundError,
        BookingConflictError,
        InvalidBookingTimeError,
        ServiceNotOfferedError,
        UserNotFoundError,
      ],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Move or edit an appointment"),
    HttpApiEndpoint.put("updateBlock", "/bookings/blocks/:bookingId", {
      params: { ...business, bookingId: BookingId },
      payload: CreateBlockDto,
      success: GetBookingDto,
      error: [
        BusinessNotFoundError,
        BookingNotFoundError,
        EmployeeNotFoundError,
        BookingConflictError,
        InvalidBookingTimeError,
      ],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Move or edit a block"),
    HttpApiEndpoint.get("getCustomers", "/customers", {
      params: business,
      query: {
        search: Schema.optionalKey(
          Schema.String.check(Schema.isMaxLength(100)).annotate({ examples: ["martin"] }),
        ),
        accounts: Schema.optionalKey(Schema.Literal("true")),
        page: Schema.optionalKey(
          Schema.NumberFromString.check(Schema.isInt(), Schema.isGreaterThanOrEqualTo(1)),
        ),
      },
      success: GetCustomerPageDto,
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "List the customers who booked at this business, grouped by account, else phone, else name (20 per page)",
      ),
    HttpApiEndpoint.put("updateCustomer", "/customers/:customerKey", {
      params: { ...business, customerKey: CustomerKey },
      payload: UpdateCustomerDto,
      error: [BusinessNotFoundError, CustomerNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Rename a customer or change their phone on all their appointments at this business",
      ),
    HttpApiEndpoint.delete("deleteBooking", "/bookings/:bookingId", {
      params: { ...business, bookingId: BookingId },
      error: [BookingNotFoundError, BookingPaidError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Delete an appointment or a block; a paid appointment needs its payment cancelled first",
      ),
    HttpApiEndpoint.put("payBooking", "/bookings/:bookingId/payment", {
      params: { ...business, bookingId: BookingId },
      payload: PayBookingDto,
      success: GetBookingDto,
      error: [BookingNotFoundError, PaymentClosedError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Record or correct how much an appointment was paid, and how, until a register closure includes it",
      ),
    HttpApiEndpoint.delete("cancelPayment", "/bookings/:bookingId/payment", {
      params: { ...business, bookingId: BookingId },
      success: GetBookingDto,
      error: [BookingNotFoundError, PaymentClosedError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Mark an appointment as unpaid again, until a register closure includes its payment",
      ),
    HttpApiEndpoint.get("getAccounting", "/accounting", {
      params: business,
      query: {
        year: Schema.NumberFromString.pipe(Schema.decodeTo(AccountingYear)).annotate({
          examples: [2026],
        }),
      },
      success: GetAccountingDto,
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Revenue of a year per local month of the appointment (with the previous year), per employee and service, and the past appointments left unpaid (latest 50)",
      ),
    HttpApiEndpoint.get("getClosures", "/closures", {
      params: business,
      success: GetClosuresDto,
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Register closures (Z), latest first, and the payments cashed in since the last one",
      ),
    HttpApiEndpoint.post("closeRegister", "/closures", {
      params: business,
      success: GetClosureDto,
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Close the register (Z): number and freeze the payments cashed in since the last closure",
      ),
  )
  .prefix("/businesses/:businessId") {}
