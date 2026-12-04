import { BookingRepository } from "#src/bookings/application/ports/booking.repository.ts";
import type { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { EmployeeRepository } from "#src/employees/application/ports/employee.repository.ts";
import type { EmployeeId, EmployeeRemoval } from "#src/employees/domain/employee.entity.ts";
import { EmployeeHasUpcomingAppointmentsError } from "#src/employees/domain/employee.errors.ts";
import { DateTime, Effect } from "effect";

export const deleteEmployee = Effect.fn("deleteEmployee")(function* (
  businessId: BusinessId,
  id: EmployeeId,
) {
  const bookings = yield* BookingRepository;
  const employees = yield* EmployeeRepository;
  const now = yield* DateTime.now;
  if (yield* bookings.hasAppointments(businessId, { employeeId: id, endingAfter: now }))
    return yield* new EmployeeHasUpcomingAppointmentsError({
      message: "Reassign or cancel this employee's upcoming appointments first",
    });
  if (yield* bookings.hasAppointments(businessId, { employeeId: id })) {
    yield* employees.archive(businessId, id);
    return "archived" satisfies EmployeeRemoval;
  }
  yield* employees.delete(businessId, id);
  return "deleted" satisfies EmployeeRemoval;
});
