CREATE TABLE "closures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"business_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"opened_at" timestamp with time zone,
	"closed_at" timestamp with time zone NOT NULL,
	"revenue_cents" integer NOT NULL,
	"cash_cents" integer NOT NULL,
	"card_cents" integer NOT NULL,
	"check_cents" integer NOT NULL,
	"paid_count" integer NOT NULL,
	CONSTRAINT "closures_business_number_unique" UNIQUE("business_id","number")
);
--> statement-breakpoint
ALTER TABLE "closures" ADD CONSTRAINT "closures_business_id_businesses_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE;