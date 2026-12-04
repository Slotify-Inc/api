import { AppConfig } from "#src/_shared/config/app.config.ts";
import { DatabaseLive } from "#src/_shared/database/database.layer.ts";
import { BookingsPortsLive } from "#src/bookings/bookings.layer.ts";
import { createAppointment } from "#src/bookings/application/use-cases/create-appointment.use-case.ts";
import { payBooking } from "#src/bookings/application/use-cases/pay-booking.use-case.ts";
import type { PaymentMethod } from "#src/bookings/domain/booking.entity.ts";
import { createBusiness } from "#src/businesses/application/use-cases/create-business.use-case.ts";
import { updateBusiness } from "#src/businesses/application/use-cases/update-business.use-case.ts";
import type { OpeningHours } from "#src/businesses/domain/business-settings.ts";
import { createServiceCategory } from "#src/catalog/application/use-cases/create-service-category.use-case.ts";
import { createService } from "#src/catalog/application/use-cases/create-service.use-case.ts";
import { createEmployee } from "#src/employees/application/use-cases/create-employee.use-case.ts";
import { NodeRuntime } from "@effect/platform-node";
import { DateTime, Effect, Layer } from "effect";

const DAY = [{ start: "09:00", end: "18:00" }];
const OPENING_HOURS: OpeningHours = [
  [],
  DAY,
  DAY,
  DAY,
  DAY,
  [{ start: "09:00", end: "13:00" }],
  [],
];

const CATALOG = [
  {
    category: "Soins du visage",
    services: [
      { name: "Soin hydratant", durationMinutes: 60, priceCents: 5500 },
      { name: "Soin purifiant", durationMinutes: 45, priceCents: 4500 },
      { name: "Soin anti-âge", durationMinutes: 75, priceCents: 7500 },
    ],
  },
  {
    category: "Épilation",
    services: [
      { name: "Sourcils", durationMinutes: 15, priceCents: 1200 },
      { name: "Lèvre supérieure", durationMinutes: 15, priceCents: 800 },
      { name: "Aisselles", durationMinutes: 15, priceCents: 1200 },
      { name: "Maillot", durationMinutes: 30, priceCents: 2000 },
      { name: "Demi-jambes", durationMinutes: 30, priceCents: 2200 },
      { name: "Jambes complètes", durationMinutes: 45, priceCents: 3200 },
    ],
  },
  {
    category: "Ongles",
    services: [
      { name: "Manucure", durationMinutes: 45, priceCents: 3000 },
      { name: "Vernis semi-permanent", durationMinutes: 60, priceCents: 3800 },
      { name: "Beauté des pieds", durationMinutes: 60, priceCents: 4000 },
    ],
  },
  {
    category: "Regard",
    services: [
      { name: "Teinture des cils", durationMinutes: 30, priceCents: 1800 },
      { name: "Rehaussement de cils", durationMinutes: 60, priceCents: 5500 },
      { name: "Extension de cils", durationMinutes: 120, priceCents: 9500 },
    ],
  },
  {
    category: "Massages",
    services: [{ name: "Massage relaxant", durationMinutes: 60, priceCents: 6500 }],
  },
];

const FIRST_NAMES = [
  "Camille",
  "Léa",
  "Manon",
  "Chloé",
  "Inès",
  "Sarah",
  "Julie",
  "Laura",
  "Emma",
  "Nadia",
  "Sofia",
  "Claire",
  "Amandine",
  "Yasmine",
  "Lucie",
  "Océane",
  "Aurélie",
  "Mélanie",
  "Fatima",
  "Élodie",
];
const LAST_NAMES = [
  "Martin",
  "Bernard",
  "Dubois",
  "Moreau",
  "Laurent",
  "Garcia",
  "Roux",
  "Fournier",
  "Girard",
  "Benali",
  "Mercier",
  "Faure",
  "Rossi",
  "Lambert",
  "Bonnet",
  "Haddad",
];
const METHODS: PaymentMethod[] = ["card", "card", "card", "cash", "cash", "check"];

const pick = <A>(items: readonly A[]) => items[Math.floor(Math.random() * items.length)]!;
const pad = (n: number) => String(n).padStart(2, "0");
const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

const seedBusiness = Effect.fn("seedBusiness")(function* (name: string, description: string) {
  const created = yield* createBusiness({ name, description });
  const business = yield* updateBusiness(created.id, { openingHours: OPENING_HOURS });

  const services = yield* Effect.forEach(CATALOG, ({ category, services }) =>
    Effect.gen(function* () {
      const { id: categoryId } = yield* createServiceCategory(business.id, { name: category });
      return yield* Effect.forEach(services, (service) =>
        createService(business.id, {
          ...service,
          categoryId,
          description: "",
          visible: true,
          bookable: true,
        }),
      );
    }),
  ).pipe(Effect.map((groups) => groups.flat()));
  const serviceIds = services.map((service) => service.id);

  const employees = yield* Effect.forEach(["Raïssa", "Maria"], (employeeName) =>
    createEmployee(business.id, {
      name: employeeName,
      active: true,
      openingHours: null,
      serviceIds,
    }),
  );

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: business.timezone }).format(
    new Date(),
  );
  const [year, month] = today.split("-").map(Number) as [number, number];
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const now = Date.now();
  let appointments = 0;
  let payments = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${year}-${pad(month)}-${pad(day)}`;
    const hours =
      OPENING_HOURS[(new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7] ?? [];
    for (const range of hours) {
      for (const employee of employees) {
        let minutes = toMinutes(range.start);
        while (true) {
          if (Math.random() < 0.2) minutes += pick([15, 30, 60]);
          const service = pick(services);
          if (minutes + service.durationMinutes > toMinutes(range.end)) break;
          const booking = yield* createAppointment(business.id, {
            serviceId: service.id,
            employeeId: employee.id,
            date,
            time: toTime(minutes),
            customerName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
            customerPhone: `06 ${pad(Math.floor(Math.random() * 100))} ${pad(Math.floor(Math.random() * 100))} ${pad(Math.floor(Math.random() * 100))} ${pad(Math.floor(Math.random() * 100))}`,
          });
          appointments++;
          minutes += service.durationMinutes;
          if (DateTime.toEpochMillis(booking.endsAt) < now && Math.random() < 0.9) {
            yield* payBooking(business.id, booking.id, {
              amountCents: service.priceCents,
              method: pick(METHODS),
            });
            payments++;
          }
        }
      }
    }
  }

  yield* Effect.logInfo(
    `${business.name} : ${services.length} prestations, ${employees.length} collaboratrices, ${appointments} rendez-vous, ${payments} encaissés`,
  );
});

export const runSeed = (name: string, description: string) =>
  seedBusiness(name, description).pipe(
    Effect.provide(
      BookingsPortsLive.pipe(Layer.provideMerge(DatabaseLive), Layer.provide(AppConfig.layer)),
    ),
    NodeRuntime.runMain,
  );
