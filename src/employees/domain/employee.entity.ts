import { OpeningHours } from "#src/businesses/domain/business-settings.ts";
import { BusinessId } from "#src/businesses/domain/business.entity.ts";
import { ServiceId } from "#src/catalog/domain/service.entity.ts";
import { Schema } from "effect";

export const EmployeeId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("EmployeeId"));
export type EmployeeId = typeof EmployeeId.Type;

export const EmployeeColor = Schema.String.check(
  Schema.isPattern(/^#[0-9a-f]{6}$/, { message: "Expected a lowercase hex color like #6e4bff" }),
);

export const EMPLOYEE_COLORS = [
  "#6e4bff",
  "#e5484d",
  "#f76b15",
  "#ffc53d",
  "#46a758",
  "#12a594",
  "#0090ff",
  "#d6409f",
  "#8e4ec6",
  "#8d8d86",
] as const;

export class Employee extends Schema.Class<Employee>("Employee")({
  id: EmployeeId,
  businessId: BusinessId,
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(100)),
  color: EmployeeColor,
  active: Schema.Boolean,
  openingHours: Schema.NullOr(OpeningHours),
  serviceIds: Schema.Array(ServiceId),
  position: Schema.Int,
  archived: Schema.Boolean,
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export const EmployeeRemoval = Schema.Literals(["deleted", "archived"]);
export type EmployeeRemoval = typeof EmployeeRemoval.Type;

export type CreateEmployee = Pick<
  Employee,
  "name" | "color" | "active" | "openingHours" | "serviceIds"
>;
export type NewEmployee = Omit<CreateEmployee, "color"> & { readonly color?: string };
export type UpdateEmployee = Partial<CreateEmployee>;
