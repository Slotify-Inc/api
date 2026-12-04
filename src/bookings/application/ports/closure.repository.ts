import type { Closure, ClosureTotals } from "#src/bookings/domain/closure.entity.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Context, type DateTime, type Effect, type Option } from "effect";

export class ClosureRepository extends Context.Service<
  ClosureRepository,
  {
    readonly findAll: (businessId: BusinessId) => Effect.Effect<Closure[]>;
    readonly lastClosedAt: (businessId: BusinessId) => Effect.Effect<Option.Option<DateTime.Utc>>;
    readonly pending: (businessId: BusinessId, until: DateTime.Utc) => Effect.Effect<ClosureTotals>;
    readonly close: (businessId: BusinessId, closedAt: DateTime.Utc) => Effect.Effect<Closure>;
  }
>()("bookings/ClosureRepository") {}
