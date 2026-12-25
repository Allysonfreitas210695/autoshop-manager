"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { belongToShop, inShop } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import {
  serviceOrderItems,
  serviceOrders,
  services,
  transactions,
  vehicles,
} from "@/_db/schema";
import { itemStatus } from "@/_helpers/budget";
import { ActionError, authActionClient } from "@/_lib/safe-action";

export const createOrderAction = authActionClient
  .schema(
    z.object({
      plate: z.string().min(6).max(8),
      customerName: z.string().min(2),
      vehicleMake: z.string().optional(),
      vehicleModel: z.string().min(2),
      mileage: z.coerce.number().min(0).optional(),
      customerId: z.string().optional(),
      mechanicId: z.string().optional(),
      description: z.string().optional(),
      clientReport: z.string().optional(),
      diagnosis: z.string().optional(),
      serviceType: z.string().optional(),
      priority: z.string().default("normal"),
      status: z
        .enum(["pending", "in_progress", "completed", "delayed"])
        .optional(),
      dueAt: z.string().datetime().optional(),
      checklist: z.string().optional(),
      signatureUrl: z.string().optional(),
      items: z
        .array(
          z.object({
            description: z.string(),
            itemType: z.enum(["part", "labor"]),
            quantity: z.number().int().min(1),
            unitPrice: z.number().min(0),
            serviceId: z.uuid().optional(),
          }),
        )
        .default([]),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const totalAmount = parsedInput.items.reduce(
      (s, i) => s + i.quantity * i.unitPrice,
      0,
    );

    if (totalAmount <= 0) {
      throw new ActionError(
        "Não é possível abrir uma O.S. com valor total R$ 0,00. Adicione ao menos uma peça ou mão de obra com valor.",
      );
    }

    if (!(await belongToShop(ctx.shopId, parsedInput))) {
      throw new ActionError("Cliente, veículo ou mecânico de outra oficina.");
    }

    const result = await db.transaction(async (tx) => {
      // "BEA-5D33" e "BEA5D33" são a mesma placa: reaproveita o veículo já salvo
      const typedPlate = parsedInput.plate.toUpperCase();
      const [known] = await tx
        .select({ plate: vehicles.plate, make: vehicles.make })
        .from(vehicles)
        .where(
          and(
            inShop(vehicles.shopId, ctx.shopId),
            sql`replace(${vehicles.plate}, '-', '') = ${typedPlate.replace(/-/g, "")}`,
          ),
        )
        .limit(1);

      // O assistente preenche "Hyundai HB20" no modelo: tira a marca repetida
      const make = parsedInput.vehicleMake?.trim() || known?.make;
      const typedModel = parsedInput.vehicleModel.trim();
      const model =
        make && typedModel.toLowerCase().startsWith(`${make.toLowerCase()} `)
          ? typedModel.slice(make.length).trim()
          : typedModel;

      const [vehicle] = await tx
        .insert(vehicles)
        .values({
          shopId: ctx.shopId,
          plate: known?.plate ?? typedPlate,
          make: parsedInput.vehicleMake?.trim() || "Não informado",
          model,
          mileage: parsedInput.mileage ?? null,
          ownerId: parsedInput.customerId ?? null,
        })
        .onConflictDoUpdate({
          target: [vehicles.shopId, vehicles.plate],
          set: {
            model,
            // Zero ou vazio não apaga o KM já registrado
            ...(parsedInput.mileage ? { mileage: parsedInput.mileage } : {}),
            ...(parsedInput.customerId
              ? {
                  ownerId: sql`coalesce(${vehicles.ownerId}, ${parsedInput.customerId})`,
                }
              : {}),
            updatedAt: new Date(),
          },
        })
        .returning({ id: vehicles.id });

      const [order] = await tx
        .insert(serviceOrders)
        .values({
          shopId: ctx.shopId,
          vehicleId: vehicle.id,
          customerId: parsedInput.customerId ?? null,
          mechanicId: parsedInput.mechanicId ?? null,
          description: parsedInput.description ?? null,
          clientReport: parsedInput.clientReport ?? null,
          diagnosis: parsedInput.diagnosis ?? null,
          serviceType: parsedInput.serviceType ?? null,
          priority: parsedInput.priority,
          status: parsedInput.status ?? "pending",
          dueAt: parsedInput.dueAt ? new Date(parsedInput.dueAt) : null,
          checklist: parsedInput.checklist ?? null,
          signatureUrl: parsedInput.signatureUrl ?? null,
          totalAmount: String(totalAmount),
        })
        .returning({
          id: serviceOrders.id,
          orderNumber: serviceOrders.orderNumber,
        });

      if (parsedInput.items.length > 0) {
        await tx.insert(serviceOrderItems).values(
          parsedInput.items.map((i) => ({
            serviceOrderId: order.id,
            description: i.description,
            itemType: i.itemType,
            quantity: i.quantity,
            unitPrice: String(i.unitPrice),
            serviceId: i.serviceId ?? null,
            approved: true,
          })),
        );
      }

      // INV-03: atomic stock decrement for catalog-linked parts (D-01, D-02, D-03)
      const partItemsToDecrement = parsedInput.items.filter(
        (i) => i.itemType === "part" && i.serviceId != null,
      );
      for (const item of partItemsToDecrement) {
        const updated = await tx
          .update(services)
          .set({
            stockQuantity: sql`${services.stockQuantity} - ${item.quantity}`,
          })
          .where(
            and(
              eq(services.id, item.serviceId!),
              inShop(services.shopId, ctx.shopId),
              gte(services.stockQuantity, item.quantity),
            ),
          )
          .returning({ id: services.id });
        if (updated.length === 0) {
          throw new ActionError(
            `Estoque insuficiente para "${item.description}".`,
          );
        }
      }

      return { id: order.id, orderNumber: order.orderNumber };
    });

    revalidatePath("/orders");
    revalidatePath("/inventory");
    revalidatePath("/inventory/alerts");
    return result;
  });

export const updateOrderStatusAction = authActionClient
  .schema(
    z.object({
      id: z.uuid(),
      status: z.enum(["pending", "in_progress", "completed", "delayed"]),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const [order] = await db
      .update(serviceOrders)
      .set({
        status: parsedInput.status,
        closedAt: parsedInput.status === "completed" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(serviceOrders.id, parsedInput.id),
          inShop(serviceOrders.shopId, ctx.shopId),
        ),
      )
      .returning({
        id: serviceOrders.id,
        orderNumber: serviceOrders.orderNumber,
        totalAmount: serviceOrders.totalAmount,
      });

    if (!order) throw new ActionError("O.S. não encontrada.");

    if (parsedInput.status === "completed") {
      // Idempotente: não duplica a receita se a O.S. já gerou transação
      // (ex.: completed → in_progress → completed novamente).
      const [existing] = await db
        .select({ id: transactions.id })
        .from(transactions)
        .where(eq(transactions.serviceOrderId, order.id))
        .limit(1);

      if (!existing) {
        await db.insert(transactions).values({
          shopId: ctx.shopId,
          date: new Date(),
          description: `O.S. #${order.orderNumber}`,
          category: "Serviço",
          type: "income",
          amount: order.totalAmount,
          status: "paid",
          serviceOrderId: order.id,
        });
      }
    }

    revalidatePath("/orders");
    revalidatePath(`/orders/${parsedInput.id}`);
    revalidatePath("/finance");
    revalidatePath("/analytics");
  });

export const deleteOrderAction = authActionClient
  .schema(z.object({ id: z.uuid() }))
  .action(async ({ parsedInput, ctx }) => {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select({ id: serviceOrders.id })
        .from(serviceOrders)
        .where(
          and(
            eq(serviceOrders.id, parsedInput.id),
            inShop(serviceOrders.shopId, ctx.shopId),
          ),
        );
      if (!order) throw new ActionError("O.S. não encontrada.");

      // D-05: SELECT before DELETE — cascade removes items after serviceOrders delete
      const items = await tx
        .select()
        .from(serviceOrderItems)
        .where(eq(serviceOrderItems.serviceOrderId, parsedInput.id));

      const partItemsToRestore = items.filter(
        // A peça recusada pelo cliente já voltou ao estoque
        (i) =>
          i.itemType === "part" &&
          i.serviceId != null &&
          itemStatus(i) !== "declined",
      );
      for (const item of partItemsToRestore) {
        await tx
          .update(services)
          .set({
            stockQuantity: sql`${services.stockQuantity} + ${item.quantity}`,
          })
          .where(eq(services.id, item.serviceId!));
      }

      // Delete order — FK cascade removes serviceOrderItems
      await tx
        .delete(serviceOrders)
        .where(eq(serviceOrders.id, parsedInput.id));
    });

    revalidatePath("/orders");
    revalidatePath("/inventory");
    revalidatePath("/inventory/alerts");
  });

