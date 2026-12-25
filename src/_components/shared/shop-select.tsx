import type { ComponentProps } from "react";

import { Label } from "@/_components/ui/label";
import type { ShopOption } from "@/_data-access/shops";

type Props = ComponentProps<"select"> & { id: string; shops: ShopOption[] };

/** Só aparece quando há o que escolher. */
export function ShopSelect({ id, shops, ...props }: Props) {
  if (shops.length < 2) return null;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Oficina</Label>
      <select
        id={id}
        className="border-outline-variant bg-surface-container text-body-md text-on-surface h-10 w-full rounded-lg border px-3"
        {...props}
      >
        {shops.map((shop) => (
          <option key={shop.id} value={shop.id}>
            {shop.name}
          </option>
        ))}
      </select>
    </div>
  );
}
