import { describe, expect, it } from "vitest";

import { itemStatus } from "./budget";

describe("itemStatus", () => {
  it("separa pendente de recusado pela resposta do cliente", () => {
    const now = new Date();
    expect(itemStatus({ approved: false, clientDecidedAt: null })).toBe(
      "pending",
    );
    expect(itemStatus({ approved: false, clientDecidedAt: now })).toBe(
      "declined",
    );
    expect(itemStatus({ approved: true, clientDecidedAt: now })).toBe(
      "approved",
    );
    expect(itemStatus({ approved: true, clientDecidedAt: null })).toBe(
      "approved",
    );
  });
});