export const getOrderDetailAction = authActionClient
  .schema(z.object({ id: z.uuid() }))
  .action(async ({ parsedInput }) => {
    const { getShopOrderById } = await import("@/_data-access/orders");
    return getShopOrderById(parsedInput.id);
  });

export const approveOrderItemAction = authActionClient
  .schema(
    z.object({
      itemId: z.uuid(),
      approved: z.boolean(),
      orderId: z.uuid(),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const [order] = await db
      .select({ id: serviceOrders.id })
      .from(serviceOrders)
      .where(
        and(
          eq(serviceOrders.id, parsedInput.orderId),
          inShop(serviceOrders.shopId, ctx.shopId),
        ),
      );
    if (!order) throw new ActionError("O.S. não encontrada.");

    await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(serviceOrderItems)
        .where(
          and(
            eq(serviceOrderItems.id, parsedInput.itemId),
            eq(serviceOrderItems.serviceOrderId, order.id),
          ),
        )
        .for("update");
      if (!item) throw new ActionError("Item não encontrado.");

      // Reabrir um item recusado tira a peça do estoque de novo
      if (
        itemStatus(item) === "declined" &&
        item.itemType === "part" &&
        item.serviceId
      ) {
        const taken = await tx
          .update(services)
          .set({
            stockQuantity: sql`${services.stockQuantity} - ${item.quantity}`,
          })
          .where(
            and(
              eq(services.id, item.serviceId),
              gte(services.stockQuantity, item.quantity),
            ),
          )
          .returning({ id: services.id });
        if (taken.length === 0) {
          throw new ActionError(
            `Estoque insuficiente para "${item.description}".`,
          );
        }
      }

      await tx
        .update(serviceOrderItems)
        .set({ approved: parsedInput.approved, clientDecidedAt: null })
        .where(eq(serviceOrderItems.id, item.id));
    });

    const items = await db
      .select()
      .from(serviceOrderItems)
      .where(
        and(
          eq(serviceOrderItems.serviceOrderId, parsedInput.orderId),
          eq(serviceOrderItems.approved, true),
        ),
      );

    const newTotal = items.reduce(
      (s, i) => s + i.quantity * Number(i.unitPrice),
      0,
    );

    await db
      .update(serviceOrders)
      .set({ totalAmount: String(newTotal), updatedAt: new Date() })
      .where(eq(serviceOrders.id, parsedInput.orderId));

    revalidatePath(`/orders/${parsedInput.orderId}/budget`);
    revalidatePath(`/orders/${parsedInput.orderId}`);
  });

