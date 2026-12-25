"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { inShop } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import { transactions } from "@/_db/schema";
import { authActionClient } from "@/_lib/safe-action";

/** "2026-12-24" vira meio-dia UTC, para não recuar um dia no fuso do Brasil. */
function parseDateOnly(value: string): Date {
  return new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00Z` : value,
  );
}

const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive("Valor deve ser maior que zero"),
  date: z.string().min(1, "Informe a data"),
  description: z.string().min(1),
  category: z.string().min(1),
  status: z.enum(["paid", "pending", "overdue"]),
});

export const createTransactionAction = authActionClient
  .schema(transactionSchema)
  .action(async ({ parsedInput, ctx }) => {
    const [row] = await db
      .insert(transactions)
      .values({
        shopId: ctx.shopId,
        type: parsedInput.type,
        amount: String(parsedInput.amount),
        date: parseDateOnly(parsedInput.date),
        description: parsedInput.description,
        category: parsedInput.category,
        status: parsedInput.status,
      })
      .returning({ id: transactions.id });

    revalidatePath("/finance");
    revalidatePath("/analytics");
    return row;
  });

export const updateTransactionAction = authActionClient
  .schema(transactionSchema.extend({ id: z.string().uuid() }))
  .action(async ({ parsedInput, ctx }) => {
    const [row] = await db
      .update(transactions)
      .set({
        type: parsedInput.type,
        amount: String(parsedInput.amount),
        date: parseDateOnly(parsedInput.date),
        description: parsedInput.description,
        category: parsedInput.category,
        status: parsedInput.status,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(transactions.id, parsedInput.id),
          inShop(transactions.shopId, ctx.shopId),
        ),
      )
      .returning({ id: transactions.id });

    revalidatePath("/finance");
    revalidatePath("/analytics");
    return row;
  });

export const deleteTransactionAction = authActionClient
  .schema(z.object({ id: z.string().uuid() }))
  .action(async ({ parsedInput, ctx }) => {
    await db
      .delete(transactions)
      .where(
        and(
          eq(transactions.id, parsedInput.id),
          inShop(transactions.shopId, ctx.shopId),
        ),
      );

    revalidatePath("/finance");
    revalidatePath("/analytics");
  });
