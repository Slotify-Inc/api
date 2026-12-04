import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { isPermutationOf } from "#src/catalog/domain/catalog.entity.ts";
import { InvalidOrderError } from "#src/catalog/domain/catalog.errors.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import type { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import { Effect } from "effect";

export const reorderEmployees = Effect.fn("reorderEmployees")(function* (
  businessId: BusinessId,
  ids: readonly EmployeeId[],
) {
  const employeeRepository = yield* EmployeeRepository;
  const employees = (yield* employeeRepository.findAll(businessId)).filter(
    (employee) => !employee.archived,
  );
  if (
    !isPermutationOf(
      employees.map((employee) => employee.id),
      ids,
    )
  )
    return yield* new InvalidOrderError({
      message: "ids must list every employee of the business exactly once",
    });
  yield* employeeRepository.reorder(businessId, ids);
});
