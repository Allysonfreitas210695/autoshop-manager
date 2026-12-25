"use server";

import { eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/_db";
import { serviceOrders, shops } from "@/_db/schema";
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

      // As ordens abertas antes do cadastro ficam com a primeira oficina, para
      // não mudarem de dados se outra virar a principal depois
      if (!existing) {
        await tx
          .update(serviceOrders)
          .set({ shopId: shop.id })
          .where(isNull(serviceOrders.shopId));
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
