"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { belongToShop, inShop } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import { appointments } from "@/_db/schema";
import { ActionError, authActionClient } from "@/_lib/safe-action";

export const createAppointmentAction = authActionClient
  .schema(
    z.object({
      customerId: z.string().min(1).optional(),
      vehicleId: z.uuid().optional(),
      mechanicId: z.string().optional(),
      scheduledAt: z.string().datetime(),
      serviceType: z.string().optional(),
      duration: z.number().int().min(1).optional(),
      notes: z.string().optional(),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    if (!(await belongToShop(ctx.shopId, parsedInput))) {
      throw new ActionError("Cliente, veículo ou mecânico de outra oficina.");
    }

    const [apt] = await db
      .insert(appointments)
      .values({
        shopId: ctx.shopId,
        customerId: parsedInput.customerId ?? null,
        vehicleId: parsedInput.vehicleId ?? null,
        mechanicId: parsedInput.mechanicId ?? null,
        scheduledAt: new Date(parsedInput.scheduledAt),
        serviceType: parsedInput.serviceType ?? null,
        duration: parsedInput.duration ?? null,
        notes: parsedInput.notes ?? null,
      })
      .returning({ id: appointments.id });

    revalidatePath("/appointments");
    return { id: apt.id };
  });

export const updateAppointmentAction = authActionClient
  .schema(
    z.object({
      id: z.uuid(),
      customerId: z.string().min(1).optional(),
      vehicleId: z.uuid().optional(),
      mechanicId: z.string().optional(),
      scheduledAt: z.string().datetime(),
      serviceType: z.string().optional(),
      duration: z.number().int().min(1).optional(),
      notes: z.string().optional(),
      status: z
        .enum(["scheduled", "confirmed", "completed", "cancelled"])
        .optional(),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const { id, ...rest } = parsedInput;

    if (!(await belongToShop(ctx.shopId, parsedInput))) {
      throw new ActionError("Cliente, veículo ou mecânico de outra oficina.");
    }

    const existing = await db.query.appointments.findFirst({
      where: and(
        eq(appointments.id, id),
        inShop(appointments.shopId, ctx.shopId),
      ),
    });
    if (!existing) throw new ActionError("Agendamento não encontrado.");
    if (ctx.user.role === "customer" && existing.customerId !== ctx.user.id) {
      throw new ActionError("Não autorizado.");
    }

    const [updated] = await db
      .update(appointments)
      .set({
        ...rest,
        scheduledAt: new Date(rest.scheduledAt),
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, id))
      .returning();

    revalidatePath("/appointments");
    return {
      id: updated.id,
      customerId: updated.customerId,
      vehicleId: updated.vehicleId,
      mechanicId: updated.mechanicId,
      scheduledAt: updated.scheduledAt,
      status: updated.status,
      serviceType: updated.serviceType,
      duration: updated.duration,
      notes: updated.notes,
    };
  });

export const updateAppointmentStatusAction = authActionClient
  .schema(
    z.object({
      id: z.uuid(),
      status: z.enum(["scheduled", "confirmed", "completed", "cancelled"]),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const existing = await db.query.appointments.findFirst({
      where: and(
        eq(appointments.id, parsedInput.id),
        inShop(appointments.shopId, ctx.shopId),
      ),
    });
    if (!existing) throw new ActionError("Agendamento não encontrado.");
    if (ctx.user.role === "customer" && existing.customerId !== ctx.user.id) {
      throw new ActionError("Não autorizado.");
    }

    await db
      .update(appointments)
      .set({ status: parsedInput.status, updatedAt: new Date() })
      .where(eq(appointments.id, parsedInput.id));

    revalidatePath("/appointments");
    return { id: parsedInput.id, status: parsedInput.status };
  });
