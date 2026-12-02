import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import { Customer, type CustomerQuery } from "#src/bookings/domain/customer.entity.ts";
import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { UserRepository } from "#src/users/application/ports/user.repository.ts";
import type { UserId } from "#src/users/domain/user.entity.ts";
import { Effect } from "effect";

const MATCHING_ACCOUNTS_LIMIT = 100;

export const getCustomers = Effect.fn("getCustomers")(function* (
  businessId: BusinessId,
  query: CustomerQuery,
) {
  yield* (yield* BusinessRepository).findById(businessId);
  const users = yield* UserRepository;
  const search = query.search?.trim() || undefined;
  const matchingUserIds =
    search === undefined ? [] : yield* users.findIdsMatching(search, MATCHING_ACCOUNTS_LIMIT);
  const page = yield* (yield* BookingRepository).findCustomers(businessId, {
    accountsOnly: query.accountsOnly,
    page: query.page,
    matchingUserIds,
    ...(search === undefined ? {} : { search }),
  });

  const accounts = yield* users.findByIds(
    page.items.flatMap((customer) => (customer.userId === null ? [] : [customer.userId])),
  );
  const byId = new Map<UserId, (typeof accounts)[number]>(accounts.map((user) => [user.id, user]));
  return {
    total: page.total,
    items: page.items.map((customer) => {
      const account = customer.userId === null ? undefined : byId.get(customer.userId);
      return account === undefined
        ? customer
        : new Customer({
            ...customer,
            email: account.email,
            phone: customer.phone ?? account.phoneNumber,
          });
    }),
  };
});
