ALTER TABLE "vehicles" DROP CONSTRAINT "vehicles_plate_unique";--> statement-breakpoint
-- Linhas criadas pela versão anterior entre a 0007 e o deploy
UPDATE "service_orders" SET "shop_id" = (SELECT "id" FROM "shops" WHERE "is_default") WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "transactions" SET "shop_id" = coalesce((SELECT o."shop_id" FROM "service_orders" o WHERE o."id" = "transactions"."service_order_id"), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "user" SET "shop_id" = coalesce((SELECT o."shop_id" FROM "service_orders" o WHERE o."customer_id" = "user"."id" ORDER BY o."opened_at" DESC LIMIT 1), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "vehicles" SET "shop_id" = coalesce((SELECT u."shop_id" FROM "user" u WHERE u."id" = "vehicles"."owner_id"), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "appointments" SET "shop_id" = coalesce((SELECT u."shop_id" FROM "user" u WHERE u."id" = "appointments"."customer_id"), (SELECT "id" FROM "shops" WHERE "is_default")) WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "services" SET "shop_id" = (SELECT "id" FROM "shops" WHERE "is_default") WHERE "shop_id" IS NULL;--> statement-breakpoint
UPDATE "purchase_orders" SET "shop_id" = (SELECT "id" FROM "shops" WHERE "is_default") WHERE "shop_id" IS NULL;
