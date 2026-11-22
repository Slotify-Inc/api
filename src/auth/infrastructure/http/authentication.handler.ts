import type { TokenService } from "#src/auth/application/ports/token.service.ts";
import { authenticateToken } from "#src/auth/application/use-cases/authenticate-token.use-case.ts";
import { ForbiddenError } from "#src/auth/domain/auth.errors.ts";
import {
  AdminAuth,
  Auth,
  CurrentUser,
} from "#src/auth/infrastructure/http/authentication.middleware.ts";
import type { UserRepository } from "#src/users/application/ports/user.repository.ts";
import { Effect, Layer } from "effect";

// Un middleware ne peut rien réclamer par requête : on capture les ports une fois, à la construction.
const capturePorts = Effect.context<UserRepository | TokenService>();

export const AuthenticationLive = Layer.effect(
  Auth,
  Effect.gen(function* () {
    const ports = yield* capturePorts;
    return Auth.of({
      bearer: Effect.fn("Auth.bearer")(function* (httpEffect, { credential }) {
        const user = yield* authenticateToken(credential).pipe(Effect.provideContext(ports));
        return yield* Effect.provideService(httpEffect, CurrentUser, user);
      }),
    });
  }),
);

export const AdminAuthenticationLive = Layer.effect(
  AdminAuth,
  Effect.gen(function* () {
    const ports = yield* capturePorts;
    return AdminAuth.of({
      bearer: Effect.fn("AdminAuth.bearer")(function* (httpEffect, { credential }) {
        const user = yield* authenticateToken(credential).pipe(Effect.provideContext(ports));
        if (user.role !== "admin") {
          return yield* new ForbiddenError({ message: "Insufficient role" });
        }
        return yield* Effect.provideService(httpEffect, CurrentUser, user);
      }),
    });
  }),
);
