"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconBack, IconCalendar, IconPen } from "@/components/icons";
import { addDays, formatShortDate, formatTimeOnly, todayIso, toIsoDate } from "@/lib/format";

type Item = { id: string; type: string; bookingId: string; title: string; body: string; read: boolean; createdAt: string };

function groupOf(iso: string) {
  const day = toIsoDate(iso);
  if (day === todayIso()) return "TODAY";
  if (day === addDays(todayIso(), -1)) return "YESTERDAY";
  return "EARLIER";
}

function whenLabel(iso: string) {
  const day = toIsoDate(iso);
  if (day === todayIso() || day === addDays(todayIso(), -1)) return formatTimeOnly(iso);
  return formatShortDate(day);
}

export function NotificationsScreen({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const unread = items.some((item) => !item.read);

  async function mark(body: { all: true } | { id: string }) {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setItems((current) =>
      current.map((item) => ("all" in body || item.id === body.id ? { ...item, read: true } : item)),
    );
    router.refresh();
  }

  const groups: { label: string; items: Item[] }[] = [];
  for (const item of items) {
    const label = groupOf(item.createdAt);
    const group = groups.find((entry) => entry.label === label);
    if (group) group.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <header style={{ padding: "12px 8px 12px 4px", display: "flex", alignItems: "center", gap: 4, borderBottom: "1px solid var(--line)" }}>
        <Link href="/app" aria-label="Back to calendar" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)" }}>
          <IconBack />
        </Link>
        <h1 className="h2" style={{ flex: 1 }}>Notifications</h1>
        <button type="button" className="btn-quiet" disabled={!unread} onClick={() => void mark({ all: true })} style={{ fontSize: 11, letterSpacing: "0.12em" }}>
          Mark all read
        </button>
      </header>
      <div style={{ padding: "16px 16px 40px", display: "flex", flexDirection: "column", gap: 22 }}>
        {items.length === 0 ? <p className="muted" style={{ textAlign: "center" }}>No notifications yet.</p> : null}
        {groups.map((group) => (
          <section key={group.label} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h2 className="kick">{group.label}</h2>
            {group.items.map((item) => (
              <Link
                key={item.id}
                href={item.bookingId ? `/app/bookings/${item.bookingId}` : "/app"}
                onClick={() => void mark({ id: item.id })}
                style={{
                  position: "relative",
                  textDecoration: "none",
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                  padding: "14px 14px 14px 22px",
                  borderRadius: 6,
                  border: "1px solid var(--line)",
                  background: item.read ? "var(--surface)" : "var(--gold-soft)",
                }}
              >
                {!item.read ? <span aria-label="Unread" style={{ position: "absolute", top: 18, left: 8, width: 7, height: 7, borderRadius: 999, background: "var(--gold)" }} /> : null}
                <span style={{ width: 40, height: 40, borderRadius: 999, border: "1px solid var(--line)", display: "grid", placeItems: "center", color: "var(--gold)", flex: "none" }}>
                  {item.type === "balance_due" ? <span style={{ fontWeight: 500 }}>₹</span> : item.type === "lead_created" ? <span style={{ width: 14, height: 14, borderRadius: 999, border: "1.5px dashed var(--gold)" }} /> : item.type.includes("agreement") || item.type === "agreement_signed" || item.type === "agreement_expiring" ? <IconPen /> : <IconCalendar size={18} />}
                </span>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ fontWeight: 500 }}>{item.title}</span>
                    <span className="muted" style={{ flex: "none", fontSize: 12 }}>{whenLabel(item.createdAt)}</span>
                  </span>
                  <span className="muted" style={{ fontSize: 13 }}>{item.body}</span>
                </span>
              </Link>
            ))}
          </section>
        ))}
        <p className="muted" style={{ margin: "8px 0 0", textAlign: "center", fontSize: 12 }}>Notifications older than 60 days are cleared automatically.</p>
      </div>
    </div>
  );
}
