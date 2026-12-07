import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { getEmployees } from "#src/employees/application/use-cases/get-employees.use-case.ts";
import { Effect } from "effect";

export const getBookableEmployees = Effect.fn("getBookableEmployees")(function* (
  businessId: BusinessId,
) {
  const employees = yield* getEmployees(businessId);
  return employees.filter((employee) => employee.active && !employee.archived);
});
