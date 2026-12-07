"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconCalendar, IconList, IconPeople, IconPlus, IconSettings } from "@/components/icons";

const tabs = [
  { href: "/app", label: "Calendar", icon: IconCalendar },
  { href: "/app/bookings", label: "Bookings", icon: IconList },
  { href: "/app/clients", label: "Clients", icon: IconPeople },
  { href: "/app/settings", label: "Settings", icon: IconSettings },
];

function hideChrome(path: string) {
  if (path.endsWith("/bookings/new")) return true;
  if (/\/bookings\/[^/]+\/edit$/.test(path)) return true;
  if (/\/bookings\/(?!new$)[^/]+$/.test(path)) return true;
  if (path.endsWith("/notifications")) return true;
  if (path.endsWith("/clients/new")) return true;
  if (/\/clients\/[^/]+\/edit$/.test(path)) return true;
  return false;
}

export function AppShell({ children, unread }: { children: ReactNode; unread: number }) {
  const path = usePathname();
  const bare = hideChrome(path);
  const current = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));

  const links = (
    <>
      <Link href="/app" className="tab" aria-current={current("/app") ? "page" : undefined}>
        <IconCalendar />
        <span>Calendar</span>
      </Link>
      <Link href="/app/bookings" className="tab" aria-current={current("/app/bookings") ? "page" : undefined}>
        <IconList />
        <span>Bookings</span>
      </Link>
      <Link href="/app/bookings/new" className="tab-new" aria-label="New booking">
        <IconPlus />
        <span className="hidden min-[900px]:inline">New booking</span>
      </Link>
      <Link href="/app/clients" className="tab" aria-current={current("/app/clients") ? "page" : undefined}>
        <IconPeople />
        <span>Clients</span>
      </Link>
      <Link href="/app/settings" className="tab" aria-current={current("/app/settings") ? "page" : undefined}>
        <IconSettings />
        <span>Settings</span>
      </Link>
    </>
  );

  return (
    <div className="shell">
      <aside className="rail">
        <Link href="/app" className="wordmark" style={{ textDecoration: "none", padding: "0 12px 16px" }}>
          IGA&apos;S MAKEOVER
        </Link>
        {tabs.slice(0, 2).map((tab) => (
          <Link key={tab.href} href={tab.href} className="tab" aria-current={current(tab.href) ? "page" : undefined}>
            <tab.icon />
            <span>{tab.label}</span>
          </Link>
        ))}
        <Link href="/app/bookings/new" className="tab-new">
          <IconPlus size={18} />
          New booking
        </Link>
        {tabs.slice(2).map((tab) => (
          <Link key={tab.href} href={tab.href} className="tab" aria-current={current(tab.href) ? "page" : undefined}>
            <tab.icon />
            <span>{tab.label}</span>
          </Link>
        ))}
        <Link href="/app/notifications" className="tab" style={{ marginTop: "auto" }} aria-current={path.startsWith("/app/notifications") ? "page" : undefined}>
          <span>Notifications{unread ? ` · ${unread}` : ""}</span>
        </Link>
      </aside>
      <div className={bare ? "" : "with-tabs"}>{children}</div>
      {bare ? null : (
        <nav className="app-nav" aria-label="App">
          {links}
        </nav>
      )}
    </div>
  );
}
