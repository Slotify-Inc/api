import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { createAppointment } from "#src/bookings/application/use-cases/create-appointment.use-case.ts";
import { bookOnline } from "#src/bookings/application/use-cases/book-online.use-case.ts";
import { createBlock } from "#src/bookings/application/use-cases/create-block.use-case.ts";
import { deleteBooking } from "#src/bookings/application/use-cases/delete-booking.use-case.ts";
import { updateAppointment } from "#src/bookings/application/use-cases/update-appointment.use-case.ts";
import { updateBlock } from "#src/bookings/application/use-cases/update-block.use-case.ts";
import { getBookings } from "#src/bookings/application/use-cases/get-bookings.use-case.ts";
import { getCustomers } from "#src/bookings/application/use-cases/get-customers.use-case.ts";
import { updateCustomer } from "#src/bookings/application/use-cases/update-customer.use-case.ts";
import { cancelPayment } from "#src/bookings/application/use-cases/cancel-payment.use-case.ts";
import { getAccounting } from "#src/bookings/application/use-cases/get-accounting.use-case.ts";
import { payBooking } from "#src/bookings/application/use-cases/pay-booking.use-case.ts";
import { ClosureRepository } from "#src/bookings/application/ports/closure.repository.ts";
import { closeRegister } from "#src/bookings/application/use-cases/close-register.use-case.ts";
import { Closure, ClosureId, ClosureTotals } from "#src/bookings/domain/closure.entity.ts";
import { summarizeAccounting } from "#src/bookings/domain/accounting.ts";
import { Booking, BookingId, Payment } from "#src/bookings/domain/booking.entity.ts";
import {
  BookingConflictError,
  BookingNotFoundError,
  CustomerNotFoundError,
} from "#src/bookings/domain/booking.errors.ts";
import {
  Customer,
  CustomerKey,
  type CustomerSearch,
  type CustomerUpdate,
} from "#src/bookings/domain/customer.entity.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import { DEFAULT_BUSINESS_SETTINGS } from "#src/businesses/domain/business-settings.ts";
import { Business, BusinessId } from "#src/businesses/domain/business.entity.ts";
import { CatalogRepository } from "#src/catalog/application/ports/catalog.repository.ts";
import { Service, ServiceId } from "#src/catalog/domain/service.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { Employee, EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Email, PhoneNumber, User, UserId } from "#src/users/domain/user.entity.ts";
import { describe, expect, it } from "@effect/vitest";
import { DateTime, Effect, Layer, Option } from "effect";
import { TestClock } from "effect/testing";

const BUSINESS_ID = BusinessId.make(crypto.randomUUID());
const SERVICE_ID = ServiceId.make(crypto.randomUUID());
const HIDDEN_SERVICE_ID = ServiceId.make(crypto.randomUUID());
const LONG_AGO = DateTime.makeUnsafe("2000-01-01T00:00:00Z");
const MONDAY = "2099-12-14";

const employee = (name: string, position: number) =>
  new Employee({
    id: EmployeeId.make(crypto.randomUUID()),
    businessId: BUSINESS_ID,
    name,
    color: "#6e4bff",
    active: true,
    openingHours: null,
    serviceIds: [SERVICE_ID],
    position,
    archived: false,
    createdAt: LONG_AGO,
    updatedAt: LONG_AGO,
  });

const lea = employee("Léa", 0);
const sam = employee("Sam", 1);
const newcomer = new Employee({ ...employee("Noé", 2), serviceIds: [] });

const customer = new User({
  id: UserId.make(crypto.randomUUID()),
  email: Email.make("ines@example.com"),
  firstName: "Inès",
  lastName: "Martin",
  phoneNumber: PhoneNumber.make("0612345678"),
  role: "user",
  createdAt: LONG_AGO,
});

const InMemoryBookingRepository = Layer.effect(
  BookingRepository,
  Effect.sync(() => {
    const store = new Map<BookingId, Booking>();
    return BookingRepository.of({
      hasAppointments: () => Effect.die("unused"),
      findBetween: (businessId, from, to) =>
        Effect.succeed(
          [...store.values()].filter(
            (booking) =>
              booking.businessId === businessId &&
              DateTime.isLessThan(booking.startsAt, to) &&
              DateTime.isLessThan(from, booking.endsAt),
          ),
        ),
      findById: (businessId, id) =>
        Effect.succeed(
          Option.fromNullishOr(store.get(id)).pipe(
            Option.filter((booking) => booking.businessId === businessId),
          ),
        ),
      create: (businessId, data) => {
        const overlaps = [...store.values()].some(
          (booking) =>
            booking.employeeId === data.employeeId &&
            DateTime.isLessThan(booking.startsAt, data.endsAt) &&
            DateTime.isLessThan(data.startsAt, booking.endsAt),
        );
        if (overlaps)
          return Effect.fail(new BookingConflictError({ message: "Overlapping booking" }));
        const booking = new Booking({
          ...data,
          id: BookingId.make(crypto.randomUUID()),
          businessId,
          payment: null,
          createdAt: LONG_AGO,
          updatedAt: LONG_AGO,
        });
        store.set(booking.id, booking);
        return Effect.succeed(booking);
      },
      update: (businessId, id, kind, data) => {
        const current = store.get(id);
        if (current?.businessId !== businessId || current.kind !== kind)
          return Effect.fail(new BookingNotFoundError({ message: "Booking not found" }));
        const overlaps = [...store.values()].some(
          (booking) =>
            booking.id !== id &&
            booking.employeeId === data.employeeId &&
            DateTime.isLessThan(booking.startsAt, data.endsAt) &&
            DateTime.isLessThan(data.startsAt, booking.endsAt),
        );
        if (overlaps)
          return Effect.fail(new BookingConflictError({ message: "Overlapping booking" }));
        const booking = new Booking({ ...current, ...data });
        store.set(id, booking);
        return Effect.succeed(booking);
      },
      setPayment: (businessId, id, payment) => {
        const current = store.get(id);
        if (current?.businessId !== businessId || current.kind !== "appointment")
          return Effect.fail(new BookingNotFoundError({ message: "Appointment not found" }));
        const booking = new Booking({ ...current, payment });
        store.set(id, booking);
        return Effect.succeed(booking);
      },
      delete: (businessId, id) =>
        store.get(id)?.businessId === businessId
          ? Effect.sync(() => void store.delete(id))
          : Effect.fail(new BookingNotFoundError({ message: "Booking not found" })),
      findCustomers: () => Effect.die("unused"),
      updateCustomer: () => Effect.die("unused"),
    });
  }),
);

const InMemoryClosureRepository = Layer.effect(
  ClosureRepository,
  Effect.sync(() => {
    const closures: Closure[] = [];
    const empty = { revenueCents: 0, cashCents: 0, cardCents: 0, checkCents: 0, paidCount: 0 };
    return ClosureRepository.of({
      findAll: () => Effect.succeed([...closures].reverse()),
      lastClosedAt: () => Effect.succeed(Option.fromNullishOr(closures.at(-1)?.closedAt)),
      pending: () =>
        Effect.succeed(
          new ClosureTotals({ ...empty, openedAt: closures.at(-1)?.closedAt ?? null }),
        ),
      close: (businessId, closedAt) =>
        Effect.sync(() => {
          const closure = new Closure({
            ...empty,
            id: ClosureId.make(crypto.randomUUID()),
            businessId,
            number: closures.length + 1,
            openedAt: closures.at(-1)?.closedAt ?? null,
            closedAt,
          });
          closures.push(closure);
          return closure;
        }),
    });
  }),
);

