import { sql } from "drizzle-orm";
import {
  boolean,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const shops = pgTable(
  "shops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    cnpj: text("cnpj"),
    pixKey: text("pix_key"),
    phone: text("phone"),
    address: text("address"),
    city: text("city"),
    hours: text("hours"),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at")
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: timestamp("updated_at")
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [
    // No máximo uma oficina principal
    uniqueIndex("shops_single_default")
      .on(table.isDefault)
      .where(sql`${table.isDefault}`),
  ],
);
