"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { ACTIVE_SHOP_COOKIE } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import {
  appointments,
  purchaseOrders,
  serviceOrders,
  services,
  shops,
  transactions,
  user,
  vehicles,
} from "@/_db/schema";
import { ActionError, adminActionClient } from "@/_lib/safe-action";
import {
  normalizePixKey,
  type ShopFormValues,
  shopSchema,
} from "@/_schemas/shop";

function toRow(input: ShopFormValues) {
  return {
    name: input.name,
    cnpj: input.cnpj || null,
    pixKey: input.pixKey ? normalizePixKey(input.pixKey) : null,
    phone: input.phone || null,
    address: input.address || null,
    city: input.city || null,
    hours: input.hours || null,
    updatedAt: new Date(),
  };
}

export const createShopAction = adminActionClient
  .schema(shopSchema)
  .action(async ({ parsedInput }) => {
    const id = await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: shops.id }).from(shops).limit(1);
      const [shop] = await tx
        .insert(shops)
        .values({ ...toRow(parsedInput), isDefault: !existing })
        .returning({ id: shops.id });

      // O que existia antes do cadastro fica com a primeira oficina
      if (!existing) {
        for (const table of [
          user,
          vehicles,
          services,
          serviceOrders,
          transactions,
          purchaseOrders,
          appointments,
        ]) {
          await tx
            .update(table)
            .set({ shopId: shop.id })
            .where(isNull(table.shopId));
        }
      }
      return shop.id;
    });

    revalidatePath("/", "layout");
    return { id };
  });

export const updateShopAction = adminActionClient
  .schema(shopSchema.extend({ id: z.uuid() }))
  .action(async ({ parsedInput }) => {
    const updated = await db
      .update(shops)
      .set(toRow(parsedInput))
      .where(eq(shops.id, parsedInput.id))
      .returning({ id: shops.id });
    if (updated.length === 0) throw new ActionError("Oficina não encontrada.");

    revalidatePath("/", "layout");
    return { id: parsedInput.id };
  });

export const setDefaultShopAction = adminActionClient
  .schema(z.object({ id: z.uuid() }))
  .action(async ({ parsedInput }) => {
    await db.transaction(async (tx) => {
      await tx
        .update(shops)
        .set({ isDefault: false })
        .where(eq(shops.isDefault, true));
      const updated = await tx
        .update(shops)
        .set({ isDefault: true, updatedAt: new Date() })
        .where(eq(shops.id, parsedInput.id))
        .returning({ id: shops.id });
      if (updated.length === 0)
        throw new ActionError("Oficina não encontrada.");
    });

    revalidatePath("/", "layout");
    return { id: parsedInput.id };
  });

async function requireShop(id: string) {
  const [shop] = await db
    .select({ id: shops.id })
    .from(shops)
    .where(eq(shops.id, id))
    .limit(1);
  if (!shop) throw new ActionError("Oficina não encontrada.");
}

export const selectShopAction = adminActionClient
  .schema(z.object({ id: z.uuid() }))
  .action(async ({ parsedInput }) => {
    await requireShop(parsedInput.id);
    (await cookies()).set(ACTIVE_SHOP_COOKIE, parsedInput.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    revalidatePath("/", "layout");
  });

export const setMechanicShopAction = adminActionClient
  .schema(z.object({ mechanicId: z.string().min(1), shopId: z.uuid() }))
  .action(async ({ parsedInput }) => {
    await requireShop(parsedInput.shopId);
    const updated = await db
      .update(user)
      .set({ shopId: parsedInput.shopId, updatedAt: new Date() })
      .where(
        and(eq(user.id, parsedInput.mechanicId), eq(user.role, "mechanic")),
      )
      .returning({ id: user.id });
    if (updated.length === 0) throw new ActionError("Mecânico não encontrado.");
    revalidatePath("/", "layout");
  });
