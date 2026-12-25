"use client";

import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";

import { respondBudgetAction } from "@/_actions/budget";
import { Button } from "@/_components/ui/button";
import { formatCurrency } from "@/_helpers/format";

type Item = {
  id: string;
  description: string;
  quantity: number;
  total: number;
};

type Props = { orderId: string; items: Item[]; approvedTotal: number };

export function BudgetResponse({ orderId, items, approvedTotal }: Props) {
  const [chosen, setChosen] = useState(() => items.map((item) => item.id));
  const [confirming, setConfirming] = useState(false);
  const { execute, isExecuting } = useAction(respondBudgetAction, {
    onSuccess: () => {
      toast.success("Resposta enviada para a oficina.");
    },
    onError: ({ error }) => {
      setConfirming(false);
      toast.error(
        error.serverError ?? "Não foi possível enviar. Tente de novo.",
      );
    },
  });

  const added = items
    .filter((item) => chosen.includes(item.id))
    .reduce((sum, item) => sum + item.total, 0);
  const refused = items.length - chosen.length;

  function toggle(id: string) {
    setConfirming(false);
    setChosen((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-body-md text-on-surface">
        Deixe marcado o que você aprova. O que ficar desmarcado será recusado.
      </p>

      <fieldset disabled={isExecuting} className="space-y-2">
        <legend className="sr-only">Itens do orçamento</legend>
        {items.map((item) => (
          <label
            key={item.id}
            className="border-outline-variant/40 bg-surface flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3"
          >
            <input
              type="checkbox"
              checked={chosen.includes(item.id)}
              onChange={() => toggle(item.id)}
              className="accent-secondary size-5 shrink-0"
            />
            <span className="text-body-md text-on-surface min-w-0 flex-1">
              {item.description}
              {item.quantity > 1 && (
                <span className="text-on-surface-variant">
                  {" "}
                  × {item.quantity}
                </span>
              )}
            </span>
            <span className="text-body-md text-on-surface shrink-0 font-semibold tabular-nums">
              {formatCurrency(item.total)}
            </span>
          </label>
        ))}
      </fieldset>

      <p
        aria-live="polite"
        className="text-title-md text-on-surface flex justify-between gap-4"
      >
        <span>Total do serviço</span>
        <span className="tabular-nums">
          {formatCurrency(approvedTotal + added)}
        </span>
      </p>

      {confirming ? (
        <div className="space-y-3">
          <p className="text-body-md text-on-surface">
            {chosen.length === 0
              ? "Recusar todos os itens?"
              : `Aprovar ${chosen.length} ${chosen.length === 1 ? "item" : "itens"}${refused > 0 ? ` e recusar ${refused}` : ""}?`}{" "}
            Depois, só a oficina pode mudar a resposta.
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-12 flex-1"
              disabled={isExecuting}
              onClick={() => setConfirming(false)}
            >
              Voltar
            </Button>
            <Button
              className="h-12 flex-1"
              disabled={isExecuting}
              onClick={() =>
                execute({
                  orderId,
                  itemIds: items.map((item) => item.id),
                  approvedIds: chosen,
                })
              }
            >
              {isExecuting ? "Enviando..." : "Confirmar"}
            </Button>
          </div>
        </div>
      ) : (
        <Button className="h-12 w-full" onClick={() => setConfirming(true)}>
          {chosen.length === 0 ? "Recusar orçamento" : "Aprovar orçamento"}
        </Button>
      )}
    </div>
  );
}
