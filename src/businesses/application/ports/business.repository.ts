import type { Business, CreateBusiness } from "#src/businesses/domain/business.entity.ts";
import type { BusinessNameTakenError } from "#src/businesses/domain/business.errors.ts";
import { Context, Effect } from "effect";

export class BusinessRepository extends Context.Service<
  BusinessRepository,
  {
    readonly findAll: () => Effect.Effect<Business[]>;
    readonly create: (data: CreateBusiness) => Effect.Effect<Business, BusinessNameTakenError>;
  }
>()("BusinessRepository") {}
