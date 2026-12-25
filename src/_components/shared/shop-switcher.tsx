"use client";

import { Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { selectShopAction } from "@/_actions/shops";
import type { ShopOption } from "@/_data-access/shops";

type Props = { shops: ShopOption[]; activeId: string | null };

/** Oficina que o painel mostra. O mecânico só tem a dele, então vê o nome. */
export function ShopSwitcher({ shops, activeId }: Props) {
  const router = useRouter();
  const { execute, isExecuting } = useAction(selectShopAction, {
    // Volta ao início: a tela aberta pode ser de um item da outra oficina
    onSuccess: () => router.push("/"),
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Erro ao trocar de oficina.");
    },
  });

  const active = shops.find((shop) => shop.id === activeId);
  if (!active) return null;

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
