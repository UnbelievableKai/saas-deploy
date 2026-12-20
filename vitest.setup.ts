import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

// Mock next/image for jsdom unit/integration tests
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { src, alt, className, width, height } = props;
    const React = require("react");
    return React.createElement("img", { src, alt, className, width, height });
  },
}));

// Mock next/link for jsdom unit/integration tests
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => {
    const React = require("react");
    return React.createElement("a", { href, ...rest }, children);
  },
}));
