ALTER TABLE "businesses" DROP CONSTRAINT "businesses_name_unique_constraint";--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "businesses_name_unique_constraint" ON "businesses" ("name") WHERE "archived_at" is null;