import Link from "next/link";
import { notFound } from "next/navigation";

import { getShopOrderById } from "@/_data-access/orders";
import { getShop } from "@/_data-access/shops";
import { itemStatus } from "@/_helpers/budget";
import { formatCurrency, formatDate } from "@/_helpers/format";
import { buildPixCode } from "@/_helpers/pix";

import { PrintButton } from "./_components/PrintButton";
import { QrCodePix } from "./_components/QrCodePix";

const PRIORITY_LABELS: Record<string, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  alta: "Alta",
  urgent: "Urgente",
  urgente: "Urgente",
};

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return { title: `Impressão · O.S. ${id}` };
}

export default async function PrintPage({ params }: Props) {
  const { id } = await params;
  const order = await getShopOrderById(id);
  if (!order) notFound();

  // Item sem aprovação do cliente não entra na cobrança
  const approved = order.items.filter((i) => i.approved);
  const pendingCount = order.items.filter(
    (i) => itemStatus(i) === "pending",
  ).length;
  const parts = approved.filter((i) => i.itemType === "part");
  const labor = approved.filter((i) => i.itemType === "labor");
  const subtotalParts = parts.reduce(
    (s, i) => s + i.quantity * Number(i.unitPrice),
    0,
  );
  const subtotalLabor = labor.reduce(
    (s, i) => s + i.quantity * Number(i.unitPrice),
    0,
  );
  const total = subtotalParts + subtotalLabor;

  const shop = await getShop(order.shopId);
  const pixCode =
    shop?.pixKey && total > 0
      ? buildPixCode({
          key: shop.pixKey,
          amount: total,
          name: shop.name,
          city: shop.city ?? "",
        })
      : null;
  const shopLine = [
    shop?.cnpj && `CNPJ: ${shop.cnpj}`,
    shop?.address,
    shop?.city,
  ].filter(Boolean);

  return (
    <>
      {/* Botão de impressão — oculto ao imprimir */}
      <div className="border-outline-variant bg-surface flex justify-end gap-2 border-b px-6 py-3 print:hidden">
        <a
          href={`/orders/${order.id}/budget`}
          className="border-outline-variant bg-surface-container text-label-sm text-on-surface-variant hover:bg-surface-container-highest rounded-md border px-4 py-2 font-mono"
        >
          Ver Orçamento
        </a>
        <PrintButton />
      </div>

      {!shop?.pixKey && (
        <p className="border-tertiary/40 bg-tertiary/10 text-body-md text-on-surface mx-auto my-4 max-w-2xl rounded-lg border p-4 print:hidden">
          {shop
            ? `A oficina ${shop.name} não tem chave PIX, então a O.S. sai sem o QR Code. `
            : "Nenhuma oficina cadastrada: a O.S. sai sem CNPJ, contato e PIX. "}
          <Link href="/shops" className="text-secondary underline">
            Completar cadastro
          </Link>
        </p>
      )}

      {/* Layout de impressão */}
      <div className="mx-auto max-w-2xl space-y-6 bg-white p-8 text-gray-900 print:p-6">
        {/* Cabeçalho da oficina */}
        <div className="flex items-start justify-between border-b border-gray-300 pb-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {(shop?.name ?? "Precision Auto").toUpperCase()}
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Oficina Mecânica Especializada
            </p>
            {shopLine.length > 0 && (
              <p className="text-xs text-gray-600">{shopLine.join(" · ")}</p>
            )}
          </div>
          <div className="text-right">
            <p className="font-mono text-xs tracking-wider text-gray-600 uppercase">
              Ordem de Serviço
            </p>
            <p className="text-2xl font-bold text-gray-800">
              #{order.orderNumber}
            </p>
            <p className="font-mono text-xs text-gray-500">
              Entrada: {formatDate(order.openedAt)}
            </p>
          </div>
        </div>

        {/* Cliente + Veículo */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Cliente
            </p>
            <p className="font-semibold text-gray-800">{order.customer}</p>
            <p className="font-mono text-xs text-gray-500">
              {order.customerCpf}
            </p>
            <p className="font-mono text-xs text-gray-500">
              {order.customerPhone}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Veículo
            </p>
            <p className="font-semibold text-gray-800">{order.vehicle}</p>
            <p className="font-mono text-xs text-gray-500">
              {[order.vehicleYear, order.vehicleColor]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="font-mono text-xs font-bold text-gray-700">
              {order.plate} · {(order.mileage ?? 0).toLocaleString("pt-BR")} km
            </p>
          </div>
        </div>

        {/* Tipo e Mecânico */}
        <div className="grid grid-cols-3 gap-4 rounded-md bg-gray-50 p-3 text-sm">
          <div>
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Tipo
            </p>
            <p className="font-medium text-gray-700">{order.serviceType}</p>
          </div>
          <div>
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Prioridade
            </p>
            <p className="font-medium text-gray-700">
              {PRIORITY_LABELS[order.priority] ?? order.priority}
            </p>
          </div>
          <div>
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Mecânico
            </p>
            <p className="font-medium text-gray-700">{order.mechanic}</p>
          </div>
        </div>

        {/* Relato + Diagnóstico */}
        <div className="space-y-3">
          <div>
            <p className="text-label-xs mb-1 font-mono tracking-wider text-gray-600 uppercase">
              Relato do Cliente
            </p>
            <p className="text-sm text-gray-700">{order.clientReport}</p>
          </div>
          <div>
            <p className="text-label-xs mb-1 font-mono tracking-wider text-gray-600 uppercase">
              Diagnóstico Técnico
            </p>
            <p className="text-sm text-gray-700">{order.diagnosis}</p>
          </div>
        </div>

        {/* Peças */}
        {parts.length > 0 && (
          <div>
            <p className="text-label-xs mb-2 font-mono tracking-wider text-gray-600 uppercase">
              Peças Utilizadas
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-label-xs px-2 py-1.5 text-left font-mono tracking-wider text-gray-600 uppercase">
                    Item
                  </th>
                  <th className="text-label-xs px-2 py-1.5 text-center font-mono tracking-wider text-gray-600 uppercase">
                    Qtd
                  </th>
                  <th className="text-label-xs px-2 py-1.5 text-right font-mono tracking-wider text-gray-600 uppercase">
                    Unit.
                  </th>
                  <th className="text-label-xs px-2 py-1.5 text-right font-mono tracking-wider text-gray-600 uppercase">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {parts.map((item) => (
                  <tr key={item.id}>
                    <td className="px-2 py-1.5 text-gray-700">
                      {item.description}
                    </td>
                    <td className="px-2 py-1.5 text-center font-mono text-gray-600">
                      {item.quantity}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-gray-600">
                      {formatCurrency(Number(item.unitPrice))}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-bold text-gray-800">
                      {formatCurrency(item.quantity * Number(item.unitPrice))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Mão de obra */}
        {labor.length > 0 && (
          <div>
            <p className="text-label-xs mb-2 font-mono tracking-wider text-gray-600 uppercase">
              Mão de Obra
            </p>
            <div className="divide-y divide-gray-100 rounded-md border border-gray-200">
              {labor.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <p className="text-sm text-gray-700">{item.description}</p>
                  <p className="font-mono text-sm font-bold text-gray-800">
                    {formatCurrency(Number(item.unitPrice))}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Totais */}
        <div className="space-y-1 border-t border-gray-300 pt-3">
          <div className="flex justify-between text-sm text-gray-500">
            <span>Subtotal peças</span>
            <span className="font-mono">{formatCurrency(subtotalParts)}</span>
          </div>
          <div className="flex justify-between text-sm text-gray-500">
            <span>Mão de obra</span>
            <span className="font-mono">{formatCurrency(subtotalLabor)}</span>
          </div>
          <div className="flex justify-between border-t border-gray-300 pt-2 text-base font-bold text-gray-900">
            <span>TOTAL</span>
            <span className="font-mono">{formatCurrency(total)}</span>
          </div>
        </div>

        {pendingCount > 0 && (
          <p className="text-sm text-gray-600">
            {pendingCount === 1
              ? "1 item aguarda aprovação e não está no total."
              : `${pendingCount} itens aguardam aprovação e não estão no total.`}
          </p>
        )}

        {/* QR Code PIX */}
        {pixCode && (
          <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
            <div className="flex items-center gap-4">
              <div className="shrink-0 rounded-md border border-gray-300 bg-white p-1">
                <QrCodePix value={pixCode} size={112} />
              </div>
              <div className="min-w-0">
                <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
                  Pagamento via PIX
                </p>
                <p className="mt-1 font-mono text-xs break-all text-gray-600">
                  Chave: {shop?.pixKey}
                </p>
                <p className="font-mono text-sm font-bold text-gray-800">
                  {formatCurrency(total)}
                </p>
                <p className="text-label-xs mt-1 font-mono text-gray-600">
                  Escaneie o QR Code com o app do seu banco
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Notas */}
        {order.description && (
          <div className="rounded-md border border-gray-200 p-3">
            <p className="text-label-xs mb-1 font-mono tracking-wider text-gray-600 uppercase">
              Observações Técnicas
            </p>
            <p className="text-sm text-gray-700">{order.description}</p>
          </div>
        )}

        {/* Assinatura */}
        <div className="grid grid-cols-2 gap-8 border-t border-gray-200 pt-6">
          <div className="space-y-1 text-center">
            <div className="h-12 border-b border-gray-300" />
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Assinatura do Cliente
            </p>
            <p className="font-mono text-xs text-gray-500">{order.customer}</p>
          </div>
          <div className="space-y-1 text-center">
            <div className="h-12 border-b border-gray-300" />
            <p className="text-label-xs font-mono tracking-wider text-gray-600 uppercase">
              Responsável Técnico
            </p>
            <p className="font-mono text-xs text-gray-500">{order.mechanic}</p>
          </div>
        </div>

        {/* Rodapé */}
        <p className="text-label-xs text-center font-mono text-gray-600">
          {[shop?.name ?? "Precision Auto", shop?.phone]
            .filter(Boolean)
            .join(" · ")}{" "}
          · Emitido em {formatDate(new Date())}
        </p>
      </div>
    </>
  );
}
