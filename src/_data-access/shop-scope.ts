import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { cookies } from "next/headers";
import { cache } from "react";

import { db } from "@/_db";
import { shops, user, vehicles } from "@/_db/schema";
import { isUuid } from "@/_helpers/format";
import { getSession } from "@/_lib/session";

export const ACTIVE_SHOP_COOKIE = "active_shop";

/**
 * Oficina em que a pessoa está trabalhando. O mecânico usa sempre a dele; o
 * admin, a escolhida no topo ou a principal. Null = nada a mostrar além do que
 * ainda não tem oficina (sistema recém-instalado).
 */
export const getShopScope = cache(async (): Promise<string | null> => {
  const session = await getSession();
  if (!session) return null;

  if (session.user.role !== "admin") {
    const [me] = await db
      .select({ shopId: user.shopId })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);
    return me?.shopId ?? null;
  }

  const chosen = (await cookies()).get(ACTIVE_SHOP_COOKIE)?.value;
  if (chosen && isUuid(chosen)) {
    const [shop] = await db
      .select({ id: shops.id })
      .from(shops)
      .where(eq(shops.id, chosen))
      .limit(1);
    if (shop) return shop.id;
  }
  const [main] = await db
    .select({ id: shops.id })
    .from(shops)
    .where(eq(shops.isDefault, true))
    .limit(1);
  return main?.id ?? null;
});

/** Toda consulta ou alteração do painel passa por este filtro. */
export function inShop(column: AnyPgColumn, shopId: string | null) {
  return shopId ? eq(column, shopId) : isNull(column);
}

/** Ids vêm do navegador: confere se são mesmo da oficina atual. */
export async function belongToShop(
  shopId: string | null,
  ids: {
    customerId?: string;
    mechanicId?: string;
    vehicleId?: string;
  },
): Promise<boolean> {
  const people = [
    [ids.customerId, "customer"],
    [ids.mechanicId, "mechanic"],
  ] as const;
  for (const [id, role] of people) {
    if (!id) continue;
    const [found] = await db
      .select({ id: user.id })
      .from(user)
      .where(
        and(eq(user.id, id), eq(user.role, role), inShop(user.shopId, shopId)),
      )
      .limit(1);
    if (!found) return false;
  }
  if (ids.vehicleId) {
    const [found] = await db
      .select({ id: vehicles.id })
      .from(vehicles)
      .where(
        and(eq(vehicles.id, ids.vehicleId), inShop(vehicles.shopId, shopId)),
      )
      .limit(1);
    if (!found) return false;
  }
  return true;
}
