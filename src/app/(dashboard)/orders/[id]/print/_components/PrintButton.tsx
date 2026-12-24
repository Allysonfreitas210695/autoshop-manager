"use client";

import { Button } from "@/_components/ui/button";

export function PrintButton() {
  return (
    <Button className="h-10" onClick={() => window.print()}>
      Imprimir / Salvar PDF
    </Button>
  );
}
