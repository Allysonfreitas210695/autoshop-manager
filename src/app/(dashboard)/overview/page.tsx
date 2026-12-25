import Link from "next/link";
import { redirect } from "next/navigation";

import { getShopsOverview } from "@/_data-access/overview";
import { formatCurrency } from "@/_helpers/format";
import { revenueShare, sumShops } from "@/_helpers/overview";
import { getSession } from "@/_lib/session";
import { cn } from "@/_lib/utils";

import { OpenShopButton } from "./_components/OpenShopButton";

export const metadata = { title: "Todas as oficinas" };

const PERIODS = [
  { key: "mensal", label: "30 dias", days: 30 },
  { key: "trimestral", label: "90 dias", days: 90 },
  { key: "anual", label: "12 meses", days: 365 },
];

type Props = { searchParams: Promise<{ periodo?: string }> };

export default async function OverviewPage({ searchParams }: Props) {
  const session = await getSession();
  if (session?.user.role !== "admin") redirect("/");

  const { periodo } = await searchParams;
  const period = PERIODS.find((p) => p.key === periodo) ?? PERIODS[0];
  const shops = await getShopsOverview(period.days);
  const total = sumShops(shops);
  const profit = total.revenue - total.expenses;
  const ranked = [...shops].sort((a, b) => b.revenue - a.revenue);

  if (shops.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-headline-lg text-on-surface">Todas as oficinas</h1>
        <p className="text-body-md text-on-surface-variant">
          Cadastre a primeira oficina para ver a soma aqui.
        </p>
        <Link href="/shops" className="text-body-md text-secondary underline">
          Cadastrar oficina
        </Link>
      </div>
    );
  }

  const money = [
    { label: "Receita", value: total.revenue, note: period.label },
    { label: "Despesas", value: total.expenses, note: period.label },
    { label: "Lucro", value: profit, note: period.label },
    { label: "A receber", value: total.receivable, note: "Hoje" },
    { label: "A pagar", value: total.payable, note: "Hoje" },
  ];
  const today = [
    { label: "Ordens abertas", value: total.openOrders },
    { label: "Ordens atrasadas", value: total.lateOrders },
    { label: "Clientes", value: total.customers },
    { label: "Peças para repor", value: total.lowStock },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-on-surface">
            Todas as oficinas
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {shops.length === 1
              ? "Só há uma oficina cadastrada."
              : `Soma de ${shops.length} oficinas.`}{" "}
            Para lançar ou alterar algo, abra a oficina.
          </p>
        </div>
        <nav aria-label="Período" className="flex gap-2">
          {PERIODS.map(({ key, label }) => (
            <Link
              key={key}
              href={`/overview?periodo=${key}`}
              aria-current={key === period.key ? "page" : undefined}
              className={cn(
                "text-label-lg flex h-10 items-center rounded-full border px-4 transition-colors",
                key === period.key
                  ? "border-secondary bg-secondary/10 text-secondary"
                  : "border-outline-variant text-on-surface-variant hover:bg-surface-container",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <section aria-label="Soma das oficinas" className="space-y-4">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {money.map(({ label, value, note }) => (
            <div
              key={label}
              className="bg-surface-container border-outline-variant/30 min-w-0 rounded-2xl border p-4 first:col-span-2 lg:first:col-span-1"
            >
              <dt className="text-body-sm text-on-surface-variant">
                {label} · {note}
              </dt>
              <dd
                className={cn(
                  "text-title-md xl:text-headline-sm mt-1 tabular-nums",
                  value < 0 ? "text-error" : "text-on-surface",
                )}
              >
                {formatCurrency(value)}
              </dd>
            </div>
          ))}
        </dl>
        <dl className="border-outline-variant/30 grid grid-cols-2 gap-4 rounded-2xl border p-4 sm:grid-cols-4">
          {today.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-body-sm text-on-surface-variant">{label}</dt>
              <dd className="text-title-md text-on-surface tabular-nums">
                {value.toLocaleString("pt-BR")}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className="text-headline-sm text-on-surface">Por oficina</h2>
        <ul className="grid gap-4 xl:grid-cols-2">
          {ranked.map((shop) => {
            const share = revenueShare(shop.revenue, total.revenue);
            const shopProfit = shop.revenue - shop.expenses;
            const figures = [
              { label: "Receita", value: formatCurrency(shop.revenue) },
              { label: "Despesas", value: formatCurrency(shop.expenses) },
              { label: "Lucro", value: formatCurrency(shopProfit) },
              { label: "A receber", value: formatCurrency(shop.receivable) },
              { label: "A pagar", value: formatCurrency(shop.payable) },
              { label: "Clientes", value: shop.customers },
              { label: "Ordens abertas", value: shop.openOrders },
              {
                label: "Atrasadas",
                value: shop.lateOrders,
                alert: shop.lateOrders > 0,
              },
              {
                label: "Peças para repor",
                value: shop.lowStock,
                alert: shop.lowStock > 0,
              },
            ];
            return (
              <li
                key={shop.id}
                className="bg-surface-container border-outline-variant/30 space-y-4 rounded-2xl border p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-title-md text-on-surface">
                      {shop.name}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant">
                      {share}% da receita{shop.isDefault && " · Principal"}
                    </p>
                  </div>
                  <OpenShopButton id={shop.id} name={shop.name} />
                </div>
                <div
                  aria-hidden
                  className="bg-surface-container-highest h-1.5 overflow-hidden rounded-full"
                >
                  <div
                    className="bg-secondary h-full rounded-full"
                    style={{ width: `${share}%` }}
                  />
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                  {figures.map(({ label, value, alert }) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-body-sm text-on-surface-variant">
                        {label}
                      </dt>
                      <dd
                        className={cn(
                          "text-body-md font-semibold tabular-nums",
                          alert ? "text-tertiary" : "text-on-surface",
                        )}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
