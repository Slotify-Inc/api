import { ServiceCategory } from "#src/catalog/domain/service-category.entity.ts";
import { Schema } from "effect";

export class GetServiceCategoryDto extends Schema.Class<GetServiceCategoryDto>(
  "GetServiceCategoryDto",
)({
  id: ServiceCategory.fields.id,
  name: ServiceCategory.fields.name,
}) {}
