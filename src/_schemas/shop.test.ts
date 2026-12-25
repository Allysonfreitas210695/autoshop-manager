import { describe, expect, it } from "vitest";

import { normalizePixKey, shopSchema } from "./shop";

describe("normalizePixKey", () => {
  it.each([
    ["11.222.333/0001-81", "11222333000181"],
    ["123.456.789-09", "12345678909"],
    ["+55 (11) 98888-7777", "+5511988887777"],
    ["Pix@Oficina.com", "pix@oficina.com"],
    [
      "123E4567-e12b-12d1-a456-426655440000",
      "123e4567-e12b-12d1-a456-426655440000",
    ],
  ])("aceita %s", (input, expected) => {
    expect(normalizePixKey(input)).toBe(expected);
  });

  it.each(["(11) 98888-7777", "123", "chave qualquer"])(
    "recusa %s",
    (input) => {
      expect(normalizePixKey(input)).toBeNull();
    },
  );
});

describe("shopSchema", () => {
  it("exige só o nome", () => {
    const empty = {
      cnpj: "",
      pixKey: "",
      phone: "",
      address: "",
      city: "",
      hours: "",
    };
    expect(shopSchema.safeParse({ name: "Oficina", ...empty }).success).toBe(
      true,
    );
    expect(shopSchema.safeParse({ name: "", ...empty }).success).toBe(false);
  });
});
