import { Service } from "#src/catalog/domain/service.entity.ts";
import { ServiceCategory } from "#src/catalog/domain/service-category.entity.ts";
import { Schema } from "effect";

export class GetPublicServiceDto extends Schema.Class<GetPublicServiceDto>("GetPublicServiceDto")({
  id: Service.fields.id,
  name: Service.fields.name,
  description: Service.fields.description,
  durationMinutes: Service.fields.durationMinutes,
  priceCents: Service.fields.priceCents,
  bookable: Service.fields.bookable,
}) {}

export class GetPublicCatalogSectionDto extends Schema.Class<GetPublicCatalogSectionDto>(
  "GetPublicCatalogSectionDto",
)({
  id: ServiceCategory.fields.id,
  name: ServiceCategory.fields.name,
  services: Schema.Array(GetPublicServiceDto),
}) {}

export class GetPublicCatalogDto extends Schema.Class<GetPublicCatalogDto>("GetPublicCatalogDto")({
  categories: Schema.Array(GetPublicCatalogSectionDto),
  uncategorized: Schema.Array(GetPublicServiceDto),
}) {}
