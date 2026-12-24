import { describe, expect, it } from "vitest";

import { buildPixCode } from "./pix";

describe("buildPixCode", () => {
  it("gera o exemplo do manual do Banco Central", () => {
    expect(
      buildPixCode({
        key: "123e4567-e12b-12d1-a456-426655440000",
        amount: 0,
        name: "Fulano de Tal",
        city: "BRASILIA",
      }),
    ).toBe(
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D",
    );
  });

  it("inclui o valor e limpa a pontuação do CNPJ", () => {
    const code = buildPixCode({
      key: "12.345.678/0001-99",
      amount: 765.7,
      name: "Precisão Auto",
      city: "São Paulo",
    });
    expect(code).toContain("011412345678000199");
    expect(code).toContain("5406765.70");
    expect(code).toContain("Precisao Auto");
  });
});
