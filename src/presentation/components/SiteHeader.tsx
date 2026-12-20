"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LOGO_URL =
  "https://lh3.googleusercontent.com/aida/ALJJyrDM37DHGIDcUTeq0wz_XCRnij9Nu_TdIV_iDCKDRCHnDcg_3-TefoBoGmJ-Jh8AtYIACb-a-eV7mSNXOYErJj34tpKi_0GbLt0mxx-FIsEI3psdDrLUkVr-_oDhu_UE7OrMrn9xCyYvjsvyi-9NtzX3nc_ekICpDJGYTCjjdinnJn12nbCFy5U6j_tT_tgLwMXHGcEmadQK1hyFpsvfodxLh9SqO3nlIfiMe-K9Oc0";
const PROFILE_URL =
  "https://lh3.googleusercontent.com/aida/ALJJyrD0Ohyqc9aRGuqcv8uXl_dCELngkzsSS2lj_6vxSRvVs9fz9utE_oeKDy4obURGwoyg0It9VtzHwObtL_cBqPNmrIg_6YuMY_25dIUVt4gsEUsYbHFf0YswzWjuSrho3_8y25sNyhIn6ycApSn2rHWfHHM-7V5rPJqlUcjxAjUTxlp_Pm1mD-pLb4QbPkqh4SKmuAAK41uHiXGsQjUBfRprElMvWtS9Q0bvoendYRurgvUUmA";

const NAV_ITEMS = [
  { label: "Product", href: "/" },
  { label: "Workspace", href: "/notes" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Pricing", href: "/payment" },
] as const;

export function SiteHeader() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest border-b border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
      <div className="h-16 max-w-7xl mx-auto px-margin-desktop flex items-center justify-between gap-space-lg">
        <div className="flex items-center gap-space-xl">
          <Link className="flex items-center gap-space-md" href="/">
            <Image
              alt="CloudNote Logo"
              className="h-8 w-8 object-contain"
              height={32}
              src={LOGO_URL}
              width={32}
            />
            <span className="text-headline-sm text-on-surface tracking-tight font-bold">
              CloudNote
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-space-lg">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "transition-colors text-primary font-semibold text-label-md"
                      : "text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
                  }
                  href={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-space-md">
          <Link
            className="hidden sm:inline-flex text-label-md text-on-surface-variant hover:text-on-surface transition-colors px-3 py-1.5 rounded-lg hover:bg-surface-container"
            href="/auth"
          >
            로그인
          </Link>
          <Link
            className="hidden sm:inline-flex text-label-md bg-primary-container text-on-primary px-4 py-2 rounded-lg shadow-sm hover:bg-primary transition-all items-center gap-1.5 active:scale-95"
            href="/auth?mode=register"
          >
            <span>무료로 시작하기</span>
            <span className="material-symbols-outlined text-[16px]">
              arrow_forward
            </span>
          </Link>
          <Link
            aria-label="Notifications"
            className="relative p-space-sm rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            href="/dashboard"
          >
            <span className="material-symbols-outlined text-[20px]">
              notifications
            </span>
          </Link>
          <Link aria-label="Profile" href="/auth">
            <Image
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-outline-variant/30"
              height={32}
              src={PROFILE_URL}
              width={32}
            />
          </Link>
        </div>
      </div>
    </header>
  );
}
