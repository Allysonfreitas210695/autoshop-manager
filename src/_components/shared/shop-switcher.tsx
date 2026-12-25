"use client";

import { Store } from "lucide-react";
import { usePathname } from "next/navigation";

import type { ShopOption } from "@/_data-access/shops";
import { useSelectShop } from "@/_hooks/use-select-shop";

type Props = { shops: ShopOption[]; activeId: string | null };

/** Oficina que o painel mostra. O mecânico só tem a dele, então vê o nome. */
export function ShopSwitcher({ shops, activeId }: Props) {
  const pathname = usePathname();
  const { execute, isExecuting } = useSelectShop();

  const active = shops.find((shop) => shop.id === activeId);
  // Na soma de todas, mostrar uma oficina ativa confundiria
  if (!active || pathname === "/overview") return null;

  return (
    <div className="border-outline-variant flex items-center gap-2 border-b px-4 py-1.5 md:px-6">
      <Store className="text-secondary size-4 shrink-0" />
      {shops.length > 1 ? (
        <select
          aria-label="Oficina ativa"
          value={activeId ?? ""}
          disabled={isExecuting}
          onChange={(event) => execute({ id: event.target.value })}
          className="text-label-lg text-on-surface [&>option]:bg-surface-container h-10 max-w-full min-w-0 truncate rounded-lg bg-transparent pr-2"
        >
          {shops.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {shop.name}
            </option>
          ))}
        </select>
      ) : (
        <p className="text-label-lg text-on-surface truncate py-1.5">
          {active.name}
        </p>
      )}
    </div>
  );
}
