ALTER TABLE "businesses" ALTER COLUMN "slot_interval" SET DEFAULT 15;--> statement-breakpoint
UPDATE "businesses" SET "slot_interval" = 15;
