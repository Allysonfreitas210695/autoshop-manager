import { getInventoryMetrics, listParts } from "@/_data-access/inventory";

import { InventoryClient } from "./inventory-client";

export const metadata = { title: "Estoque" };

export default async function InventoryPage() {
  const [parts, metrics] = await Promise.all([
    listParts(),
    getInventoryMetrics(),
  ]);
  return <InventoryClient initialParts={parts} metrics={metrics} />;
}
