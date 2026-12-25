import "server-only";

import { and, count, eq, sql } from "drizzle-orm";

import { db } from "@/_db";
import { serviceOrders, services, transactions, user } from "@/_db/schema";
import { EMPTY_FIGURES, type ShopOverview } from "@/_helpers/overview";
import { getSession } from "@/_lib/session";

import { listShops } from "./shops";

/**
 * Única consulta do painel que cruza oficinas, por isso confere aqui mesmo se
 * é o admin. As regras de receita e despesa são as de `getFinanceMetrics`.
 */
export async function getShopsOverview(days: number): Promise<ShopOverview[]> {
  const session = await getSession();
  if (session?.user.role !== "admin") return [];

  const inPeriod = sql`${transactions.date} >= current_date - ${days}::int`;
  const sumWhen = (condition: ReturnType<typeof sql>) =>
    sql<string>`coalesce(sum(${transactions.amount}) filter (where ${condition}), 0)`;

  const [shops, money, orders, customers, stock] = await Promise.all([
    listShops(),
    db
      .select({
        shopId: transactions.shopId,
        revenue: sumWhen(
          sql`${transactions.type} = 'income' and ${transactions.status} = 'paid' and ${inPeriod}`,
        ),
        expenses: sumWhen(
          sql`${transactions.type} = 'expense' and ${transactions.status} = 'paid' and ${inPeriod}`,
        ),
        receivable: sumWhen(
          sql`${transactions.type} = 'income' and ${transactions.status} = 'pending'`,
        ),
        payable: sumWhen(
          sql`${transactions.type} = 'expense' and ${transactions.status} <> 'paid'`,
        ),
      })
      .from(transactions)
      .groupBy(transactions.shopId),
    db
      .select({
        shopId: serviceOrders.shopId,
        open: sql<string>`count(*) filter (where ${serviceOrders.status} <> 'completed')`,
        late: sql<string>`count(*) filter (where ${serviceOrders.status} = 'delayed')`,
      })
      .from(serviceOrders)
      .groupBy(serviceOrders.shopId),
    db
      .select({ shopId: user.shopId, total: count() })
      .from(user)
      .where(eq(user.role, "customer"))
      .groupBy(user.shopId),
    db
      .select({ shopId: services.shopId, total: count() })
      .from(services)
      .where(
        and(
          eq(services.type, "part"),
          sql`${services.stockQuantity} <= ${services.minStock}`,
        ),
      )
      .groupBy(services.shopId),
  ]);

  return shops.map(({ id, name, isDefault }) => {
    const m = money.find((row) => row.shopId === id);
    const o = orders.find((row) => row.shopId === id);
    return {
      ...EMPTY_FIGURES,
      id,
      name,
      isDefault,
      revenue: Number(m?.revenue ?? 0),
      expenses: Number(m?.expenses ?? 0),
      receivable: Number(m?.receivable ?? 0),
      payable: Number(m?.payable ?? 0),
      openOrders: Number(o?.open ?? 0),
      lateOrders: Number(o?.late ?? 0),
      customers: customers.find((row) => row.shopId === id)?.total ?? 0,
      lowStock: stock.find((row) => row.shopId === id)?.total ?? 0,
    };
  });
}
