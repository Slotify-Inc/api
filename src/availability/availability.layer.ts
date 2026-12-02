import { Layer } from "effect";
import { AvailabilityHandlersLive } from "#src/availability/infrastructure/http/availability.handlers.ts";
import { BookingsPortsLive } from "#src/bookings/bookings.layer.ts";

export const AvailabilityLive = AvailabilityHandlersLive.pipe(Layer.provide(BookingsPortsLive));
