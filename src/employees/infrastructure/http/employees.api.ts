import { AdminAuth } from "#src/auth/infrastructure/http/authentication.middleware.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { BusinessNotFoundError } from "#src/businesses/domain/business.errors.ts";
import { InvalidOrderError, ServiceNotFoundError } from "#src/catalog/domain/catalog.errors.ts";
import { EmployeeId } from "#src/employees/domain/employee.entity.ts";
import {
  EmployeeHasUpcomingAppointmentsError,
  EmployeeNameTakenError,
  EmployeeNotFoundError,
} from "#src/employees/domain/employee.errors.ts";
import { CreateEmployeeDto } from "#src/employees/infrastructure/http/dtos/requests/create-employee.dto.ts";
import { OrderEmployeesDto } from "#src/employees/infrastructure/http/dtos/requests/order-employees.dto.ts";
import { DeleteEmployeeResultDto } from "#src/employees/infrastructure/http/dtos/responses/delete-employee-result.dto.ts";
import { UpdateEmployeeDto } from "#src/employees/infrastructure/http/dtos/requests/update-employee.dto.ts";
import { GetPublicEmployeeDto } from "#src/employees/infrastructure/http/dtos/responses/get-public-employee.dto.ts";
import { GetEmployeeDto } from "#src/employees/infrastructure/http/dtos/responses/get-employee.dto.ts";
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";

const business = { businessId: BusinessId };
const employee = { ...business, employeeId: EmployeeId };

export class EmployeesApi extends HttpApiGroup.make("employees")
  .add(
    HttpApiEndpoint.get("getEmployees", "/employees", {
      params: business,
      success: Schema.Array(GetEmployeeDto),
      error: BusinessNotFoundError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Get a business's employees, in order"),
    HttpApiEndpoint.get("getPublicEmployees", "/employees/public", {
      params: business,
      success: Schema.Array(GetPublicEmployeeDto),
      error: BusinessNotFoundError,
    }).annotate(OpenApi.Summary, "Get the employees customers can book, in order"),
    HttpApiEndpoint.post("createEmployee", "/employees", {
      params: business,
      payload: CreateEmployeeDto,
      success: GetEmployeeDto,
      error: [BusinessNotFoundError, ServiceNotFoundError, EmployeeNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Create an employee at the end of the list; without a color, picks the first unused one",
      ),
    HttpApiEndpoint.put("orderEmployees", "/employees/order", {
      params: business,
      payload: OrderEmployeesDto,
      error: InvalidOrderError,
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Reorder every employee of a business"),
    HttpApiEndpoint.patch("updateEmployee", "/employees/:employeeId", {
      params: employee,
      payload: UpdateEmployeeDto,
      success: GetEmployeeDto,
      error: [EmployeeNotFoundError, ServiceNotFoundError, EmployeeNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Update an employee; serviceIds replaces the whole list"),
    HttpApiEndpoint.delete("deleteEmployee", "/employees/:employeeId", {
      params: employee,
      success: DeleteEmployeeResultDto,
      error: [EmployeeNotFoundError, EmployeeHasUpcomingAppointmentsError],
    })
      .middleware(AdminAuth)
      .annotate(
        OpenApi.Summary,
        "Delete an employee, or archive them when they have past appointments; refused while they have upcoming ones",
      ),
    HttpApiEndpoint.post("restoreEmployee", "/employees/:employeeId/restore", {
      params: employee,
      success: GetEmployeeDto,
      error: [EmployeeNotFoundError, EmployeeNameTakenError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Restore an archived employee, placed last"),
  )
  .prefix("/businesses/:businessId") {}
