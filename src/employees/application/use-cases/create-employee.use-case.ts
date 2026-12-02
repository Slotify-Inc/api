import { BusinessRepository } from "#src/businesses/application/ports/business.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import { ensureServicesExist } from "#src/employees/application/use-cases/ensure-services-exist.use-case.ts";
import { EMPLOYEE_COLORS, type NewEmployee } from "#src/employees/domain/employee.entity.ts";
import { Effect } from "effect";

export const createEmployee = Effect.fn("createEmployee")(function* (
  businessId: BusinessId,
  { color, ...data }: NewEmployee,
) {
  yield* (yield* BusinessRepository).findById(businessId);
  yield* ensureServicesExist(businessId, data.serviceIds);
  const employeeRepository = yield* EmployeeRepository;
  const used = new Set((yield* employeeRepository.findAll(businessId)).map((e) => e.color));
  const defaultColor = EMPLOYEE_COLORS.find((c) => !used.has(c)) ?? EMPLOYEE_COLORS[0];
  return yield* employeeRepository.create(businessId, { ...data, color: color ?? defaultColor });
});
