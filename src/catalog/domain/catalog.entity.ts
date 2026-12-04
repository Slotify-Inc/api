import type { Service } from "#src/catalog/domain/service.entity.ts";
import type { ServiceCategory } from "#src/catalog/domain/service-category.entity.ts";

export type CatalogSection = { readonly category: ServiceCategory; readonly services: Service[] };

export type Catalog = {
  readonly sections: CatalogSection[];
  readonly uncategorized: Service[];
  readonly archived: Service[];
};

export const isPermutationOf = (expected: readonly string[], actual: readonly string[]) =>
  expected.length === actual.length &&
  new Set(actual).size === actual.length &&
  actual.every((id) => expected.includes(id));
