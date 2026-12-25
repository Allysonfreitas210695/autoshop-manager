CREATE TABLE "shops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"cnpj" text,
	"pix_key" text,
	"phone" text,
	"address" text,
	"city" text,
	"hours" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "service_orders" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "shops_single_default" ON "shops" USING btree ("is_default") WHERE "shops"."is_default";--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;