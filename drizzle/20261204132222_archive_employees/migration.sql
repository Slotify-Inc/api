ALTER TABLE "employees" DROP CONSTRAINT "employees_business_name_unique";--> statement-breakpoint
ALTER TABLE "employees" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "employees_business_name_unique" ON "employees" ("business_id","name") WHERE "archived_at" is null;