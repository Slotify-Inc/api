import { Closure, ClosureTotals } from "#src/bookings/domain/closure.entity.ts";
import { Schema } from "effect";

export class GetClosureDto extends Schema.Class<GetClosureDto>("GetClosureDto")({
  id: Closure.fields.id,
  number: Closure.fields.number,
  closedAt: Closure.fields.closedAt,
  ...ClosureTotals.fields,
}) {}

export class GetClosuresDto extends Schema.Class<GetClosuresDto>("GetClosuresDto")({
  pending: ClosureTotals,
  closures: Schema.Array(GetClosureDto),
}) {}
