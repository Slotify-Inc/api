import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { ensureServicesExist } from "#src/employees/application/use-cases/ensure-services-exist.use-case.ts";
import type { EmployeeId, UpdateEmployee } from "#src/employees/domain/employee.entity.ts";
import { Effect } from "effect";

export const updateEmployee = Effect.fn("updateEmployee")(function* (
  businessId: BusinessId,
  id: EmployeeId,
  data: UpdateEmployee,
) {
  yield* ensureServicesExist(businessId, data.serviceIds);
  return yield* (yield* EmployeeRepository).update(businessId, id, data);
});