export const addOrderItemAction = authActionClient
  .schema(
    z.object({
      orderId: z.uuid(),
      itemType: z.enum(["part", "labor"]),
      serviceId: z.uuid().optional(),
      description: z.string().min(2, "A descrição é obrigatória"),
      quantity: z.coerce.number().min(1),
      unitPrice: z.coerce.number().min(0),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select({
          id: serviceOrders.id,
          status: serviceOrders.status,
          totalAmount: serviceOrders.totalAmount,
        })
        .from(serviceOrders)
        .where(
          and(
            eq(serviceOrders.id, parsedInput.orderId),
            inShop(serviceOrders.shopId, ctx.shopId),
          ),
        );

      if (!order) throw new ActionError("O.S. não encontrada.");

      // Check stock if part
      if (parsedInput.itemType === "part" && parsedInput.serviceId) {
        const [part] = await tx
          .select({ stock: services.stockQuantity })
          .from(services)
          .where(
            and(
              eq(services.id, parsedInput.serviceId),
              inShop(services.shopId, ctx.shopId),
            ),
          );

        if (!part) throw new ActionError("Peça não encontrada.");
        if (part.stock < parsedInput.quantity) {
          throw new ActionError(
            "Estoque insuficiente para a quantidade solicitada.",
          );
        }

        // Baixa sempre, como na criação da O.S.: a exclusão devolve todos os itens
        await tx
          .update(services)
          .set({
            stockQuantity: sql`${services.stockQuantity} - ${parsedInput.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(services.id, parsedInput.serviceId));
      }

      await tx.insert(serviceOrderItems).values({
        serviceOrderId: parsedInput.orderId,
        itemType: parsedInput.itemType,
        serviceId: parsedInput.serviceId,
        description: parsedInput.description,
        quantity: parsedInput.quantity,
        unitPrice: String(parsedInput.unitPrice),
        approved: false, // Default to false so client can approve in budget
      });

      // We do NOT update order.totalAmount here. It's updated when the item is approved.
      // Wait, getOrderById handles total calculation, actually no, the order has a totalAmount field.
      // The totalAmount is updated when items are approved. Let's just re-calculate it based on approved items?
      // For now, leave it alone since it's not approved yet.
    });

    revalidatePath(`/orders/${parsedInput.orderId}`);
    revalidatePath(`/orders/${parsedInput.orderId}/budget`);
    revalidatePath("/inventory");
  });
