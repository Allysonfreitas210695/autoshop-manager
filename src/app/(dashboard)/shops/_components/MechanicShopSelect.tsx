"use client";

import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { setMechanicShopAction } from "@/_actions/shops";
import type { ShopMechanic, ShopOption } from "@/_data-access/shops";

type Props = { mechanic: ShopMechanic; shops: ShopOption[] };

export function MechanicShopSelect({ mechanic, shops }: Props) {
  const { execute, isExecuting } = useAction(setMechanicShopAction, {
    onSuccess: () => {
      toast.success(`${mechanic.name} mudou de oficina.`);
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Erro ao mudar a oficina.");
    },
  });

  return (
    <select
      aria-label={`Oficina de ${mechanic.name}`}
      value={mechanic.shopId ?? ""}
      disabled={isExecuting}
      onChange={(event) =>
        execute({ mechanicId: mechanic.id, shopId: event.target.value })
      }
      className="border-outline-variant bg-surface text-body-md text-on-surface h-10 rounded-lg border px-3"
    >
      {!mechanic.shopId && <option value="">Sem oficina</option>}
      {shops.map((shop) => (
        <option key={shop.id} value={shop.id}>
          {shop.name}
        </option>
      ))}
    </select>
  );
}
