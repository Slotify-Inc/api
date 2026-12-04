import { GetServiceDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service.dto.ts";
import { GetServiceCategoryDto } from "#src/catalog/infrastructure/http/dtos/responses/get-service-category.dto.ts";
import { Schema } from "effect";

export class GetCatalogSectionDto extends Schema.Class<GetCatalogSectionDto>(
  "GetCatalogSectionDto",
)({
  ...GetServiceCategoryDto.fields,
  services: Schema.Array(GetServiceDto),
}) {}

export class GetCatalogDto extends Schema.Class<GetCatalogDto>("GetCatalogDto")({
  categories: Schema.Array(GetCatalogSectionDto),
  uncategorized: Schema.Array(GetServiceDto),
  archived: Schema.Array(GetServiceDto),
}) {}
