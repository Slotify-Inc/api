import { BusinessesPortsLive } from "#src/businesses/businesses.layer.ts";
import { DrizzleCatalogRepositoryLive } from "#src/catalog/infrastructure/database/drizzle-catalog.repository.ts";
import { CatalogHandlersLive } from "#src/catalog/infrastructure/http/catalog.handlers.ts";
import { Layer } from "effect";

export const CatalogPortsLive = Layer.mergeAll(DrizzleCatalogRepositoryLive, BusinessesPortsLive);

export const CatalogLive = CatalogHandlersLive.pipe(Layer.provide(CatalogPortsLive));
