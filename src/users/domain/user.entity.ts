import { type Redacted, Schema } from "effect";

export const UserId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("UserId"));
export type UserId = typeof UserId.Type;

export const Role = Schema.Literals(["user", "admin"]);
export type Role = typeof Role.Type;

export const Email = Schema.String.check(
  Schema.isMinCodePoints(5),
  Schema.isMaxLength(255),
  Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
).pipe(Schema.brand("Email"));
export type Email = typeof Email.Type;

export const FRENCH_PHONE_PATTERN = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/;

export const PhoneNumber = Schema.String.check(
  Schema.isMinCodePoints(10),
  Schema.isMaxLength(15),
  Schema.isPattern(FRENCH_PHONE_PATTERN),
).pipe(Schema.brand("PhoneNumber"));
export type PhoneNumber = typeof PhoneNumber.Type;

export class User extends Schema.Class<User>("User")({
  id: UserId,
  email: Email,
  firstName: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(255)),
  lastName: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(255)),
  phoneNumber: PhoneNumber,
  role: Role,
  createdAt: Schema.DateTimeUtc,
}) {}

export type CreateUser = Omit<User, "id" | "role" | "createdAt">;

export const Password = Schema.String.check(Schema.isMinCodePoints(8), Schema.isMaxLength(128));

export interface UserCredentials {
  readonly user: User;
  readonly passwordHash: Redacted.Redacted<string>;
}
