import { Api } from "#src/_shared/http/api.ts";
import { MaybeCurrentUser } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import type { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { ClosureRepository } from "#src/bookings/application/ports/closure.repository.ts";
import { closeRegister } from "#src/bookings/application/use-cases/close-register.use-case.ts";
import { getClosures } from "#src/bookings/application/use-cases/get-closures.use-case.ts";
import { cancelPayment } from "#src/bookings/application/use-cases/cancel-payment.use-case.ts";
import { getAccounting } from "#src/bookings/application/use-cases/get-accounting.use-case.ts";
import { payBooking } from "#src/bookings/application/use-cases/pay-booking.use-case.ts";
import { bookOnline } from "#src/bookings/application/use-cases/book-online.use-case.ts";
import { createAppointment } from "#src/bookings/application/use-cases/create-appointment.use-case.ts";
import { createBlock } from "#src/bookings/application/use-cases/create-block.use-case.ts";
import { deleteBooking } from "#src/bookings/application/use-cases/delete-booking.use-case.ts";
import { updateAppointment } from "#src/bookings/application/use-cases/update-appointment.use-case.ts";
import { updateBlock } from "#src/bookings/application/use-cases/update-block.use-case.ts";
import { getBookings } from "#src/bookings/application/use-cases/get-bookings.use-case.ts";
import { getCustomers } from "#src/bookings/application/use-cases/get-customers.use-case.ts";
import { updateCustomer } from "#src/bookings/application/use-cases/update-customer.use-case.ts";
import type { Booking } from "#src/bookings/domain/booking.entity.ts";
import type { Closure } from "#src/bookings/domain/closure.entity.ts";
import { GetAccountingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-accounting.dto.ts";
import { GetOnlineBookingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-online-booking.dto.ts";
import { GetBookingDto } from "#src/bookings/infrastructure/http/dtos/responses/get-booking.dto.ts";
import {
  GetClosureDto,
  GetClosuresDto,
} from "#src/bookings/infrastructure/http/dtos/responses/get-closures.dto.ts";
import type { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import type { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import {
  GetCustomerDto,
  GetCustomerPageDto,
} from "#src/bookings/infrastructure/http/dtos/responses/get-customer.dto.ts";
import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

const toGetBookingDto = (booking: Booking) => new GetBookingDto(booking);
const toGetClosureDto = (closure: Closure) => new GetClosureDto(closure);

export const BookingsHandlersLive = HttpApiBuilder.group(Api, "bookings", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<
      | BookingRepository
      | ClosureRepository
      | BusinessRepository
      | CatalogRepository
      | EmployeeRepository
      | UserRepository
    >();
    const run = Effect.provideContext(ports);

    return handlers.handleAll({
      getBookings: Effect.fn("bookings.getBookings")(function* ({ params: { businessId }, query }) {
        return (yield* run(getBookings(businessId, query))).map(toGetBookingDto);
      }),

      createAppointment: Effect.fn("bookings.createAppointment")(function* ({
        params: { businessId },
        payload,
      }) {
        return toGetBookingDto(yield* run(createAppointment(businessId, payload)));
      }),

      bookOnline: Effect.fn("bookings.bookOnline")(function* ({ params: { businessId }, payload }) {
        const customer = yield* MaybeCurrentUser;
        return new GetOnlineBookingDto(yield* run(bookOnline(customer, businessId, payload)));
      }),

      createBlock: Effect.fn("bookings.createBlock")(function* ({
        params: { businessId },
        payload,
      }) {
        return toGetBookingDto(yield* run(createBlock(businessId, payload)));
      }),

      updateAppointment: Effect.fn("bookings.updateAppointment")(function* ({
        params: { businessId, bookingId },
        payload,
      }) {
        return toGetBookingDto(yield* run(updateAppointment(businessId, bookingId, payload)));
      }),

      updateBlock: Effect.fn("bookings.updateBlock")(function* ({
        params: { businessId, bookingId },
        payload,
      }) {
        return toGetBookingDto(yield* run(updateBlock(businessId, bookingId, payload)));
      }),

      getCustomers: Effect.fn("bookings.getCustomers")(function* ({
        params: { businessId },
        query,
      }) {
        const page = yield* run(
          getCustomers(businessId, {
            ...(query.search === undefined ? {} : { search: query.search }),
            accountsOnly: query.accounts === "true",
            page: query.page ?? 1,
          }),
        );
        return new GetCustomerPageDto({
          total: page.total,
          items: page.items.map((customer) => new GetCustomerDto(customer)),
        });
      }),

      updateCustomer: Effect.fn("bookings.updateCustomer")(function* ({
        params: { businessId, customerKey },
        payload,
      }) {
        yield* run(updateCustomer(businessId, customerKey, payload));
      }),

      deleteBooking: Effect.fn("bookings.deleteBooking")(function* ({
        params: { businessId, bookingId },
      }) {
        yield* run(deleteBooking(businessId, bookingId));
      }),

      payBooking: Effect.fn("bookings.payBooking")(function* ({
        params: { businessId, bookingId },
        payload,
      }) {
        return toGetBookingDto(yield* run(payBooking(businessId, bookingId, payload)));
      }),

      cancelPayment: Effect.fn("bookings.cancelPayment")(function* ({
        params: { businessId, bookingId },
      }) {
        return toGetBookingDto(yield* run(cancelPayment(businessId, bookingId)));
      }),

      getAccounting: Effect.fn("bookings.getAccounting")(function* ({
        params: { businessId },
        query: { year },
      }) {
        const accounting = yield* run(getAccounting(businessId, year));
        return new GetAccountingDto({
          ...accounting,
          unpaid: accounting.unpaid.map(toGetBookingDto),
        });
      }),

      getClosures: Effect.fn("bookings.getClosures")(function* ({ params: { businessId } }) {
        const { pending, closures } = yield* run(getClosures(businessId));
        return new GetClosuresDto({ pending, closures: closures.map(toGetClosureDto) });
      }),

      closeRegister: Effect.fn("bookings.closeRegister")(function* ({ params: { businessId } }) {
        return toGetClosureDto(yield* run(closeRegister(businessId)));
      }),
    });
  }),
);
