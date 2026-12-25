"use client";

import { Button } from "@/_components/ui/button";
import { useSelectShop } from "@/_hooks/use-select-shop";

export function OpenShopButton({ id, name }: { id: string; name: string }) {
  const { execute, isExecuting } = useSelectShop();

  return (
    <Button
      variant="outline"
      className="h-10 shrink-0"
      aria-label={`Abrir ${name}`}
      disabled={isExecuting}
      onClick={() => execute({ id })}
    >
      {isExecuting ? "Abrindo..." : "Abrir"}
    </Button>
  );
}
