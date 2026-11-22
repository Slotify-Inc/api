import { Role } from "#src/users/domain/user.entity.ts";
import { pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const USERS_EMAIL_UNIQUE_CONSTRAINT = "users_email_unique_constraint";

export const roleEnum = pgEnum("role", Role.literals);

export const usersTable = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(USERS_EMAIL_UNIQUE_CONSTRAINT),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  role: roleEnum().notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserRow = typeof usersTable.$inferSelect;
