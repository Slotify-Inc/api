import { Database } from "#src/_shared/database/database.service.ts";
import { isUniqueViolation } from "#src/_shared/database/sql.errors.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import {
  type CreateUser,
  Email,
  PhoneNumber,
  User,
  UserId,
} from "#src/users/domain/user.entity.ts";
import { EmailTakenError } from "#src/users/domain/user.errors.ts";
import {
  USERS_EMAIL_UNIQUE_CONSTRAINT,
  usersTable,
  type UserRow,
} from "#src/users/infrastructure/database/users.table.ts";
import { eq, ilike, inArray, or, sql } from "drizzle-orm";
import { DateTime, Effect, Layer, Option, Redacted } from "effect";

const toUser = (row: UserRow): User =>
  new User({
    id: UserId.make(row.id),
    email: Email.make(row.email),
    firstName: row.firstName,
    lastName: row.lastName,
    phoneNumber: PhoneNumber.make(row.phoneNumber),
    role: row.role,
    createdAt: DateTime.fromDateUnsafe(row.createdAt),
  });

export const DrizzleUserRepositoryLive = Layer.effect(
  UserRepository,
  Effect.gen(function* () {
    const db = yield* Database;

    const create = Effect.fn("UserRepository.create")(function* (
      data: CreateUser,
      passwordHash: Redacted.Redacted<string>,
    ) {
      const rows = yield* db
        .insert(usersTable)
        .values({
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          phoneNumber: data.phoneNumber,
          role: "user",
          passwordHash: Redacted.value(passwordHash),
        })
        .returning()
        .pipe(
          Effect.catchTag("EffectDrizzleQueryError", (error) =>
            isUniqueViolation(error, USERS_EMAIL_UNIQUE_CONSTRAINT)
              ? Effect.fail(new EmailTakenError({ message: "Email is already taken" }))
              : Effect.die(error),
          ),
        );
      const row = rows[0];
      if (row === undefined) return yield* Effect.die("INSERT ... RETURNING returned no rows");
      return toUser(row);
    });

    const findById = Effect.fn("UserRepository.findById")(function* (id: UserId) {
      const rows = yield* db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, id))
        .pipe(Effect.orDie);
      return Option.fromNullishOr(rows[0]).pipe(Option.map(toUser));
    });

    const findByIds = Effect.fn("UserRepository.findByIds")(function* (ids: readonly UserId[]) {
      if (ids.length === 0) return [];
      const rows = yield* db
        .select()
        .from(usersTable)
        .where(inArray(usersTable.id, [...ids]))
        .pipe(Effect.orDie);
      return rows.map(toUser);
    });

    const findIdsMatching = Effect.fn("UserRepository.findIdsMatching")(function* (
      search: string,
      limit: number,
    ) {
      const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
      const digits = search.replace(/\D/g, "");
      const rows = yield* db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(
          or(
            ilike(usersTable.email, pattern),
            ilike(sql`${usersTable.firstName} || ' ' || ${usersTable.lastName}`, pattern),
            digits.length >= 2
              ? sql`regexp_replace(${usersTable.phoneNumber}, '\\D', '', 'g') like ${`%${digits}%`}`
              : undefined,
          ),
        )
        .limit(limit)
        .pipe(Effect.orDie);
      return rows.map((row) => UserId.make(row.id));
    });

    const findCredentials = Effect.fn("UserRepository.findCredentials")(function* (email: string) {
      const rows = yield* db
        .select()
        .from(usersTable)
        .where(eq(usersTable.email, email))
        .pipe(Effect.orDie);
      return Option.fromNullishOr(rows[0]).pipe(
        Option.map((row) => ({
          user: toUser(row),
          passwordHash: Redacted.make(row.passwordHash),
        })),
      );
    });

    return UserRepository.of({ create, findById, findByIds, findIdsMatching, findCredentials });
  }),
);
