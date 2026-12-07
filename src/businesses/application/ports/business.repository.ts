import type {
  Business,
  BusinessId,
  CreateBusiness,
  UpdateBusiness,
} from "#src/businesses/domain/business.entity.ts";
import type {
  BusinessAlreadyExistsError,
  BusinessNameTakenError,
  BusinessNotFoundError,
} from "#src/businesses/domain/business.errors.ts";
import { Context, type Effect } from "effect";

export class BusinessRepository extends Context.Service<
  BusinessRepository,
  {
    readonly findAll: () => Effect.Effect<Business[]>;
    readonly findArchived: () => Effect.Effect<Business[]>;
    readonly findById: (id: BusinessId) => Effect.Effect<Business, BusinessNotFoundError>;
    readonly create: (
      data: CreateBusiness,
    ) => Effect.Effect<Business, BusinessAlreadyExistsError | BusinessNameTakenError>;
    readonly update: (
      id: BusinessId,
      data: UpdateBusiness,
    ) => Effect.Effect<Business, BusinessNameTakenError | BusinessNotFoundError>;
    readonly archive: (id: BusinessId) => Effect.Effect<void, BusinessNotFoundError>;
    readonly restore: (
      id: BusinessId,
    ) => Effect.Effect<
      Business,
      BusinessAlreadyExistsError | BusinessNameTakenError | BusinessNotFoundError
    >;
    readonly delete: (id: BusinessId) => Effect.Effect<void, BusinessNotFoundError>;
    readonly reorder: (ids: readonly BusinessId[]) => Effect.Effect<void>;
  }
>()("businesses/BusinessRepository") {}
