import type {
  CreateUser,
  Role,
  User,
  UserCredentials,
  UserId,
} from "#src/users/domain/user.entity.ts";
import type { EmailTakenError, UserNotFoundError } from "#src/users/domain/user.errors.ts";
import { Context, type Effect, type Option, type Redacted } from "effect";

export class UserRepository extends Context.Service<
  UserRepository,
  {
    readonly create: (
      data: CreateUser,
      passwordHash: Redacted.Redacted<string>,
      role: Role,
    ) => Effect.Effect<User, EmailTakenError>;
    readonly findById: (id: UserId) => Effect.Effect<Option.Option<User>>;
    readonly findByIds: (ids: readonly UserId[]) => Effect.Effect<User[]>;
    readonly findIdsMatching: (search: string, limit: number) => Effect.Effect<UserId[]>;
    readonly findByRole: (role: Role) => Effect.Effect<User[]>;
    readonly findCredentials: (email: string) => Effect.Effect<Option.Option<UserCredentials>>;
    readonly update: (
      id: UserId,
      data: Partial<CreateUser>,
    ) => Effect.Effect<User, EmailTakenError | UserNotFoundError>;
    readonly updatePasswordHash: (
      id: UserId,
      passwordHash: Redacted.Redacted<string>,
    ) => Effect.Effect<void, UserNotFoundError>;
    readonly delete: (id: UserId) => Effect.Effect<void, UserNotFoundError>;
  }
>()("users/UserRepository") {}