const TestLayer = Layer.mergeAll(
  InMemoryBookingRepository,
  InMemoryClosureRepository,
  Layer.succeed(
    BusinessRepository,
    BusinessRepository.of({
      findAll: () => Effect.die("unused"),
      findById: (id) =>
        Effect.succeed(
          new Business({
            ...DEFAULT_BUSINESS_SETTINGS,
            id,
            name: "Salon",
            description: "Salon",
            createdAt: LONG_AGO,
            updatedAt: LONG_AGO,
          }),
        ),
      create: () => Effect.die("unused"),
      update: () => Effect.die("unused"),
      findArchived: () => Effect.die("unused"),
      archive: () => Effect.die("unused"),
      restore: () => Effect.die("unused"),
      delete: () => Effect.die("unused"),
      reorder: () => Effect.die("unused"),
    }),
  ),
  Layer.succeed(
    CatalogRepository,
    CatalogRepository.of({
      findCategories: () => Effect.die("unused"),
      findServices: (businessId) =>
        Effect.succeed([
          new Service({
            id: SERVICE_ID,
            businessId,
            categoryId: null,
            name: "Coupe",
            description: "",
            durationMinutes: 45,
            priceCents: 2500,
            visible: true,
            bookable: true,
            position: 0,
            archived: false,
            createdAt: LONG_AGO,
            updatedAt: LONG_AGO,
          }),
          new Service({
            id: HIDDEN_SERVICE_ID,
            businessId,
            categoryId: null,
            name: "Retouche",
            description: "",
            durationMinutes: 15,
            priceCents: 0,
            visible: false,
            bookable: true,
            position: 1,
            archived: false,
            createdAt: LONG_AGO,
            updatedAt: LONG_AGO,
          }),
        ]),
      createCategory: () => Effect.die("unused"),
      updateCategory: () => Effect.die("unused"),
      deleteCategory: () => Effect.die("unused"),
      reorderCategories: () => Effect.die("unused"),
      createService: () => Effect.die("unused"),
      updateService: () => Effect.die("unused"),
      archiveService: () => Effect.die("unused"),
      restoreService: () => Effect.die("unused"),
      deleteService: () => Effect.die("unused"),
      reorderServices: () => Effect.die("unused"),
    }),
  ),
  Layer.succeed(
    EmployeeRepository,
    EmployeeRepository.of({
      findAll: () => Effect.succeed([lea, sam, newcomer]),
      create: () => Effect.die("unused"),
      update: () => Effect.die("unused"),
      archive: () => Effect.die("unused"),
      restore: () => Effect.die("unused"),
      delete: () => Effect.die("unused"),
      reorder: () => Effect.die("unused"),
    }),
  ),
);

const TestLayerWithUsers = Layer.mergeAll(
  TestLayer,
  Layer.succeed(
    UserRepository,
    UserRepository.of({
      findById: (id) => Effect.succeed(id === customer.id ? Option.some(customer) : Option.none()),
      findByIds: (ids) => Effect.succeed(ids.includes(customer.id) ? [customer] : []),
      findIdsMatching: (search) =>
        Effect.succeed(
          customer.firstName.toLowerCase().includes(search.toLowerCase()) ? [customer.id] : [],
        ),
      create: () => Effect.die("unused"),
      findByRole: () => Effect.die("unused"),
      findCredentials: () => Effect.die("unused"),
      update: () => Effect.die("unused"),
      delete: () => Effect.die("unused"),
      updatePasswordHash: () => Effect.die("unused"),
    }),
  ),
);

const appointment = { serviceId: SERVICE_ID, date: MONDAY, time: "10:00", customerName: "Inès" };

