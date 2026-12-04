import { ServiceRemoval } from "#src/catalog/domain/service.entity.ts";
import { Schema } from "effect";

export class DeleteServiceResultDto extends Schema.Class<DeleteServiceResultDto>(
  "DeleteServiceResultDto",
)({
  outcome: ServiceRemoval,
}) {}
