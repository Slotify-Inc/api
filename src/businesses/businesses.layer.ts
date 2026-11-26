import { DrizzleBusinessRepositoryLive } from "#src/businesses/infrastructure/database/drizzle-business.repository.ts";
import { BusinessesHandlersLive } from "#src/businesses/infrastructure/http/businesses.handlers.ts";
import { Layer } from "effect";

export const BusinessesPortsLive = Layer.mergeAll(DrizzleBusinessRepositoryLive);

export const BusinessesLive = BusinessesHandlersLive.pipe(Layer.provide(BusinessesPortsLive));
