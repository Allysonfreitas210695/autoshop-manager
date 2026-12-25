"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/_db";
import { serviceOrderItems, serviceOrders, services } from "@/_db/schema";
import { actionClient, ActionError } from "@/_lib/safe-action";

/**
 * Pública: quem tem o link da O.S. responde ao orçamento. Só decide itens
 * ainda pendentes; o que já foi respondido só a oficina muda.
 */
export const respondBudgetAction = actionClient
  .schema(
    z.object({
      orderId: z.uuid(),
      // Todos os itens que o cliente viu, para não decidir por um item novo
      itemIds: z.array(z.uuid()).min(1).max(200),
      approvedIds: z.array(z.uuid()).max(200),
    }),
  )
  .action(async ({ parsedInput: { orderId, itemIds, approvedIds } }) => {
    if (approvedIds.some((id) => !itemIds.includes(id))) {
      throw new ActionError("Resposta inválida. Atualize a página.");
    }

    await db.transaction(async (tx) => {
      const [order] = await tx
        .select({ status: serviceOrders.status })
        .from(serviceOrders)
        .where(eq(serviceOrders.id, orderId))
        .for("update");
      if (!order) throw new ActionError("Ordem de serviço não encontrada.");
      if (order.status === "completed") {
        throw new ActionError("Este serviço já foi concluído.");
      }

      const decided = await tx
        .update(serviceOrderItems)
        .set({
          approved: approvedIds.length
            ? inArray(serviceOrderItems.id, approvedIds)
            : false,
          clientDecidedAt: new Date(),
        })
        .where(
          and(
            eq(serviceOrderItems.serviceOrderId, orderId),
            inArray(serviceOrderItems.id, itemIds),
            eq(serviceOrderItems.approved, false),
            isNull(serviceOrderItems.clientDecidedAt),
          ),
        )
        .returning();
      if (decided.length !== new Set(itemIds).size) {
        throw new ActionError(
          "O orçamento mudou enquanto você respondia. Atualize a página.",
        );
      }

      // A peça sai do estoque ao entrar na O.S.; recusada, volta
      for (const item of decided) {
        if (item.approved || item.itemType !== "part" || !item.serviceId)
          continue;
        await tx
          .update(services)
          .set({
            stockQuantity: sql`${services.stockQuantity} + ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(services.id, item.serviceId));
      }

      await tx
        .update(serviceOrders)
        .set({
          totalAmount: sql`(select coalesce(sum(i.quantity * i.unit_price), 0) from service_order_items i where i.service_order_id = ${orderId} and i.approved)`,
          updatedAt: new Date(),
        })
        .where(eq(serviceOrders.id, orderId));
    });

    revalidatePath(`/track/${orderId}`);
    revalidatePath("/", "layout");
    return { approved: approvedIds.length };
  });
