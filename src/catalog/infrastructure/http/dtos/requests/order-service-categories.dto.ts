import { ServiceCategoryId } from "#src/catalog/domain/service-category.entity.ts";
import { Schema } from "effect";

export class OrderServiceCategoriesDto extends Schema.Class<OrderServiceCategoriesDto>(
  "OrderServiceCategoriesDto",
)({
  ids: Schema.Array(ServiceCategoryId),
}) {}
