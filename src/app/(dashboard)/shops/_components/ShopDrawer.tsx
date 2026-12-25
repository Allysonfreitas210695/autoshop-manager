"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createShopAction, updateShopAction } from "@/_actions/shops";
import { Button } from "@/_components/ui/button";
import { Input } from "@/_components/ui/input";
import { Label } from "@/_components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/_components/ui/sheet";
import type { Shop } from "@/_data-access/shops";
import { type ShopFormValues, shopSchema } from "@/_schemas/shop";

const FIELDS: {
  name: keyof ShopFormValues;
  label: string;
  placeholder: string;
  hint?: string;
}[] = [
  { name: "name", label: "Nome *", placeholder: "Nome que sai na O.S." },
  { name: "cnpj", label: "CNPJ", placeholder: "00.000.000/0000-00" },
  {
    name: "pixKey",
    label: "Chave PIX",
    placeholder: "CNPJ, e-mail, celular ou chave aleatória",
    hint: "Celular precisa do +55. Confira bem: o cliente paga para esta chave.",
  },
  { name: "phone", label: "Telefone", placeholder: "(11) 99999-9999" },
  { name: "address", label: "Endereço", placeholder: "Rua, número, bairro" },
  { name: "city", label: "Cidade", placeholder: "São Paulo" },
  { name: "hours", label: "Horário", placeholder: "Seg–Sex 8h–18h" },
];

type Props = { shop: Shop | null; onClose: () => void };

export function ShopDrawer({ shop, onClose }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ShopFormValues>({
    resolver: zodResolver(shopSchema),
    defaultValues: {
      name: shop?.name ?? "",
      cnpj: shop?.cnpj ?? "",
      pixKey: shop?.pixKey ?? "",
      phone: shop?.phone ?? "",
      address: shop?.address ?? "",
      city: shop?.city ?? "",
      hours: shop?.hours ?? "",
    },
  });

  const callbacks = {
    onSuccess: () => {
      toast.success("Oficina salva.");
      onClose();
    },
    onError: ({ error }: { error: { serverError?: string } }) => {
      toast.error(error.serverError ?? "Erro ao salvar a oficina.");
    },
  };
  const create = useAction(createShopAction, callbacks);
  const update = useAction(updateShopAction, callbacks);
  const saving = create.isExecuting || update.isExecuting;

  function onSubmit(data: ShopFormValues) {
    if (shop) update.execute({ ...data, id: shop.id });
    else create.execute(data);
  }

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="bg-surface flex w-full flex-col sm:max-w-lg"
      >
        <SheetHeader className="border-outline-variant/30 border-b pb-4">
          <SheetTitle>{shop ? "Editar oficina" : "Nova oficina"}</SheetTitle>
          <SheetDescription>
            Campos vazios não aparecem para o cliente.
          </SheetDescription>
        </SheetHeader>

        <form
          id="shop-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 space-y-5 overflow-y-auto px-4 py-5"
        >
          {FIELDS.map(({ name, label, placeholder, hint }) => {
            const error = errors[name]?.message;
            const describedBy = error || hint ? `shop-${name}-help` : undefined;
            return (
              <div key={name} className="space-y-1.5">
                <Label htmlFor={`shop-${name}`}>{label}</Label>
                <Input
                  id={`shop-${name}`}
                  placeholder={placeholder}
                  aria-invalid={!!error}
                  aria-describedby={describedBy}
                  {...register(name)}
                />
                {describedBy && (
                  <p
                    id={describedBy}
                    className={`text-body-sm ${error ? "text-error" : "text-on-surface-variant"}`}
                  >
                    {error ?? hint}
                  </p>
                )}
              </div>
            );
          })}
        </form>

        <SheetFooter className="border-outline-variant/30 gap-2 border-t pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="shop-form" disabled={saving}>
            {saving ? "Salvando..." : "Salvar oficina"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
