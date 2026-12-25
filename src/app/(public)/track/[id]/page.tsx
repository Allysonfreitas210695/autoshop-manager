import {
  AlertTriangle,
  Calendar,
  Car,
  Clock,
  FileText,
  User,
  Wrench,
} from "lucide-react";
import { notFound } from "next/navigation";

import { ServiceTimeline } from "@/_components/ui/service-timeline";
import { getOrderById } from "@/_data-access/orders";
import { getShop } from "@/_data-access/shops";
import type { serviceOrderStatus } from "@/_db/schema";
import { itemStatus } from "@/_helpers/budget";
import { formatCurrency, formatLongDate } from "@/_helpers/format";

import { TrackQrCode } from "./_components/TrackQrCode";

type OrderStatus = (typeof serviceOrderStatus.enumValues)[number];

import { BudgetResponse } from "./_components/BudgetResponse";

type Props = { params: Promise<{ id: string }> };

const statusLabel: Record<OrderStatus, string> = {
  pending: "Aguardando",
  in_progress: "Em Execução",
  completed: "Concluído",
  delayed: "Atrasado",
};

const statusStyle: Record<OrderStatus, string> = {
  pending:
    "bg-status-pending/20 text-on-surface-variant border-status-pending/30",
  in_progress: "bg-secondary/20 text-secondary border-secondary/30",
  completed:
    "bg-status-completed/20 text-status-completed border-status-completed/30",
  delayed: "bg-tertiary/20 text-tertiary border-tertiary/30",
};

function getTimelineNodes(status: OrderStatus) {
  const steps: {
    id: string;
    title: string;
    subtitle: string;
    state: "done" | "active" | "upcoming";
  }[] = [
    {
      id: "entry",
      title: "Recebido",
      subtitle: "O.S. aberta",
      state: "upcoming",
    },
    {
      id: "diag",
      title: "Diagnóstico",
      subtitle: "Avaliação técnica",
      state: "upcoming",
    },
    {
      id: "exec",
      title: "Execução",
      subtitle: "Serviço em andamento",
      state: "upcoming",
    },
    {
      id: "done",
      title: "Concluído",
      subtitle: "Pronto para retirada",
      state: "upcoming",
    },
  ];

  if (status === "pending") {
    steps[0].state = "active";
  } else if (status === "in_progress") {
    steps[0].state = "done";
    steps[1].state = "done";
    steps[2].state = "active";
  } else if (status === "delayed") {
    steps[0].state = "done";
    steps[1].state = "done";
    steps[2].state = "active";
  } else if (status === "completed") {
    steps[0].state = "done";
    steps[1].state = "done";
    steps[2].state = "done";
    steps[3].state = "done";
  }

  return steps;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) return { title: "Ordem não encontrada" };
  return {
    title: `Rastreamento · O.S. #${order.orderNumber}`,
    description: `Acompanhe o status do seu veículo ${order.vehicle} na Precision Auto.`,
    robots: { index: false, follow: false },
  };
}

