import { AdminAuth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { LocalDate } from "#src/availability/domain/availability.ts";
import { BookingId } from "#src/bookings/domain/booking.entity.ts";
import {
  BookingConflictError,
  BookingNotFoundError,
  InvalidBookingTimeError,
  ServiceNotOfferedError,
} from "#src/bookings/domain/booking.errors.ts";
import { CreateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/create-appointment.dto.ts";
import { CreateBlockDto } from "#src/bookings/infrastructure/http/dtos/requests/create-block.dto.ts";
import { UpdateAppointmentDto } from "#src/bookings/infrastructure/http/dtos/requests/update-appointment.dto.ts";
import { GetBookingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-booking.dto.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import { EmployeeNotFoundError } from "#src/employees/domain/employee.errors.ts";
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
      ],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Book a service at a local date and time; without employeeId, assigns the first free employee",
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
    HttpApiEndpoint.delete("deleteBooking", "/bookings/:bookingId", {
      params: { ...business, bookingId: BookingId },
      error: BookingNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Delete an appointment or a block"),
  )
  .prefix("/businesses/:businessId") {}
