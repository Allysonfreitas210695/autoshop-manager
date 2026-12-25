import "server-only";

import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";

import { getShopScope, inShop } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import {
  serviceOrderItems,
  serviceOrders,
  serviceOrderStatus,
  user,
  vehicles,
} from "@/_db/schema";
import { isUuid } from "@/_helpers/format";

export type OrderRow = {
  id: string;
  orderNumber: number;
  plate: string;
  customer: string | null;
  vehicle: string;
  mechanic: string | null;
  status: (typeof serviceOrderStatus.enumValues)[number];
  totalAmount: string;
  updatedAt: Date;
};

export type OrderDetail = {
  id: string;
  shopId: string | null;
  orderNumber: number;
  plate: string;
  vehicleYear: number | null;
  vehicleColor: string | null;
  vehicle: string;
  mileage: number | null;
  customer: string | null;
  customerCpf: string | null;
  customerPhone: string | null;
  mechanic: string | null;
  status: (typeof serviceOrderStatus.enumValues)[number];
  clientReport: string | null;
  diagnosis: string | null;
  description: string | null;
  serviceType: string | null;
  priority: string;
  totalAmount: string;
  openedAt: Date;
  dueAt: Date | null;
  closedAt: Date | null;
  items: {
    id: string;
    description: string;
    itemType: "part" | "labor";
    quantity: number;
    unitPrice: string;
    approved: boolean;
    clientDecidedAt: Date | null;
  }[];
};

export type ListOrdersResult = {
  rows: OrderRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  statusCounts: Partial<Record<OrderRow["status"], number>>;
};

export async function listOrders(
  status?: (typeof serviceOrderStatus.enumValues)[number],
  page = 1,
  pageSize = 20,
  query = "",
): Promise<ListOrdersResult> {
  const shopId = await getShopScope();
  const customerAlias = user;
  const q = query.trim();
  const pattern = `%${q}%`;
  const plate = q.replace(/[^a-zA-Z0-9]/g, "");
  const number = /^#?\d{1,9}$/.test(q) ? Number(q.replace("#", "")) : null;
  const matches = q
    ? or(
        ilike(customerAlias.name, pattern),
        ilike(vehicles.model, pattern),
        plate
          ? sql`replace(${vehicles.plate}, '-', '') ilike ${`%${plate}%`}`
          : undefined,
        number !== null ? eq(serviceOrders.orderNumber, number) : undefined,
      )
    : undefined;
  const search = and(inShop(serviceOrders.shopId, shopId), matches);
  const where = and(
    search,
    status ? eq(serviceOrders.status, status) : undefined,
  );

  // As abas contam todas as ordens da busca, não só a página atual
  const countRows = await db
    .select({ status: serviceOrders.status, total: count() })
    .from(serviceOrders)
    .leftJoin(vehicles, eq(serviceOrders.vehicleId, vehicles.id))
    .leftJoin(customerAlias, eq(serviceOrders.customerId, customerAlias.id))
    .where(search)
    .groupBy(serviceOrders.status);
  const statusCounts: ListOrdersResult["statusCounts"] = Object.fromEntries(
    countRows.map((r) => [r.status, r.total]),
  );
  const total = status
    ? (statusCounts[status] ?? 0)
    : countRows.reduce((sum, r) => sum + r.total, 0);

  const offset = (page - 1) * pageSize;

  const rawRows = await db
    .select({
      id: serviceOrders.id,
      orderNumber: serviceOrders.orderNumber,
      status: serviceOrders.status,
      totalAmount: serviceOrders.totalAmount,
      updatedAt: serviceOrders.updatedAt,
      plate: vehicles.plate,
      make: vehicles.make,
      model: vehicles.model,
      customerName: customerAlias.name,
      mechanicId: serviceOrders.mechanicId,
    })
    .from(serviceOrders)
    .leftJoin(vehicles, eq(serviceOrders.vehicleId, vehicles.id))
    .leftJoin(customerAlias, eq(serviceOrders.customerId, customerAlias.id))
    .where(where)
    .orderBy(desc(serviceOrders.openedAt))
    .limit(pageSize)
    .offset(offset);

  // Fetch mechanic names for rows that have a mechanicId
  const mechanicIds = [
    ...new Set(rawRows.map((r) => r.mechanicId).filter(Boolean) as string[]),
  ];
  let mechanicMap: Record<string, string> = {};
  if (mechanicIds.length > 0) {
    const { inArray } = await import("drizzle-orm");
    const mechanics = await db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(inArray(user.id, mechanicIds));
    mechanicMap = Object.fromEntries(mechanics.map((m) => [m.id, m.name]));
  }

  const rows: OrderRow[] = rawRows.map((r) => ({
    id: r.id,
    orderNumber: r.orderNumber,
    plate: r.plate ?? "—",
    customer: r.customerName ?? null,
    vehicle: r.make && r.model ? `${r.make} ${r.model}` : "—",
    mechanic: r.mechanicId ? (mechanicMap[r.mechanicId] ?? null) : null,
    status: r.status,
    totalAmount: r.totalAmount,
    updatedAt: r.updatedAt,
  }));

  return {
    rows,
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    statusCounts,
  };
}

