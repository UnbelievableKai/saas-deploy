"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MaterialIcon } from "./MaterialIcon";

const LOGO_URL =
  "https://lh3.googleusercontent.com/aida/ALJJyrDM37DHGIDcUTeq0wz_XCRnij9Nu_TdIV_iDCKDRCHnDcg_3-TefoBoGmJ-Jh8AtYIACb-a-eV7mSNXOYErJj34tpKi_0GbLt0mxx-FIsEI3psdDrLUkVr-_oDhu_UE7OrMrn9xCyYvjsvyi-9NtzX3nc_ekICpDJGYTCjjdinnJn12nbCFy5U6j_tT_tgLwMXHGcEmadQK1hyFpsvfodxLh9SqO3nlIfiMe-K9Oc0";
const PROFILE_URL =
  "https://lh3.googleusercontent.com/aida/ALJJyrD0Ohyqc9aRGuqcv8uXl_dCELngkzsSS2lj_6vxSRvVs9fz9utE_oeKDy4obURGwoyg0It9VtzHwObtL_cBqPNmrIg_6YuMY_25dIUVt4gsEUsYbHFf0YswzWjuSrho3_8y25sNyhIn6ycApSn2rHWfHHM-7V5rPJqlUcjxAjUTxlp_Pm1mD-pLb4QbPkqh4SKmuAAK41uHiXGsQjUBfRprElMvWtS9Q0bvoendYRurgvUUmA";

interface PrivateAppShellProps {
  children: ReactNode;
}

export function PrivateAppShell({ children }: PrivateAppShellProps) {
  const pathname = usePathname() ?? "/dashboard";
  const isDashboard = pathname.startsWith("/dashboard");
  const isNotes = pathname.startsWith("/notes");

  const topNavClass = (active: boolean) =>
    active
      ? "transition-colors py-space-sm text-primary font-semibold text-label-md"
      : "text-label-md text-on-surface-variant hover:text-on-surface transition-colors py-space-sm";

  const sidebarLinkClass = (active: boolean) =>
    active
      ? "flex items-center gap-space-md px-space-md py-space-sm rounded-lg transition-colors bg-surface-container text-primary font-semibold text-label-md"
      : "flex items-center gap-space-md px-space-md py-space-sm rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors text-label-md";

  return (
    <div className="min-h-screen bg-surface">
      {/* Private Workspace Top Navigation Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest border-b border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
        <div className="h-16 w-full px-margin-desktop flex items-center justify-between gap-space-lg">
          <div className="flex items-center gap-space-xl">
            <Link className="flex items-center gap-space-md" href="/dashboard">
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
              <Link
                aria-current={isNotes ? "page" : undefined}
                className={topNavClass(isNotes)}
                href="/notes"
              >
                Workspace
              </Link>
              <Link
                aria-current={isDashboard ? "page" : undefined}
                className={topNavClass(isDashboard)}
                href="/dashboard"
              >
                Dashboard
              </Link>
              <Link className={topNavClass(false)} href="/payment">
                Pricing
              </Link>
              <Link className={topNavClass(false)} href="/">
                Home
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-space-md">
            <Link
              aria-label="Search documents"
              className="p-space-sm rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              href="/notes"
            >
              <MaterialIcon className="text-[20px]" name="search" />
            </Link>
            <Link
              aria-label="Notifications"
              className="relative p-space-sm rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              href="/dashboard"
            >
              <MaterialIcon className="text-[20px]" name="notifications" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
            </Link>
            <div className="h-5 w-px bg-outline-variant/40 mx-space-xs" />
            <Link
              aria-label="Profile"
              className="flex items-center gap-space-sm pl-space-xs"
              href="/dashboard"
            >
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

      {/* Private Workspace Left Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-16 bottom-0 w-64 bg-surface-container-lowest border-r border-outline-variant/30 z-40 flex-col justify-between py-space-lg overflow-y-auto">
        <div className="flex flex-col gap-space-lg px-space-md">
          <div className="px-space-sm">
            <div className="flex items-center justify-between text-on-surface-variant mb-space-sm">
              <span className="text-label-sm uppercase tracking-wider text-secondary">
                Workspace
              </span>
              <Link
                aria-label="새 노트 작성"
                className="text-on-surface-variant hover:text-primary"
                href="/notes?new=1"
              >
                <MaterialIcon className="text-[16px]" name="add" />
              </Link>
            </div>
            <nav className="space-y-1">
              <Link
                aria-current={isDashboard ? "page" : undefined}
                className={sidebarLinkClass(isDashboard)}
                href="/dashboard"
              >
                <MaterialIcon className="text-[18px]" name="dashboard" />
                대시보드
              </Link>
              <Link
                aria-current={isNotes ? "page" : undefined}
                className={sidebarLinkClass(isNotes)}
                href="/notes"
              >
                <MaterialIcon className="text-[18px]" name="description" />
                노트 관리
              </Link>
              <Link
                className={sidebarLinkClass(false)}
                href="/notes?filter=quick"
              >
                <MaterialIcon className="text-[18px]" name="bolt" />
                Quick Memos
              </Link>
              <Link
                className={sidebarLinkClass(false)}
                href="/notes?filter=shared"
              >
                <MaterialIcon className="text-[18px]" name="group" />
                Shared Team
              </Link>
              <Link
                className={sidebarLinkClass(false)}
                href="/notes?filter=starred"
              >
                <MaterialIcon className="text-[18px]" name="star" />
                Starred
              </Link>
            </nav>
          </div>

          <div className="px-space-sm pt-space-md border-t border-outline-variant/20">
            <span className="text-label-sm uppercase tracking-wider text-secondary block px-space-sm mb-space-sm">
              Tags &amp; Folders
            </span>
            <nav className="space-y-1">
              <Link className={sidebarLinkClass(false)} href="/notes">
                <MaterialIcon className="text-[18px]" name="hub" />
                Knowledge Graph
              </Link>
              <Link className={sidebarLinkClass(false)} href="/notes">
                <MaterialIcon className="text-[18px]" name="category" />
                Templates
              </Link>
              <Link className={sidebarLinkClass(false)} href="/notes">
                <MaterialIcon className="text-[18px]" name="archive" />
                Archive
              </Link>
            </nav>
          </div>
        </div>

        <div className="px-space-md pt-space-md border-t border-outline-variant/20">
          <nav className="space-y-1">
            <Link className={sidebarLinkClass(isDashboard)} href="/dashboard">
              <MaterialIcon className="text-[18px]" name="settings" />
              구독 설정
            </Link>
            <Link className={sidebarLinkClass(false)} href="/notes">
              <MaterialIcon className="text-[18px]" name="delete" />
              Trash
            </Link>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        <main className="relative pt-16 min-h-screen bg-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
