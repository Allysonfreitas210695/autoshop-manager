import { describe, expect, it } from "vitest";

import { EMPTY_FIGURES, revenueShare, sumShops } from "./overview";

describe("sumShops", () => {
  it("soma cada número de todas as oficinas", () => {
    const total = sumShops([
      { ...EMPTY_FIGURES, revenue: 100, expenses: 40, customers: 2 },
      { ...EMPTY_FIGURES, revenue: 50, lateOrders: 1, customers: 3 },
    ]);
    expect(total).toEqual({
      ...EMPTY_FIGURES,
      revenue: 150,
      expenses: 40,
      lateOrders: 1,
      customers: 5,
    });
  });

  it("não altera o zero de referência", () => {
    sumShops([{ ...EMPTY_FIGURES, revenue: 10 }]);
    expect(sumShops([])).toEqual(EMPTY_FIGURES);
    expect(EMPTY_FIGURES.revenue).toBe(0);
  });
});

describe("revenueShare", () => {
  it("evita divisão por zero", () => {
    expect(revenueShare(0, 0)).toBe(0);
    expect(revenueShare(25, 100)).toBe(25);
  });
});
