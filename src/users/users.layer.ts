import { DrizzleUserRepositoryLive } from "#src/users/infrastructure/database/drizzle-user.repository.ts";
import { UsersHandlersLive } from "#src/users/infrastructure/http/users.handlers.ts";
import { Layer } from "effect";

export const UsersPortsLive = Layer.mergeAll(DrizzleUserRepositoryLive);

export const UsersLive = UsersHandlersLive.pipe(Layer.provide(UsersPortsLive));
