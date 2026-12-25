-- A placa única global só sai na 0008, depois do deploy: a versão anterior do
-- site depende dela para abrir O.S.
ALTER TABLE "appointments" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "shop_id" uuid;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_shop_plate_unique" UNIQUE NULLS NOT DISTINCT("shop_id","plate");--> statement-breakpoint
-- Dados anteriores: seguem a O.S. ou o cliente; sem isso, a oficina principal
UPDATE "service_orders" SET "shop_id" = (SELECT "id" FROM "shops" WHERE "is_default") WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "transactions" SET "shop_id" = coalesce((SELECT o."shop_id" FROM "service_orders" o WHERE o."id" = "transactions"."service_order_id"), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "user" SET "shop_id" = coalesce((SELECT o."shop_id" FROM "service_orders" o WHERE o."customer_id" = "user"."id" ORDER BY o."opened_at" DESC LIMIT 1), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "vehicles" SET "shop_id" = coalesce((SELECT u."shop_id" FROM "user" u WHERE u."id" = "vehicles"."owner_id"), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "appointments" SET "shop_id" = coalesce((SELECT u."shop_id" FROM "user" u WHERE u."id" = "appointments"."customer_id"), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "services" SET "shop_id" = (SELECT "id" FROM "shops" WHERE "is_default") WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "purchase_orders" SET "shop_id" = (SELECT "id" FROM "shops" WHERE "is_default") WHERE "shop_id" IS NULL;
