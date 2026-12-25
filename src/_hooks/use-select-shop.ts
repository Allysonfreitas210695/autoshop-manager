"use client";

import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { selectShopAction } from "@/_actions/shops";

export function useSelectShop() {
  const router = useRouter();
  return useAction(selectShopAction, {
    // Volta ao início: a tela aberta pode ser de um item da outra oficina
    onSuccess: () => router.push("/"),
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Erro ao trocar de oficina.");
    },
  });
}
