import type { CreateUser, Email, User, UserId } from "#src/users/domain/user.entity.ts";
import type { EmailTakenError } from "#src/users/domain/user.errors.ts";
import { Context, Effect, Option, Redacted } from "effect";

export class UserRepository extends Context.Service<
  UserRepository,
  {
    readonly create: (
      data: CreateUser,
      passwordHash: Redacted.Redacted,
    ) => Effect.Effect<User, EmailTakenError>;
    readonly findByEmail: (email: Email) => Effect.Effect<Option.Option<User>>;
    readonly findById: (id: UserId) => Effect.Effect<Option.Option<User>>;
  }
>()("UserRepository") {}
