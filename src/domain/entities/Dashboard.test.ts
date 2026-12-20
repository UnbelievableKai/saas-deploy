import { describe, expect, it } from "vitest";
import {
  calculateDaysRemaining,
  calculatePercentage,
  formatBytesToGb,
  formatKoreanDate,
  formatRelativeTimeKo,
} from "./Dashboard";

describe("Dashboard domain helpers", () => {
  it("formats bytes to GB with one decimal place", () => {
    expect(formatBytesToGb(0)).toBe("0.0");
    expect(formatBytesToGb(36721967104)).toBe("34.2");
    expect(formatBytesToGb(107374182400)).toBe("100.0");
  });

  it("calculates clamped percentage safely", () => {
    expect(calculatePercentage(84, 150)).toBe(56);
    expect(calculatePercentage(10, 0)).toBe(0);
    expect(calculatePercentage(200, 100)).toBe(100);
  });

  it("calculates days remaining until next billing date in KST calendar days", () => {
    const now = new Date("2025-11-01T00:00:00Z");
    expect(calculateDaysRemaining("2025-11-24T00:00:00Z", now)).toBe(23);
    expect(calculateDaysRemaining("2025-10-01T00:00:00Z", now)).toBe(0);
    expect(calculateDaysRemaining(null, now)).toBeNull();
    expect(calculateDaysRemaining("invalid-date", now)).toBeNull();

    // 2027-01-19T15:00:00Z === 2027-01-20 00:00:00 KST; on 2027-01-19 01:00 KST -> 1 day left
    expect(
      calculateDaysRemaining(
        "2027-01-19T15:00:00+00:00",
        new Date("2027-01-19T01:00:00+09:00")
      )
    ).toBe(1);
    // Same KST day -> 0 days left
    expect(
      calculateDaysRemaining(
        "2027-01-19T15:00:00+00:00",
        new Date("2027-01-20T12:00:00+09:00")
      )
    ).toBe(0);
  });

  it("formats Korean dates and relative time labels", () => {
    expect(formatKoreanDate("2025-11-24T00:00:00Z")).toBe("2025년 11월 24일");
    expect(formatKoreanDate(null)).toBe("-");
    expect(formatKoreanDate("invalid")).toBe("-");

    expect(formatRelativeTimeKo(new Date().toISOString())).toBe("방금 전");
    expect(
      formatRelativeTimeKo(new Date(Date.now() - 10 * 60 * 1000).toISOString())
    ).toBe("10분 전");
    expect(
      formatRelativeTimeKo(new Date(Date.now() - 2 * 3600 * 1000).toISOString())
    ).toBe("2시간 전");
    expect(
      formatRelativeTimeKo(
        new Date(Date.now() - 3 * 86400 * 1000).toISOString()
      )
    ).toBe("3일 전");
  });
});
