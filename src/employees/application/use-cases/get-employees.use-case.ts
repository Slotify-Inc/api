import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { Effect } from "effect";

export const getEmployees = Effect.fn("getEmployees")(function* (businessId: BusinessId) {
  yield* (yield* BusinessRepository).findById(businessId);
  return yield* (yield* EmployeeRepository).findAll(businessId);
});
