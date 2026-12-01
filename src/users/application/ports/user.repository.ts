import type { CreateUser, User, UserCredentials, UserId } from "#src/users/domain/user.entity.ts";
import type { EmailTakenError } from "#src/users/domain/user.errors.ts";
import { Context, type Effect, type Option, type Redacted } from "effect";

export class UserRepository extends Context.Service<
  UserRepository,
  {
    readonly create: (
      data: CreateUser,
      passwordHash: Redacted.Redacted<string>,
    ) => Effect.Effect<User, EmailTakenError>;
    readonly findById: (id: UserId) => Effect.Effect<Option.Option<User>>;
    readonly findCredentials: (email: string) => Effect.Effect<Option.Option<UserCredentials>>;
  }
>()("users/UserRepository") {}