export default async function TrackPage({ params }: Props) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();
  const shop = await getShop(order.shopId);

  const timelineNodes = getTimelineNodes(order.status);
  const approvedItems = order.items.filter((i) => i.approved);
  const pendingItems = order.items.filter((i) => itemStatus(i) === "pending");
  const declinedItems = order.items.filter((i) => itemStatus(i) === "declined");
  const approvedTotal = approvedItems.reduce(
    (s, i) => s + i.quantity * Number(i.unitPrice),
    0,
  );

  const entryDateFormatted = formatLongDate(order.openedAt);

  const deliveryDateFormatted = order.dueAt
    ? formatLongDate(order.dueAt)
    : "A definir";

  return (
    <div className="space-y-6">
      {/* O.S. Header */}
      <div className="bg-surface-container border-outline-variant/30 rounded-2xl border p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="text-secondary size-5" />
              <h1 className="text-label-lg text-on-surface font-mono font-bold tracking-wider uppercase">
                O.S. #{order.orderNumber}
              </h1>
            </div>
            <p className="text-label-sm text-on-surface-variant mt-1 font-mono">
              Entrada em {entryDateFormatted}
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 font-mono text-xs font-bold tracking-wider uppercase ${statusStyle[order.status]}`}
          >
            {statusLabel[order.status]}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <User className="text-secondary mt-0.5 size-4 shrink-0" />
            <div>
              <p className="text-label-xs text-on-surface-variant font-mono tracking-wider uppercase">
                Cliente
              </p>
              <p className="text-body-md text-on-surface font-medium">
                {order.customer ?? "Não informado"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Car className="text-secondary mt-0.5 size-4 shrink-0" />
            <div>
              <p className="text-label-xs text-on-surface-variant font-mono tracking-wider uppercase">
                Veículo
              </p>
              <p className="text-body-md text-on-surface font-medium">
                {order.vehicle} · {order.plate}
              </p>
              <p className="text-label-sm text-on-surface-variant font-mono">
                {[order.vehicleYear, order.vehicleColor]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Wrench className="text-secondary mt-0.5 size-4 shrink-0" />
            <div>
              <p className="text-label-xs text-on-surface-variant font-mono tracking-wider uppercase">
                Mecânico Responsável
              </p>
              <p className="text-body-md text-on-surface font-medium">
                {order.mechanic ?? "A definir"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="text-secondary mt-0.5 size-4 shrink-0" />
            <div>
              <p className="text-label-xs text-on-surface-variant font-mono tracking-wider uppercase">
                Previsão de Entrega
              </p>
              <p className="text-body-md text-on-surface font-medium">
                {deliveryDateFormatted}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-surface-container border-outline-variant/30 rounded-2xl border p-6">
        <h2 className="text-label-sm text-on-surface-variant mb-4 font-mono tracking-wider uppercase">
          Progresso do Serviço
        </h2>
        <ServiceTimeline nodes={timelineNodes} orientation="vertical" />
      </div>

      {/* Pending budget approval */}
      {pendingItems.length > 0 && order.status !== "completed" && (
        <div className="border-tertiary/30 bg-tertiary/5 rounded-2xl border p-6">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="text-tertiary size-5" />
            <h2 className="text-label-sm text-tertiary font-mono font-bold tracking-wider uppercase">
              Orçamento para aprovar
            </h2>
          </div>
          <BudgetResponse
            key={pendingItems.map((i) => i.id).join()}
            orderId={order.id}
            items={pendingItems.map((i) => ({
              id: i.id,
              description: i.description,
              quantity: i.quantity,
              total: i.quantity * Number(i.unitPrice),
            }))}
            approvedTotal={approvedTotal}
          />
          {shop?.phone && (
            <a
              href={`tel:${shop.phone.replace(/\D/g, "")}`}
              className="text-body-sm text-secondary mt-3 inline-flex min-h-11 items-center underline"
            >
              Tirar dúvidas: {shop.phone}
            </a>
          )}
        </div>
      )}

      {declinedItems.length > 0 && (
        <div className="border-outline-variant/30 rounded-2xl border p-6">
          <h2 className="text-title-sm text-on-surface">Itens recusados</h2>
          <ul className="text-body-sm text-on-surface-variant mt-2 space-y-1">
            {declinedItems.map((item) => (
              <li key={item.id}>{item.description}</li>
            ))}
          </ul>
          <p className="text-body-sm text-on-surface-variant mt-3">
            Mudou de ideia? Fale com a oficina.
          </p>
        </div>
      )}

      {/* Service details */}
      <div className="bg-surface-container border-outline-variant/30 rounded-2xl border p-6">
        <h2 className="text-label-sm text-on-surface-variant mb-4 font-mono tracking-wider uppercase">
          Relato e Diagnóstico
        </h2>
        <div className="space-y-4">
          <div>
            <p className="text-label-xs text-on-surface-variant mb-1 font-mono tracking-wider uppercase">
              Relato do Cliente
            </p>
            <p className="text-body-sm text-on-surface">
              {order.clientReport ?? "Não informado"}
            </p>
          </div>
          {order.diagnosis && (
            <div>
              <p className="text-label-xs text-on-surface-variant mb-1 font-mono tracking-wider uppercase">
                Diagnóstico Técnico
              </p>
              <p className="text-body-sm text-on-surface">{order.diagnosis}</p>
            </div>
          )}
        </div>
      </div>

      {/* Approved items */}
      <div className="bg-surface-container border-outline-variant/30 rounded-2xl border p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-label-sm text-on-surface-variant font-mono tracking-wider uppercase">
            Itens Aprovados
          </h2>
          <span className="text-label-sm text-secondary font-mono font-bold">
            {formatCurrency(approvedTotal)}
          </span>
        </div>

        {approvedItems.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant py-4 text-center">
            Nenhum item aprovado ainda.
          </p>
        ) : (
          <div className="divide-outline-variant/20 divide-y">
            {approvedItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm text-on-surface truncate">
                    {item.description}
                  </p>
                  <p className="text-label-xs text-on-surface-variant font-mono">
                    {item.itemType === "part" ? "Peça" : "Mão de obra"} · Qtd:{" "}
                    {item.quantity}
                  </p>
                </div>
                <span className="text-body-sm text-on-surface shrink-0 font-mono font-medium">
                  {formatCurrency(item.quantity * Number(item.unitPrice))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR code / info box */}
      <div className="border-outline-variant/30 rounded-2xl border p-6 text-center">
        <TrackQrCode orderId={order.id} />
        <p className="text-label-sm text-on-surface-variant font-mono">
          Código da O.S.:{" "}
          <span className="text-on-surface font-bold">
            #{order.orderNumber}
          </span>
        </p>
        {shop && (
          <div className="text-body-sm text-on-surface-variant mt-4 space-y-1">
            <p className="text-on-surface font-bold">{shop.name}</p>
            {shop.hours && (
              <p className="flex items-center justify-center gap-1.5">
                <Clock className="text-secondary size-3.5" />
                {shop.hours}
              </p>
            )}
            {shop.phone && <p>{shop.phone}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
