-- Os tipos, tabelas e demais colunas desta etapa já são criados na 0001.
-- Repeti-los aqui impedia rodar as migrações em um banco novo.
ALTER TABLE "service_orders" ADD COLUMN "checklist" text;--> statement-breakpoint
ALTER TABLE "service_orders" ADD COLUMN "signature_url" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "category" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "supplier" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "location" text;
