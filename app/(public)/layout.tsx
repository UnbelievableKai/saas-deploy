import type { ReactNode } from "react";
import { SiteFooter } from "@/src/presentation/components/SiteFooter";
import { SiteHeader } from "@/src/presentation/components/SiteHeader";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="pt-16 flex-1 flex flex-col">{children}</div>
      <SiteFooter />
    </>
  );
}
