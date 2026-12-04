import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import type { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { Effect } from "effect";

export const restoreEmployee = Effect.fn("restoreEmployee")(function* (
  businessId: BusinessId,
  id: EmployeeId,
) {
  return yield* (yield* EmployeeRepository).restore(businessId, id);
});
