"use client";

import { Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { navItems } from "@/_helpers/nav";
import { cn } from "@/_lib/utils";

const allNavHrefs = navItems.map((i) => i.href);

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (pathname === href) return true;
  if (pathname.startsWith(`${href}/`)) {
    // Don't highlight parent when a more-specific nav item matches
    const hasMoreSpecific = allNavHrefs.some(
      (h) =>
        h !== href &&
        h.startsWith(`${href}/`) &&
        (pathname === h || pathname.startsWith(`${h}/`)),
    );
    return !hasMoreSpecific;
  }
  return false;
}

type SidebarProps = { isAdmin: boolean; onNavigate?: () => void };

export function SidebarContent({ isAdmin, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  const groups = navItems.reduce<Record<string, typeof navItems>>(
    (acc, item) => {
      if (item.adminOnly && !isAdmin) return acc;
      const g = item.group ?? "Outros";
      if (!acc[g]) acc[g] = [];
      acc[g].push(item);
      return acc;
    },
    {},
  );

  return (
    <div className="flex h-full flex-col py-4">
      <div className="mb-4 flex items-center gap-2 px-6">
        <span className="bg-secondary-container text-on-secondary-container flex size-9 items-center justify-center rounded-lg">
          <Wrench className="size-5" />
        </span>
        <div>
          <p className="text-headline-md text-on-surface leading-tight font-bold">
            Precision Auto
          </p>
          <p className="text-label-sm text-on-surface-variant/70 font-mono">
            OFICINA MECÂNICA
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-4">
        {Object.entries(groups).map(([group, items]) => (
          <div key={group}>
            <p className="text-label-xs text-on-surface-variant mb-1 px-4 font-mono tracking-widest uppercase">
              {group}
            </p>
            <div className="space-y-0.5">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "text-label-md flex items-center gap-3 rounded-lg px-4 py-2.5 font-mono transition-colors lg:py-1.5",
                      active
                        ? "bg-secondary-container text-on-secondary-container"
                        : "text-on-surface-variant hover:bg-surface-container-highest",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}

export function Sidebar({ isAdmin }: { isAdmin: boolean }) {
  return (
    <aside className="border-outline-variant bg-surface-container fixed top-0 left-0 z-40 hidden h-dvh w-64 border-r lg:block print:hidden">
      <SidebarContent isAdmin={isAdmin} />
    </aside>
  );
}
