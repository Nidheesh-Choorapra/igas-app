"use client";

import Link from "next/link";
import { useState } from "react";
import { IconBell, IconTheme } from "@/components/icons";
import { cycleTheme } from "@/components/theme";
import { formatTimeOnly } from "@/lib/format";

type Note = { id: string; title: string; body: string; bookingId: string; createdAt: string; read: boolean };

function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 18) return formatTimeOnly(iso);
  return formatTimeOnly(iso);
}

export function CalendarHeader({
  title,
  prev,
  next,
  unread,
  notes,
}: {
  title: string;
  prev: string;
  next: string;
  unread: number;
  notes: Note[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <header style={{ padding: "20px 16px 12px", display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="wordmark">IGA&apos;S MAKEOVER</span>
          <h1 className="display" style={{ margin: 0, fontSize: 28, lineHeight: 1.1 }}>{title}</h1>
        </div>
        <Link href={prev} aria-label="Previous month" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)", textDecoration: "none", fontSize: 22 }}>‹</Link>
        <Link href={next} aria-label="Next month" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)", textDecoration: "none", fontSize: 22 }}>›</Link>
        <button
          type="button"
          aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
          onClick={() => setOpen((value) => !value)}
          style={{ width: 44, height: 44, border: "1px solid var(--line)", borderRadius: 999, background: "transparent", color: "var(--ink)", display: "grid", placeItems: "center", position: "relative" }}
        >
          <IconBell />
          {unread ? <span style={{ position: "absolute", top: 6, right: 7, width: 9, height: 9, borderRadius: 999, background: "var(--gold)", border: "2px solid var(--bg)" }} /> : null}
        </button>
        <button type="button" aria-label="Switch theme" onClick={cycleTheme} style={{ width: 44, height: 44, border: "1px solid var(--line)", borderRadius: 999, background: "transparent", color: "var(--gold)", display: "grid", placeItems: "center" }}>
          <IconTheme />
        </button>
      </header>
      {open ? (
        <>
          <button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", border: 0, zIndex: 30 }} />
          <div role="dialog" aria-label="Notifications" style={{ position: "fixed", left: 12, right: 12, top: 72, zIndex: 31, maxWidth: 480, margin: "0 auto", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 6, boxShadow: "var(--shadow-soft)", padding: 16, display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2 className="display" style={{ margin: 0, fontSize: 20 }}>Notifications</h2>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} style={{ width: 44, height: 44, border: 0, background: "transparent", color: "var(--ink-muted)", fontSize: 22 }}>×</button>
            </div>
            {notes.length === 0 ? <p className="muted" style={{ margin: "8px 0" }}>No notifications yet.</p> : null}
            {notes.map((note) => (
              <Link key={note.id} href={note.bookingId ? `/app/bookings/${note.bookingId}` : "/app/notifications"} style={{ textDecoration: "none", padding: "12px 0", borderTop: "1px solid var(--line)", display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontWeight: 500 }}>{note.title}</span>
                <span className="muted" style={{ fontSize: 12 }}>{note.body} · {ago(note.createdAt)}</span>
              </Link>
            ))}
            <Link href="/app/notifications" style={{ paddingTop: 8, color: "var(--gold-text)", fontSize: 13 }}>All notifications</Link>
          </div>
        </>
      ) : null}
    </>
  );
}
