"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button } from "@/_components/ui/button";
import { DataTable, type DataTableColumn } from "@/_components/ui/data-table";
import { Pagination } from "@/_components/ui/pagination";
import type { ListOrdersResult, OrderRow } from "@/_data-access/orders";
import type { ShopOption } from "@/_data-access/shops";
import { formatCurrency, formatDateTime } from "@/_helpers/format";
import { useUpdateOrderStatus } from "@/_hooks/use-update-order-status";

import { NewOrderDrawer } from "../new-order-drawer";
import { OrderDetailPanel } from "./OrderDetailPanel";

type OrderStatus = OrderRow["status"];

const STATUS_OPTIONS: { label: string; value: OrderStatus }[] = [
  { label: "Pendente", value: "pending" },
  { label: "Em Progresso", value: "in_progress" },
  { label: "Concluído", value: "completed" },
  { label: "Atrasado", value: "delayed" },
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "border-status-pending bg-status-pending/20",
  in_progress: "border-status-progress/60 bg-status-progress/20",
  completed: "border-status-completed/60 bg-status-completed/20",
  delayed: "border-status-delayed/60 bg-status-delayed/20",
};

function OrderStatusCell({ id, status }: { id: string; status: OrderStatus }) {
  const { execute, optimisticStatus } = useUpdateOrderStatus(id, status);
  return (
    <select
      value={optimisticStatus}
      onChange={(e) => execute({ id, status: e.target.value as OrderStatus })}
      onClick={(e) => e.stopPropagation()}
      aria-label="Status da ordem"
      className={`text-label-md text-on-surface [&>option]:bg-surface-container min-h-9 w-36 rounded-full border px-3 font-mono font-bold ${STATUS_STYLE[optimisticStatus]}`}
    >
      {STATUS_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

const STATUS_FILTER_TABS: { label: string; value: OrderStatus | "all" }[] = [
  { label: "Todas", value: "all" },
  { label: "Pendente", value: "pending" },
  { label: "Em Progresso", value: "in_progress" },
  { label: "Concluído", value: "completed" },
  { label: "Atrasado", value: "delayed" },
];

const columns: DataTableColumn<OrderRow>[] = [
  {
    id: "orderNumber",
    header: "O.S.",
    cell: (row) => (
      <span className="text-label-md text-secondary font-mono">
        #{row.orderNumber}
      </span>
    ),
  },
  {
    id: "plate",
    header: "Placa",
    className: "hidden sm:table-cell",
    cell: (row) => (
      <span className="text-label-md text-on-surface font-mono tracking-wider uppercase">
        {row.plate}
      </span>
    ),
  },
  {
    id: "customer",
    header: "Cliente / Veículo",
    cell: (row) => (
      <div>
        <p className="text-body-md text-on-surface font-medium">
          {row.customer ?? "—"}
        </p>
        <p className="text-label-sm text-on-surface-variant">{row.vehicle}</p>
      </div>
    ),
  },
  {
    id: "mechanic",
    header: "Mecânico",
    className: "hidden md:table-cell",
    cell: (row) => (
      <span className="text-body-md text-on-surface-variant">
        {row.mechanic ?? "Não atribuído"}
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (row) => <OrderStatusCell id={row.id} status={row.status} />,
  },
  {
    id: "totalAmount",
    header: "Total",
    align: "right",
    className: "hidden sm:table-cell",
    cell: (row) => (
      <span className="text-label-md text-on-surface font-mono font-semibold">
        {formatCurrency(Number(row.totalAmount))}
      </span>
    ),
  },
  {
    id: "updatedAt",
    header: "Atualização",
    align: "right",
    className: "hidden md:table-cell",
    cell: (row) => (
      <span className="text-label-sm text-on-surface-variant font-mono">
        {formatDateTime(row.updatedAt)}
      </span>
    ),
  },
];

type Props = {
  result: ListOrdersResult;
  shops: ShopOption[];
  status?: OrderStatus;
  query: string;
};

export function OrdersClient({ result, shops, status, query }: Props) {
  const { rows: orders, page, pageCount, total, statusCounts } = result;
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeFilter = status ?? "all";
  const [selectedOrder, setSelectedOrder] = useState<OrderRow | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const allCount = Object.values(statusCounts).reduce((s, n) => s + n, 0);

  function openPanel(order: OrderRow) {
    setSelectedOrder(order);
    setPanelOpen(true);
  }

  function navigate(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.push(`/orders?${params.toString()}`);
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-headline-md text-on-surface font-bold">
              Gestão de Ordens de Serviço
            </h1>
            <p className="text-label-md text-on-surface-variant mt-1 font-mono">
              {total} {total === 1 ? "ordem encontrada" : "ordens encontradas"}
              {query && ` para “${query}”`}
            </p>
          </div>
          <NewOrderDrawer shops={shops} />
        </div>

        {query && (
          <Button
            variant="outline"
            className="h-10"
            onClick={() => navigate({ q: null, page: null })}
          >
            Limpar busca
          </Button>
        )}

        <div
          role="tablist"
          aria-label="Filtrar por status"
          className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {STATUS_FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab.value;
            const count =
              tab.value === "all" ? allCount : (statusCounts[tab.value] ?? 0);
            return (
              <button
                key={tab.value}
                role="tab"
                aria-selected={isActive}
                onClick={() =>
                  navigate({
                    status: tab.value === "all" ? null : tab.value,
                    page: null,
                  })
                }
                className={`text-label-sm flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-mono transition-colors ${
                  isActive
                    ? "border-secondary bg-secondary/10 text-secondary"
                    : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-secondary/50 hover:text-on-surface"
                }`}
              >
                {tab.label}
                <span
                  className={`text-label-xs rounded-full px-1.5 py-0.5 font-bold ${
                    isActive
                      ? "bg-secondary text-surface"
                      : "bg-surface-container-highest text-on-surface-variant"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="border-outline-variant overflow-hidden rounded-lg border">
          <DataTable
            columns={columns}
            data={orders}
            getRowId={(row) => row.id}
            onRowClick={openPanel}
            emptyMessage="Nenhuma ordem encontrada para este filtro."
          />
        </div>

        <div className="border-outline-variant flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-label-sm text-on-surface-variant font-mono">
            Exibindo {orders.length} de {total} resultados
          </p>
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={(p) => navigate({ page: String(p) })}
          />
        </div>
      </div>

      <OrderDetailPanel
        order={selectedOrder}
        open={panelOpen}
        onOpenChange={setPanelOpen}
      />
    </>
  );
}
