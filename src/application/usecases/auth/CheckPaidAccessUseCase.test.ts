import { describe, expect, it, vi } from "vitest";
import type { IAccessRepository } from "@/src/domain/repositories/IAccessRepository";
import { CheckPaidAccessUseCase } from "./CheckPaidAccessUseCase";

describe("CheckPaidAccessUseCase", () => {
  it("returns allowed=true for paid active subscriber", async () => {
    const repo: IAccessRepository = {
      getViewerSubscription: vi.fn().mockResolvedValue({
        userId: "u1",
        subscription: { planId: "pro", status: "active" },
      }),
    };

    const uc = new CheckPaidAccessUseCase(repo);
    const decision = await uc.execute();

    expect(repo.getViewerSubscription).toHaveBeenCalledTimes(1);
    expect(decision.allowed).toBe(true);
    expect(decision.reason).toBe("paid");
  });

  it("returns redirectTo /payment?required=1 for free subscriber", async () => {
    const repo: IAccessRepository = {
      getViewerSubscription: vi.fn().mockResolvedValue({
        userId: "u1",
        subscription: { planId: "free", status: "active" },
      }),
    };

    const uc = new CheckPaidAccessUseCase(repo);
    const decision = await uc.execute();

    expect(decision.allowed).toBe(false);
    expect(decision.redirectTo).toBe("/payment?required=1");
  });
});
