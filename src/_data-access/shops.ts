import { asc, desc, eq } from "drizzle-orm";

import { db } from "@/_db";
import { shops, user } from "@/_db/schema";

export type Shop = typeof shops.$inferSelect;
export type ShopOption = Pick<Shop, "id" | "name">;

/** A principal vem primeiro. */
export async function listShops(): Promise<Shop[]> {
  return db
    .select()
    .from(shops)
    .orderBy(desc(shops.isDefault), asc(shops.name));
}

export async function listShopOptions(): Promise<ShopOption[]> {
  return (await listShops()).map(({ id, name }) => ({ id, name }));
}

/** Oficina da O.S.; sem vínculo, a principal. Null se nenhuma foi cadastrada. */
export async function getShop(id?: string | null): Promise<Shop | null> {
  const [shop] = await db
    .select()
    .from(shops)
    .where(id ? eq(shops.id, id) : eq(shops.isDefault, true))
    .limit(1);
  return shop ?? null;
}

export type ShopMechanic = { id: string; name: string; shopId: string | null };

/** Mecânicos de todas as oficinas, para o admin distribuir a equipe. */
export async function listAllMechanics(): Promise<ShopMechanic[]> {
  return db
    .select({ id: user.id, name: user.name, shopId: user.shopId })
    .from(user)
    .where(eq(user.role, "mechanic"))
    .orderBy(asc(user.name));
}
