import { listOrders, type OrderRow } from "@/_data-access/orders";
import { listShopOptions } from "@/_data-access/shops";

import { OrdersClient } from "./_components/OrdersClient";

export const metadata = { title: "Ordens de Serviço" };

type Props = {
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
};

const STATUSES: OrderRow["status"][] = [
  "pending",
  "in_progress",
  "completed",
  "delayed",
];

export default async function OrdersPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const status = STATUSES.find((s) => s === sp.status);
  const [result, shops] = await Promise.all([
    listOrders(status, page, 20, sp.q ?? ""),
    listShopOptions(),
  ]);
  return (
    <OrdersClient
      result={result}
      shops={shops}
      status={status}
      query={sp.q ?? ""}
    />
  );
}
