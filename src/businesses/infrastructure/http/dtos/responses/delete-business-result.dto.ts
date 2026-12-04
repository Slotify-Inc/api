import { BusinessRemoval } from "#src/businesses/domain/business.entity.ts";
import { Schema } from "effect";

export class DeleteBusinessResultDto extends Schema.Class<DeleteBusinessResultDto>(
  "DeleteBusinessResultDto",
)({
  outcome: BusinessRemoval,
}) {}
