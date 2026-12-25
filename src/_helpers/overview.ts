export type ShopFigures = {
  revenue: number;
  expenses: number;
  receivable: number;
  payable: number;
  openOrders: number;
  lateOrders: number;
  customers: number;
  lowStock: number;
};

export type ShopOverview = ShopFigures & {
  id: string;
  name: string;
  isDefault: boolean;
};

export const EMPTY_FIGURES: ShopFigures = {
  revenue: 0,
  expenses: 0,
  receivable: 0,
  payable: 0,
  openOrders: 0,
  lateOrders: 0,
  customers: 0,
  lowStock: 0,
};

export function sumShops(shops: ShopFigures[]): ShopFigures {
  const total = { ...EMPTY_FIGURES };
  for (const shop of shops) {
    for (const key of Object.keys(total) as (keyof ShopFigures)[]) {
      total[key] += shop[key];
    }
  }
  return total;
}

/** Parte da receita que veio de cada oficina, de 0 a 100. */
export function revenueShare(revenue: number, total: number): number {
  return total > 0 ? Math.round((revenue / total) * 100) : 0;
}
