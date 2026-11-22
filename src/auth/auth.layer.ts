import { AuthHandlersLive } from "#src/auth/infrastructure/http/auth.handlers.ts";
import { AuthenticationLive } from "#src/auth/infrastructure/http/authentication.handler.ts";
import { JoseTokenServiceLive } from "#src/auth/infrastructure/security/jose-token.service.ts";
import { Argon2PasswordHasherLive } from "#src/auth/infrastructure/security/argon2-password.hasher.ts";
import { Layer } from "effect";
import { UsersPortsLive } from "#src/users/users.layer.ts";

const AuthPortsLive = Layer.mergeAll(
  UsersPortsLive,
  Argon2PasswordHasherLive,
  JoseTokenServiceLive,
);

export const AuthLive = AuthHandlersLive.pipe(Layer.provide(AuthPortsLive));

export const AuthMiddlewareLive = AuthenticationLive.pipe(Layer.provide(AuthPortsLive));
