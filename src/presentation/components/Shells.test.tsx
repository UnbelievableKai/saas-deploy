import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn().mockReturnValue("/payment"),
}));

describe("Public layout components", () => {
  it("renders shared SiteHeader with active link based on pathname", () => {
    render(<SiteHeader />);
    expect(screen.getByText("CloudNote")).toBeInTheDocument();
    expect(screen.getByText("Pricing")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("로그인")).toBeInTheDocument();
    expect(screen.getByText("무료로 시작하기")).toBeInTheDocument();
  });

  it("renders shared SiteFooter with brand info and system status", () => {
    render(<SiteFooter />);
    expect(screen.getByText(/CloudNote Inc/)).toBeInTheDocument();
    expect(screen.getByText(/모든 시스템 정상 가동 중/)).toBeInTheDocument();
  });
});
