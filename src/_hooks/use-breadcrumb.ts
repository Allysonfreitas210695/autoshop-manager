"use client";

import { usePathname } from "next/navigation";

import { navItems } from "@/_helpers/nav";

const LABELS: Record<string, string> = {
  orders: "Ordens de Serviço",
  new: "Nova O.S.",
  appointments: "Agendamentos",
  inventory: "Estoque",
  customers: "Clientes",
  finance: "Financeiro",
  settings: "Configurações",
  budget: "Orçamento",
  print: "Impressão",
  reports: "Relatórios",
};

export type Crumb = { label: string; href: string };

export function useBreadcrumb(): Crumb[] {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  const crumbs: Crumb[] = [{ label: "Dashboard", href: "/" }];

  let href = "";
  for (const segment of segments) {
    href += `/${segment}`;
    // Ids na URL não dizem nada para quem lê
    if (/^(?=.*\d)[\w-]{20,}$/.test(segment)) {
      crumbs.push({ label: "Detalhes", href });
      continue;
    }
    if (href === "/inventory/new") {
      crumbs.push({ label: "Nova peça", href });
      continue;
    }
    if (href === "/inventory/purchase-orders/new") {
      crumbs.push({ label: "Nova ordem", href });
      continue;
    }
    const navMatch = navItems.find((item) => item.href === href);
    crumbs.push({
      label: navMatch?.label ?? LABELS[segment] ?? segment,
      href,
    });
  }

  return crumbs;
}
