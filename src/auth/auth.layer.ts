import { AuthHandlersLive } from "#src/auth/infrastructure/http/auth.handlers.ts";
import {
  AdminAuthenticationLive,
  AuthenticationLive,
  OptionalAuthenticationLive,
} from "#src/auth/infrastructure/http/authentication.handler.ts";
import { DrizzleRefreshTokenRepositoryLive } from "#src/auth/infrastructure/database/drizzle-refresh-token.repository.ts";
import { JoseTokenServiceLive } from "#src/auth/infrastructure/security/jose-token.service.ts";
import { Argon2PasswordHasherLive } from "#src/auth/infrastructure/security/argon2-password.hasher.ts";
import { AuthService } from "#src/auth/application/services/auth.service.ts";
import { Layer } from "effect";
import { UsersPortsLive } from "#src/users/users.layer.ts";

const AuthPortsLive = Layer.mergeAll(
  UsersPortsLive,
  Argon2PasswordHasherLive,
  JoseTokenServiceLive,
  DrizzleRefreshTokenRepositoryLive,
);

export const AuthLive = AuthHandlersLive.pipe(Layer.provide(AuthPortsLive));

export const AuthServiceLive = AuthService.layer.pipe(Layer.provide(AuthPortsLive));

export const AuthMiddlewareLive = Layer.mergeAll(
  AuthenticationLive,
  AdminAuthenticationLive,
  OptionalAuthenticationLive,
).pipe(Layer.provide(AuthPortsLive));
