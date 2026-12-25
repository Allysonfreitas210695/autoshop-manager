import "server-only";

import { addDays, startOfDay } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { and, count, desc, eq, sql } from "drizzle-orm";

import { getShopScope, inShop } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import {
  appointments,
  serviceOrderItems,
  serviceOrders,
  serviceOrderStatus,
  services,
  vehicles,
} from "@/_db/schema";
import { user } from "@/_db/schema/auth";
import { BR_TIME_ZONE } from "@/_helpers/format";

export type DashboardMetrics = {
  openOrders: number;
  readyVehicles: number;
  todayAppointments: number;
};

export type StatusDistribution = {
  status: (typeof serviceOrderStatus.enumValues)[number];
  count: number;
};

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const shopId = await getShopScope();
  const [openResult] = await db
    .select({ count: count() })
    .from(serviceOrders)
    .where(
      and(
        inShop(serviceOrders.shopId, shopId),
        sql`${serviceOrders.status} in ('pending', 'in_progress', 'delayed')`,
      ),
    );

  const [readyResult] = await db
    .select({ count: count() })
    .from(serviceOrders)
    .where(
      and(
        inShop(serviceOrders.shopId, shopId),
        eq(serviceOrders.status, "completed"),
      ),
    );

  // "Hoje" no fuso do Brasil: o servidor roda em UTC
  const today = fromZonedTime(
    startOfDay(toZonedTime(new Date(), BR_TIME_ZONE)),
    BR_TIME_ZONE,
  );
  const tomorrow = addDays(today, 1);

  const [aptResult] = await db
    .select({ count: count() })
    .from(appointments)
    .where(
      and(
        inShop(appointments.shopId, shopId),
        sql`${appointments.scheduledAt} >= ${today} and ${appointments.scheduledAt} < ${tomorrow}`,
      ),
    );

  return {
    openOrders: openResult?.count ?? 0,
    readyVehicles: readyResult?.count ?? 0,
    todayAppointments: aptResult?.count ?? 0,
  };
}

export async function getStatusDistribution(): Promise<StatusDistribution[]> {
  const shopId = await getShopScope();
  const rows = await db
    .select({
      status: serviceOrders.status,
      count: count(),
    })
    .from(serviceOrders)
    .where(inShop(serviceOrders.shopId, shopId))
    .groupBy(serviceOrders.status);

  return rows.map((r) => ({ status: r.status, count: r.count }));
}

export type Notification = {
  id: string;
  title: string;
  description: string;
  type: "critical_stock" | "completed_order" | "budget_answer";
  time: string;
};

export async function getNotifications(): Promise<Notification[]> {
  const shopId = await getShopScope();
  const notifications: Notification[] = [];

  // Peças com estoque crítico (stockQuantity < minStock e minStock > 0)
  const criticalParts = await db
    .select({
      id: services.id,
      name: services.name,
      stockQuantity: services.stockQuantity,
      minStock: services.minStock,
    })
    .from(services)
    .where(
      and(
        inShop(services.shopId, shopId),
        sql`${services.type} = 'part' and ${services.minStock} > 0 and ${services.stockQuantity} < ${services.minStock}`,
      ),
    )
    .limit(5);

  if (criticalParts.length > 0) {
    notifications.push({
      id: "stock-critical",
      title: "Estoque crítico",
      description: `${criticalParts.length} ${criticalParts.length === 1 ? "peça abaixo" : "peças abaixo"} do estoque mínimo`,
      type: "critical_stock",
      time: "Agora",
    });
  }

  // O.S. concluídas nas últimas 24h — com JOIN em vehicles para evitar N+1
  const yesterday = new Date();
  yesterday.setHours(yesterday.getHours() - 24);

  const answers = await db
    .select({
      id: serviceOrders.id,
      orderNumber: serviceOrders.orderNumber,
      approved: sql<number>`count(*) filter (where ${serviceOrderItems.approved})::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(serviceOrderItems)
    .innerJoin(
      serviceOrders,
      eq(serviceOrders.id, serviceOrderItems.serviceOrderId),
    )
    .where(
      and(
        inShop(serviceOrders.shopId, shopId),
        sql`${serviceOrderItems.clientDecidedAt} >= ${yesterday}`,
      ),
    )
    .groupBy(serviceOrders.id)
    .orderBy(desc(sql`max(${serviceOrderItems.clientDecidedAt})`))
    .limit(5);

  for (const answer of answers) {
    notifications.push({
      id: `budget-${answer.id}`,
      title: `Orçamento da O.S. #${answer.orderNumber} respondido`,
      description: `O cliente aprovou ${answer.approved} de ${answer.total} ${answer.total === 1 ? "item" : "itens"}`,
      type: "budget_answer",
      time: "Últimas 24h",
    });
  }

  const recentCompleted = await db
    .select({
      id: serviceOrders.id,
      orderNumber: serviceOrders.orderNumber,
      updatedAt: serviceOrders.updatedAt,
      vehiclePlate: vehicles.plate,
      vehicleMake: vehicles.make,
      vehicleModel: vehicles.model,
    })
    .from(serviceOrders)
    .leftJoin(vehicles, eq(vehicles.id, serviceOrders.vehicleId))
    .where(
      and(
        inShop(serviceOrders.shopId, shopId),
        sql`${serviceOrders.status} = 'completed' and ${serviceOrders.updatedAt} >= ${yesterday}`,
      ),
    )
    .orderBy(desc(serviceOrders.updatedAt))
    .limit(3);

  for (const order of recentCompleted) {
    const diffMs = Date.now() - order.updatedAt.getTime();
    const diffH = Math.floor(diffMs / 3600000);
    const timeStr = diffH < 1 ? "Há pouco" : `${diffH}h atrás`;

    notifications.push({
      id: `completed-${order.id}`,
      title: `O.S. #${order.orderNumber} concluída`,
      description:
        order.vehicleMake && order.vehicleModel
          ? `${order.vehicleMake} ${order.vehicleModel} · ${order.vehiclePlate}`
          : "Veículo não identificado",
      type: "completed_order",
      time: timeStr,
    });
  }

  return notifications;
}

export type UpcomingDelivery = {
  id: string;
  plate: string;
  customer: string | null;
  vehicle: string;
  dueAt: Date | null;
  status: (typeof serviceOrderStatus.enumValues)[number];
};

export async function getUpcomingDeliveries(
  limit = 4,
): Promise<UpcomingDelivery[]> {
  const shopId = await getShopScope();
  const rows = await db
    .select({
      id: serviceOrders.id,
      status: serviceOrders.status,
      dueAt: serviceOrders.dueAt,
      customerName: user.name,
      vehiclePlate: vehicles.plate,
      vehicleMake: vehicles.make,
      vehicleModel: vehicles.model,
    })
    .from(serviceOrders)
    .leftJoin(vehicles, eq(vehicles.id, serviceOrders.vehicleId))
    .leftJoin(user, eq(user.id, serviceOrders.customerId))
    .where(
      and(
        inShop(serviceOrders.shopId, shopId),
        sql`${serviceOrders.status} != 'completed'`,
      ),
    )
    .orderBy(serviceOrders.dueAt)
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    plate: row.vehiclePlate ?? "—",
    vehicle:
      row.vehicleMake && row.vehicleModel
        ? `${row.vehicleMake} ${row.vehicleModel}`
        : "—",
    customer: row.customerName ?? null,
    dueAt: row.dueAt,
    status: row.status,
  }));
}
