import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PrivateAppShell } from "./PrivateAppShell";

const mockUsePathname = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

describe("PrivateAppShell", () => {
  it("renders dashboard top navbar and sidebar with active Notes route", () => {
    mockUsePathname.mockReturnValue("/notes");

    render(
      <PrivateAppShell>
        <div>Notes Content</div>
      </PrivateAppShell>
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByText("CloudNote")).toBeInTheDocument();
    expect(screen.getByText("Notes Content")).toBeInTheDocument();

    // Sidebar links for Dashboard & Notes management
    const notesLink = screen.getByRole("link", { name: /노트 관리/ });
    expect(notesLink).toHaveAttribute("href", "/notes");
    expect(notesLink).toHaveAttribute("aria-current", "page");

    const dashboardLink = screen.getByRole("link", { name: /대시보드/ });
    expect(dashboardLink).toHaveAttribute("href", "/dashboard");
  });

  it("highlights Dashboard sidebar link when on /dashboard", () => {
    mockUsePathname.mockReturnValue("/dashboard");

    render(
      <PrivateAppShell>
        <div>Dashboard Content</div>
      </PrivateAppShell>
    );

    const dashboardLink = screen.getByRole("link", { name: /대시보드/ });
    expect(dashboardLink).toHaveAttribute("aria-current", "page");
  });
});
