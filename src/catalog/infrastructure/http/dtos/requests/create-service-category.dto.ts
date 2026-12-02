import { ServiceCategory } from "#src/catalog/domain/service-category.entity.ts";
import { Schema } from "effect";

export class CreateServiceCategoryDto extends Schema.Class<CreateServiceCategoryDto>(
  "CreateServiceCategoryDto",
)({
  name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(100)).pipe(
    Schema.decodeTo(ServiceCategory.fields.name),
  ),
}) {}
