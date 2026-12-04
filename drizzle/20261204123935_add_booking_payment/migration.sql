ALTER TABLE "bookings" ADD COLUMN "paid_amount_cents" integer;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "payment_method" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_payment_complete" CHECK (("payment_method" is null and "paid_amount_cents" is null and "paid_at" is null) or ("kind" = 'appointment' and "payment_method" in ('cash', 'card', 'check') and "paid_amount_cents" >= 0 and "paid_at" is not null));