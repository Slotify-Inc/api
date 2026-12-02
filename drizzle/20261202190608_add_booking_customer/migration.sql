ALTER TABLE "bookings" ADD COLUMN "customer_id" uuid;--> statement-breakpoint
CREATE INDEX "bookings_customer_id_idx" ON "bookings" ("customer_id");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_users_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE SET NULL;