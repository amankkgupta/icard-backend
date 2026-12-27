DROP INDEX "payments_pending_check";--> statement-breakpoint
ALTER TABLE "payments" DROP COLUMN "next_check_at";