/** Para o painel: só ordens da oficina atual. */
export async function getShopOrderById(
  id: string,
): Promise<OrderDetail | null> {
  const [order, shopId] = await Promise.all([getOrderById(id), getShopScope()]);
  return order && order.shopId === shopId ? order : null;
}

/** Sem filtro de oficina: só para o rastreamento público, aberto pelo link. */
export async function getOrderById(id: string): Promise<OrderDetail | null> {
  if (!isUuid(id)) return null;

  const [order] = await db
    .select()
    .from(serviceOrders)
    .where(eq(serviceOrders.id, id))
    .limit(1);

  if (!order) return null;

  const { user, vehicles } = await import("@/_db/schema");

  const [vehicle] = order.vehicleId
    ? await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, order.vehicleId))
        .limit(1)
    : [null];

  const [customer] = order.customerId
    ? await db
        .select({ name: user.name, cpf: user.cpf, phone: user.phone })
        .from(user)
        .where(eq(user.id, order.customerId))
        .limit(1)
    : [null];

  const [mechanic] = order.mechanicId
    ? await db
        .select({ name: user.name })
        .from(user)
        .where(eq(user.id, order.mechanicId))
        .limit(1)
    : [null];

  const items = await db
    .select()
    .from(serviceOrderItems)
    .where(eq(serviceOrderItems.serviceOrderId, id));

  return {
    id: order.id,
    shopId: order.shopId,
    orderNumber: order.orderNumber,
    plate: vehicle?.plate ?? "—",
    vehicleYear: vehicle?.year ?? null,
    vehicleColor: vehicle?.color ?? null,
    vehicle: vehicle ? `${vehicle.make} ${vehicle.model}` : "—",
    mileage: vehicle?.mileage ?? null,
    customer: customer?.name ?? null,
    customerCpf: customer?.cpf ?? null,
    customerPhone: customer?.phone ?? null,
    mechanic: mechanic?.name ?? null,
    status: order.status,
    clientReport: order.clientReport,
    diagnosis: order.diagnosis,
    description: order.description,
    serviceType: order.serviceType,
    priority: order.priority,
    totalAmount: order.totalAmount,
    openedAt: order.openedAt,
    dueAt: order.dueAt,
    closedAt: order.closedAt,
    items: items.map((i) => ({
      id: i.id,
      description: i.description,
      itemType: i.itemType,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      approved: i.approved,
      clientDecidedAt: i.clientDecidedAt,
    })),
  };
}

export async function getDashboardOrders(): Promise<OrderRow[]> {
  const result = await listOrders(undefined, 1, 10);
  return result.rows;
}

export async function getOrdersByCustomer(customerId: string) {
  const shopId = await getShopScope();
  return db
    .select({
      id: serviceOrders.id,
      orderNumber: serviceOrders.orderNumber,
      status: serviceOrders.status,
      totalAmount: serviceOrders.totalAmount,
      openedAt: serviceOrders.openedAt,
      description: serviceOrders.description,
    })
    .from(serviceOrders)
    .where(
      and(
        inShop(serviceOrders.shopId, shopId),
        eq(serviceOrders.customerId, customerId),
      ),
    )
    .orderBy(desc(serviceOrders.openedAt));
}
