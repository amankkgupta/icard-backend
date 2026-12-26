CREATE TABLE IF NOT EXISTS "public"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text,
	"email" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_email_key" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "public"."users" ALTER COLUMN "name" DROP NOT NULL;
--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint
		WHERE conrelid = 'public.users'::regclass AND conname = 'users_email_key'
	) THEN
		ALTER TABLE "public"."users" ADD CONSTRAINT "users_email_key" UNIQUE ("email");
	END IF;
END;
$$;
