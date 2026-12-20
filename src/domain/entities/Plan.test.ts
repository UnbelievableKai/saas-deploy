import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  formatKrwCurrency,
  formatKrwWon,
} from "./Plan";

describe("Plan domain helpers", () => {
  it("formats KRW currency with won symbol", () => {
    expect(formatKrwCurrency(0)).toBe("₩0");
    expect(formatKrwCurrency(9900)).toBe("₩9,900");
    expect(formatKrwCurrency(29900)).toBe("₩29,900");
  });

  it("formats KRW amount with 원 suffix", () => {
    expect(formatKrwWon(9900)).toBe("9,900원");
    expect(formatKrwWon(99000)).toBe("99,000원");
  });

  it("splits VAT-inclusive KRW total into subtotal and 10% VAT", () => {
    expect(calculateOrderTotals(9900)).toEqual({
      subtotalKrw: 9000,
      vatKrw: 900,
      totalKrw: 9900,
    });
    expect(calculateOrderTotals(99000)).toEqual({
      subtotalKrw: 90000,
      vatKrw: 9000,
      totalKrw: 99000,
    });
    expect(calculateOrderTotals(0)).toEqual({
      subtotalKrw: 0,
      vatKrw: 0,
      totalKrw: 0,
    });
  });
});
