"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/_components/ui/button";
import { cn } from "@/_lib/utils";

type Props = {
  /** Caminho interno, ex.: /track/123 */
  path: string;
  label: string;
  className?: string;
};

export function CopyLinkButton({ path, label, className }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Link copiado.");
    } catch {
      // Navegador sem permissão: mostra o link para copiar à mão
      toast.error("Não foi possível copiar. Copie o link:", {
        description: url,
        duration: 15000,
      });
    }
  }

  return (
    <Button
      variant="outline"
      className={cn("h-10 gap-2", className)}
      onClick={copy}
    >
      {copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
      {label}
    </Button>
  );
}
