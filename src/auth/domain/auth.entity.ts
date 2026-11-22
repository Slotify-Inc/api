import { Schema } from "effect";

export class AccessToken extends Schema.Class<AccessToken>("AccessToken")({
  accessToken: Schema.String,
  tokenType: Schema.Literal("Bearer"),
  expiresIn: Schema.Finite,
}) {}
