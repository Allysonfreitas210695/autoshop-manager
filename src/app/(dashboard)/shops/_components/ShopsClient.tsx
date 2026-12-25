"use client";

import { Pencil, Plus, Store } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";

import { setDefaultShopAction } from "@/_actions/shops";
import { Button } from "@/_components/ui/button";
import type { Shop, ShopMechanic } from "@/_data-access/shops";

import { MechanicShopSelect } from "./MechanicShopSelect";
import { ShopDrawer } from "./ShopDrawer";

const FIELDS: { key: "cnpj" | "pixKey" | "phone" | "hours"; label: string }[] =
  [
    { key: "cnpj", label: "CNPJ" },
    { key: "pixKey", label: "Chave PIX" },
    { key: "phone", label: "Telefone" },
    { key: "hours", label: "Horário" },
  ];

type Props = { shops: Shop[]; mechanics: ShopMechanic[] };

export function ShopsClient({ shops, mechanics }: Props) {
  const [editing, setEditing] = useState<Shop | "new" | null>(null);
  const { execute, isExecuting } = useAction(setDefaultShopAction, {
    onSuccess: () => {
      toast.success("Oficina principal alterada.");
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Erro ao alterar a principal.");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-on-surface">Oficinas</h1>
          <p className="text-body-md text-on-surface-variant">
            Cada uma tem clientes, estoque e financeiro próprios.
          </p>
        </div>
        <Button className="h-10" onClick={() => setEditing("new")}>
          <Plus className="size-4" />
          Nova oficina
        </Button>
      </div>

      {shops.length === 0 ? (
        <div className="border-outline-variant rounded-2xl border border-dashed p-8 text-center">
          <Store className="text-secondary mx-auto mb-3 size-8" />
          <p className="text-title-md text-on-surface">
            Nenhuma oficina cadastrada
          </p>
          <p className="text-body-md text-on-surface-variant mt-1">
            Até lá, a O.S. sai sem CNPJ, contato e QR Code do PIX.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {shops.map((shop) => (
            <li
              key={shop.id}
              className="bg-surface-container border-outline-variant/30 flex flex-col gap-4 rounded-2xl border p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-title-md text-on-surface">{shop.name}</h2>
                  <p className="text-body-sm text-on-surface-variant">
                    {[shop.address, shop.city].filter(Boolean).join(" · ") ||
                      "Endereço não informado"}
                  </p>
                </div>
                {shop.isDefault && (
                  <span className="border-secondary/50 bg-secondary/15 text-label-sm text-on-surface shrink-0 rounded-full border px-3 py-1 font-bold">
                    Principal
                  </span>
                )}
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                {FIELDS.map(({ key, label }) => (
                  <div key={key} className="min-w-0">
                    <dt className="text-label-sm text-on-surface-variant">
                      {label}
                    </dt>
                    <dd
                      className={`text-body-md break-words ${shop[key] ? "text-on-surface" : "text-tertiary"}`}
                    >
                      {shop[key] ?? "Não informado"}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-auto flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="h-10"
                  aria-label={`Editar ${shop.name}`}
                  onClick={() => setEditing(shop)}
                >
                  <Pencil className="size-4" />
                  Editar
                </Button>
                {!shop.isDefault && (
                  <Button
                    variant="ghost"
                    className="h-10"
                    disabled={isExecuting}
                    onClick={() => execute({ id: shop.id })}
                  >
                    Tornar principal
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {shops.length > 1 && mechanics.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-headline-sm text-on-surface">Equipe</h2>
            <p className="text-body-md text-on-surface-variant">
              Cada mecânico só vê os dados da oficina dele.
            </p>
          </div>
          <ul className="bg-surface-container border-outline-variant/30 divide-outline-variant/30 divide-y rounded-2xl border px-5">
            {mechanics.map((mechanic) => (
              <li
                key={mechanic.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <span className="text-body-md text-on-surface">
                  {mechanic.name}
                </span>
                <MechanicShopSelect mechanic={mechanic} shops={shops} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && (
        <ShopDrawer
          key={editing === "new" ? "new" : editing.id}
          shop={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