describe("createAppointment", () => {
  it.effect("ends after the service duration, in the business time zone", () =>
    Effect.gen(function* () {
      const booking = yield* createAppointment(BUSINESS_ID, { ...appointment, employeeId: sam.id });
      expect(booking.employeeId).toBe(sam.id);
      expect(DateTime.formatIso(booking.startsAt)).toBe("2099-12-14T09:00:00.000Z");
      expect(DateTime.formatIso(booking.endsAt)).toBe("2099-12-14T09:45:00.000Z");
      expect([booking.kind, booking.customerPhone, booking.note]).toEqual([
        "appointment",
        null,
        "",
      ]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("assigns the first free employee when none is chosen", () =>
    Effect.gen(function* () {
      const first = yield* createAppointment(BUSINESS_ID, appointment);
      const second = yield* createAppointment(BUSINESS_ID, appointment);
      const third = yield* Effect.flip(createAppointment(BUSINESS_ID, appointment));
      expect([first.employeeId, second.employeeId]).toEqual([lea.id, sam.id]);
      expect(third._tag).toBe("BookingConflictError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("rejects an overlap for the same employee", () =>
    Effect.gen(function* () {
      yield* createAppointment(BUSINESS_ID, { ...appointment, employeeId: lea.id });
      const error = yield* Effect.flip(
        createAppointment(BUSINESS_ID, { ...appointment, time: "10:30", employeeId: lea.id }),
      );
      expect(error._tag).toBe("BookingConflictError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("fails on an unknown service or employee, or a local time that does not exist", () =>
    Effect.gen(function* () {
      const service = yield* Effect.flip(
        createAppointment(BUSINESS_ID, {
          ...appointment,
          serviceId: ServiceId.make(crypto.randomUUID()),
        }),
      );
      const member = yield* Effect.flip(
        createAppointment(BUSINESS_ID, {
          ...appointment,
          employeeId: EmployeeId.make(crypto.randomUUID()),
        }),
      );
      const time = yield* Effect.flip(
        createAppointment(BUSINESS_ID, {
          ...appointment,
          date: "2099-03-29",
          time: "02:30",
          employeeId: lea.id,
        }),
      );
      expect([service._tag, member._tag, time._tag]).toEqual([
        "ServiceNotFoundError",
        "EmployeeNotFoundError",
        "InvalidBookingTimeError",
      ]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("links a customer account, and rejects an unknown one", () =>
    Effect.gen(function* () {
      const booking = yield* createAppointment(BUSINESS_ID, {
        ...appointment,
        customerId: customer.id,
      });
      expect(booking.customerId).toBe(customer.id);
      const error = yield* Effect.flip(
        createAppointment(BUSINESS_ID, {
          ...appointment,
          time: "11:00",
          customerId: UserId.make(crypto.randomUUID()),
        }),
      );
      expect(error._tag).toBe("UserNotFoundError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("refuses an employee who does not offer the service", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        createAppointment(BUSINESS_ID, { ...appointment, employeeId: newcomer.id }),
      );
      expect(error._tag).toBe("ServiceNotOfferedError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

describe("bookOnline", () => {
  const online = { ...appointment, customerPhone: "0612345678" };

  it.effect("books a free slot, linked to the account when signed in", () =>
    Effect.gen(function* () {
      const guest = yield* bookOnline(Option.none(), BUSINESS_ID, online);
      const member = yield* bookOnline(Option.some(customer), BUSINESS_ID, online);
      expect([guest.employeeId, guest.customerId]).toEqual([lea.id, null]);
      expect([member.employeeId, member.customerId]).toEqual([sam.id, customer.id]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("books the chosen employee only while they are free", () =>
    Effect.gen(function* () {
      const booking = yield* bookOnline(Option.none(), BUSINESS_ID, {
        ...online,
        employeeId: sam.id,
      });
      expect(booking.employeeId).toBe(sam.id);
      const error = yield* Effect.flip(
        bookOnline(Option.none(), BUSINESS_ID, { ...online, employeeId: sam.id }),
      );
      expect(error._tag).toBe("BookingConflictError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("refuses a time outside the free slots and a service hidden from customers", () =>
    Effect.gen(function* () {
      const closed = yield* Effect.flip(
        bookOnline(Option.none(), BUSINESS_ID, { ...online, time: "03:00" }),
      );
      const hidden = yield* Effect.flip(
        bookOnline(Option.none(), BUSINESS_ID, { ...online, serviceId: HIDDEN_SERVICE_ID }),
      );
      expect([closed._tag, hidden._tag]).toEqual(["BookingConflictError", "ServiceNotFoundError"]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

describe("createBlock", () => {
  it.effect("blocks the whole local day without start and end", () =>
    Effect.gen(function* () {
      const block = yield* createBlock(BUSINESS_ID, { employeeId: lea.id, date: MONDAY });
      expect(block.kind).toBe("block");
      expect(DateTime.formatIso(block.startsAt)).toBe("2099-12-13T23:00:00.000Z");
      expect(DateTime.formatIso(block.endsAt)).toBe("2099-12-14T23:00:00.000Z");
      const error = yield* Effect.flip(
        createAppointment(BUSINESS_ID, { ...appointment, employeeId: lea.id }),
      );
      expect(error._tag).toBe("BookingConflictError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("rejects a half-open or inverted range, and an unknown employee", () =>
    Effect.gen(function* () {
      const half = yield* Effect.flip(
        createBlock(BUSINESS_ID, { employeeId: lea.id, date: MONDAY, start: "12:00" }),
      );
      const inverted = yield* Effect.flip(
        createBlock(BUSINESS_ID, {
          employeeId: lea.id,
          date: MONDAY,
          start: "13:00",
          end: "12:00",
        }),
      );
      const member = yield* Effect.flip(
        createBlock(BUSINESS_ID, {
          employeeId: EmployeeId.make(crypto.randomUUID()),
          date: MONDAY,
        }),
      );
      expect([half._tag, inverted._tag, member._tag]).toEqual([
        "InvalidBookingTimeError",
        "InvalidBookingTimeError",
        "EmployeeNotFoundError",
      ]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

describe("getBookings and deleteBooking", () => {
  it.effect("lists the bookings of the requested days, then deletes one", () =>
    Effect.gen(function* () {
      const booking = yield* createBlock(BUSINESS_ID, {
        employeeId: lea.id,
        date: MONDAY,
        start: "12:00",
        end: "13:00",
      });
      expect(yield* getBookings(BUSINESS_ID, { from: MONDAY, to: MONDAY })).toHaveLength(1);
      expect(yield* getBookings(BUSINESS_ID, { from: "2099-12-15", to: "2099-12-15" })).toEqual([]);
      yield* deleteBooking(BUSINESS_ID, booking.id);
      const error = yield* Effect.flip(deleteBooking(BUSINESS_ID, booking.id));
      expect(error._tag).toBe("BookingNotFoundError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("rejects an inverted or too long range", () =>
    Effect.gen(function* () {
      const inverted = yield* Effect.flip(
        getBookings(BUSINESS_ID, { from: MONDAY, to: "2099-12-13" }),
      );
      const tooLong = yield* Effect.flip(
        getBookings(BUSINESS_ID, { from: MONDAY, to: "2100-03-01" }),
      );
      expect([inverted._tag, tooLong._tag]).toEqual([
        "InvalidBookingTimeError",
        "InvalidBookingTimeError",
      ]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

describe("updateAppointment and updateBlock", () => {
  it.effect("moves an appointment without conflicting with itself", () =>
    Effect.gen(function* () {
      const booking = yield* createAppointment(BUSINESS_ID, { ...appointment, employeeId: sam.id });
      const moved = yield* updateAppointment(BUSINESS_ID, booking.id, {
        ...appointment,
        employeeId: sam.id,
        time: "10:15",
        customerName: "Inès M.",
      });
      expect(DateTime.formatIso(moved.startsAt)).toBe("2099-12-14T09:15:00.000Z");
      expect(moved.customerName).toBe("Inès M.");
      const wrongKind = yield* Effect.flip(
        updateBlock(BUSINESS_ID, booking.id, { employeeId: sam.id, date: MONDAY }),
      );
      expect(wrongKind._tag).toBe("BookingNotFoundError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("blocks a range of whole days, and rejects an inverted one", () =>
    Effect.gen(function* () {
      const block = yield* createBlock(BUSINESS_ID, { employeeId: lea.id, date: MONDAY });
      const leave = yield* updateBlock(BUSINESS_ID, block.id, {
        employeeId: lea.id,
        date: MONDAY,
        endDate: "2099-12-18",
      });
      expect(DateTime.formatIso(leave.endsAt)).toBe("2099-12-18T23:00:00.000Z");
      const inverted = yield* Effect.flip(
        createBlock(BUSINESS_ID, { employeeId: sam.id, date: MONDAY, endDate: "2099-12-13" }),
      );
      expect(inverted._tag).toBe("InvalidBookingTimeError");
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

const CustomerTestLayer = (calls: { search?: CustomerSearch; update?: CustomerUpdate }) =>
  Layer.mergeAll(
    TestLayerWithUsers,
    Layer.succeed(
      BookingRepository,
      BookingRepository.of({
        findBetween: () => Effect.die("unused"),
        hasAppointments: () => Effect.die("unused"),
        findById: () => Effect.die("unused"),
        create: () => Effect.die("unused"),
        update: () => Effect.die("unused"),
        setPayment: () => Effect.die("unused"),
        delete: () => Effect.die("unused"),
        findCustomers: (_, query) =>
          Effect.sync(() => {
            calls.search = query;
            const entry = (key: string, userId: UserId | null, phone: string | null) =>
              new Customer({
                key: CustomerKey.make(key),
                userId,
                name: "Inès",
                phone,
                email: null,
                appointmentCount: 1,
                lastAppointmentAt: null,
                nextAppointmentAt: null,
              });
            return {
              total: 2,
              items: [entry(`u:${customer.id}`, customer.id, null), entry("n:inès", null, null)],
            };
          }),
        updateCustomer: (_, key, data) =>
          key === CustomerKey.make("n:inès")
            ? Effect.sync(() => void (calls.update = data))
            : Effect.fail(new CustomerNotFoundError({ message: "Customer not found" })),
      }),
    ),
  );

describe("customers", () => {
  it.effect("searches the matching accounts too, and fills in their email and phone", () => {
    const calls: { search?: CustomerSearch } = {};
    return Effect.gen(function* () {
      const page = yield* getCustomers(BUSINESS_ID, {
        search: "  inès ",
        accountsOnly: false,
        page: 1,
      });
      expect(calls.search).toEqual({
        search: "inès",
        accountsOnly: false,
        page: 1,
        matchingUserIds: [customer.id],
      });
      expect(page.items.map((item) => [item.email, item.phone])).toEqual([
        [customer.email, customer.phoneNumber],
        [null, null],
      ]);
    }).pipe(Effect.provide(CustomerTestLayer(calls)));
  });

  it.effect("stores an empty phone as none, and fails on an unknown customer", () => {
    const calls: { update?: CustomerUpdate } = {};
    return Effect.gen(function* () {
      yield* updateCustomer(BUSINESS_ID, CustomerKey.make("n:inès"), {
        customerName: "Inès Martin",
        customerPhone: "  ",
      });
      expect(calls.update).toEqual({ customerName: "Inès Martin", customerPhone: null });
      const missing = yield* Effect.flip(
        updateCustomer(BUSINESS_ID, CustomerKey.make("n:nobody"), {
          customerName: "X",
          customerPhone: null,
        }),
      );
      expect(missing._tag).toBe("CustomerNotFoundError");
    }).pipe(Effect.provide(CustomerTestLayer(calls)));
  });
});

describe("payBooking and cancelPayment", () => {
  it.effect("records the amount and method, then refuses to delete until cancelled", () =>
    Effect.gen(function* () {
      const booking = yield* createAppointment(BUSINESS_ID, { ...appointment, employeeId: lea.id });
      const paid = yield* payBooking(BUSINESS_ID, booking.id, {
        amountCents: 2000,
        method: "cash",
      });
      expect([paid.payment?.amountCents, paid.payment?.method]).toEqual([2000, "cash"]);
      const blocked = yield* Effect.flip(deleteBooking(BUSINESS_ID, booking.id));
      expect(blocked._tag).toBe("BookingPaidError");
      const unpaid = yield* cancelPayment(BUSINESS_ID, booking.id);
      expect(unpaid.payment).toBeNull();
      yield* deleteBooking(BUSINESS_ID, booking.id);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );

  it.effect("only pays appointments of this business", () =>
    Effect.gen(function* () {
      const block = yield* createBlock(BUSINESS_ID, { employeeId: lea.id, date: MONDAY });
      const onBlock = yield* Effect.flip(
        payBooking(BUSINESS_ID, block.id, { amountCents: 0, method: "card" }),
      );
      const unknown = yield* Effect.flip(
        payBooking(BUSINESS_ID, BookingId.make(crypto.randomUUID()), {
          amountCents: 0,
          method: "card",
        }),
      );
      expect([onBlock._tag, unknown._tag]).toEqual([
        "BookingNotFoundError",
        "BookingNotFoundError",
      ]);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

describe("closeRegister", () => {
  it.effect("numbers closures and freezes the payments they include", () =>
    Effect.gen(function* () {
      const closed = yield* createAppointment(BUSINESS_ID, { ...appointment, employeeId: lea.id });
      yield* payBooking(BUSINESS_ID, closed.id, { amountCents: 2000, method: "cash" });
      const first = yield* closeRegister(BUSINESS_ID);
      const second = yield* closeRegister(BUSINESS_ID);
      expect([first.number, second.number]).toEqual([1, 2]);
      expect(second.openedAt).toEqual(first.closedAt);

      const cancel = yield* Effect.flip(cancelPayment(BUSINESS_ID, closed.id));
      const correct = yield* Effect.flip(
        payBooking(BUSINESS_ID, closed.id, { amountCents: 0, method: "card" }),
      );
      const remove = yield* Effect.flip(deleteBooking(BUSINESS_ID, closed.id));
      expect([cancel._tag, correct._tag, remove._tag]).toEqual([
        "PaymentClosedError",
        "PaymentClosedError",
        "BookingPaidError",
      ]);

      const open = yield* createAppointment(BUSINESS_ID, {
        ...appointment,
        employeeId: lea.id,
        time: "11:00",
      });
      yield* TestClock.adjust("1 second");
      yield* payBooking(BUSINESS_ID, open.id, { amountCents: 1500, method: "card" });
      expect((yield* cancelPayment(BUSINESS_ID, open.id)).payment).toBeNull();
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});

describe("accounting", () => {
  const at = (iso: string, payment: Payment | null, employeeId = lea.id) =>
    new Booking({
      id: BookingId.make(crypto.randomUUID()),
      businessId: BUSINESS_ID,
      employeeId,
      kind: "appointment",
      serviceId: SERVICE_ID,
      customerId: null,
      customerName: "Inès",
      customerPhone: null,
      note: "",
      startsAt: DateTime.makeUnsafe(iso),
      endsAt: DateTime.add(DateTime.makeUnsafe(iso), { minutes: 30 }),
      payment,
      createdAt: LONG_AGO,
      updatedAt: LONG_AGO,
    });
  const paid = (amountCents: number, method: Payment["method"]) =>
    new Payment({ amountCents, method, paidAt: LONG_AGO });

  it("sums per local month and method, compares with last year, lists the past unpaid", () => {
    const accounting = summarizeAccounting({
      year: 2026,
      timezone: "Europe/Paris",
      now: DateTime.makeUnsafe("2026-06-15T12:00:00Z"),
      appointments: [
        at("2025-12-31T23:30:00Z", paid(1000, "cash")),
        at("2026-01-10T09:00:00Z", paid(2500, "card"), sam.id),
        at("2026-01-11T09:00:00Z", paid(500, "check")),
        at("2025-01-20T09:00:00Z", paid(4000, "card")),
        at("2026-03-01T09:00:00Z", null),
        at("2026-07-01T09:00:00Z", null),
        at("2027-01-01T09:00:00Z", paid(9900, "cash")),
      ],
    });
    const january = accounting.months[0]!;
    expect([
      january.revenueCents,
      january.cashCents,
      january.cardCents,
      january.checkCents,
    ]).toEqual([4000, 1000, 2500, 500]);
    expect([january.paidCount, january.appointmentCount, january.previousRevenueCents]).toEqual([
      3, 3, 4000,
    ]);
    expect(accounting.months.reduce((sum, month) => sum + month.revenueCents, 0)).toBe(4000);
    expect(accounting.byEmployee.map((share) => [share.employeeId, share.revenueCents])).toEqual([
      [sam.id, 2500],
      [lea.id, 1500],
    ]);
    expect(accounting.byService).toHaveLength(1);
    expect([accounting.unpaidCount, accounting.months[6]!.appointmentCount]).toEqual([1, 1]);
  });

  it.effect("reads the appointments of the year and the previous one", () =>
    Effect.gen(function* () {
      const booking = yield* createAppointment(BUSINESS_ID, { ...appointment, employeeId: lea.id });
      yield* payBooking(BUSINESS_ID, booking.id, { amountCents: 2500, method: "card" });
      const accounting = yield* getAccounting(BUSINESS_ID, 2099);
      const nextYear = yield* getAccounting(BUSINESS_ID, 2100);
      expect(accounting.months[11]!.revenueCents).toBe(2500);
      expect(nextYear.months[11]!.previousRevenueCents).toBe(2500);
    }).pipe(Effect.provide(TestLayerWithUsers)),
  );
});
