import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export const ClosureId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("ClosureId"));
export type ClosureId = typeof ClosureId.Type;

export class ClosureTotals extends Schema.Class<ClosureTotals>("ClosureTotals")({
  openedAt: Schema.NullOr(Schema.DateTimeUtc),
  revenueCents: Schema.Int,
  cashCents: Schema.Int,
  cardCents: Schema.Int,
  checkCents: Schema.Int,
  paidCount: Schema.Int,
}) {}

export class Closure extends Schema.Class<Closure>("Closure")({
  id: ClosureId,
  businessId: BusinessId,
  number: Schema.Int,
  closedAt: Schema.DateTimeUtc,
  ...ClosureTotals.fields,
}) {}

export class Closures extends Schema.Class<Closures>("Closures")({
  pending: ClosureTotals,
  closures: Schema.Array(Closure),
}) {}
