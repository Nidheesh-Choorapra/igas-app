import Link from "next/link";
import { CalendarHeader } from "@/components/calendar-header";
import { StatusBadge, StatusMark } from "@/components/status-mark";
import { IconPin } from "@/components/icons";
import { calendarMonth } from "@/lib/bookings";
import {
  CATEGORY_LABEL,
  currentMonth,
  daysInMonth,
  formatDayHeading,
  formatMonthTitle,
  formatReadyBy,
  mondayIndex,
  personsLabel,
  servicesSummary,
  todayIso,
  type Status,
} from "@/lib/format";
import { recentNotifications } from "@/lib/notify";

export const dynamic = "force-dynamic";

function shiftMonth(month: string, delta: number) {
  const [year, mon] = month.split("-").map(Number);
  return new Date(Date.UTC(year, mon - 1 + delta, 1)).toISOString().slice(0, 7);
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string; day?: string }> }) {
  const params = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(params.month || "") ? params.month! : currentMonth();
  const today = todayIso();
  const [year, mon] = month.split("-").map(Number);
  const count = daysInMonth(year, mon);
  const requested = Number(params.day || (month === today.slice(0, 7) ? today.slice(8, 10) : "1"));
  const selected = Math.min(count, Math.max(1, requested || 1));
  const selectedIso = `${month}-${String(selected).padStart(2, "0")}`;
  const [items, inbox] = await Promise.all([calendarMonth(month), recentNotifications(6)]);
  const lead = mondayIndex(`${month}-01`);
  const dayItems = items.filter((item) => item.eventDate === selectedIso);
  const dayCount = new Set(dayItems.map((item) => item.id)).size;

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <CalendarHeader
        title={formatMonthTitle(month)}
        prev={`/app?month=${shiftMonth(month, -1)}`}
        next={`/app?month=${shiftMonth(month, 1)}`}
        unread={inbox.unread}
        notes={inbox.items}
      />
      <div aria-label="Legend" style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", padding: "0 16px 12px", fontSize: 12, color: "var(--ink-muted)" }}>
        {(["lead", "advance", "confirmed", "completed"] as Status[]).map((status) => (
          <span key={status} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <StatusMark status={status} />
            {status === "lead" ? "Lead" : status === "advance" ? "Advance paid" : status === "confirmed" ? "Confirmed" : "Completed"}
          </span>
        ))}
      </div>
      <div style={{ padding: "0 12px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", textAlign: "center", fontSize: 11, fontWeight: 500, letterSpacing: "0.08em", color: "var(--ink-muted)" }}>
          {["M", "T", "W", "T", "F", "S", "S"].map((label, index) => (
            <span key={`${label}${index}`}>{label}</span>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 2 }}>
          {Array.from({ length: lead }, (_, index) => (
            <span key={`blank-${index}`} style={{ height: 52 }} />
          ))}
          {Array.from({ length: count }, (_, index) => {
            const day = index + 1;
            const iso = `${month}-${String(day).padStart(2, "0")}`;
            const seen = new Set<string>();
            const marks = items.filter((item) => {
              if (item.eventDate !== iso || seen.has(item.id)) return false;
              seen.add(item.id);
              return true;
            });
            const on = day === selected;
            const isToday = iso === today;
            return (
              <Link
                key={iso}
                href={`/app?month=${month}&day=${day}`}
                aria-label={`${day} ${formatMonthTitle(month)}${marks.length ? `, ${marks.length} booking${marks.length > 1 ? "s" : ""}` : ""}`}
                aria-current={on ? "date" : undefined}
                style={{
                  height: 52,
                  borderRadius: 6,
                  textDecoration: "none",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                  background: on ? "var(--gold-soft)" : "transparent",
                  border: on ? "1px solid var(--gold)" : "1px solid transparent",
                  color: "var(--ink)",
                }}
              >
                <span style={{ fontWeight: isToday || on ? 500 : 400, fontSize: 15, color: isToday ? "var(--gold-text)" : "inherit", textDecoration: isToday ? "underline" : "none", textUnderlineOffset: 4 }}>
                  {day}
                </span>
                <span style={{ display: "flex", gap: 3, height: 8, justifyContent: "center" }}>
                  {marks.slice(0, 4).map((mark) => (
                    <StatusMark key={mark.id} status={mark.status} size={7} />
                  ))}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <section style={{ padding: "16px 16px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <h2 className="display" style={{ margin: 0, fontSize: 20 }}>{formatDayHeading(selectedIso)}</h2>
          <span className="muted" style={{ fontSize: 12 }}>{dayCount ? `${dayCount} ${dayCount === 1 ? "booking" : "bookings"}` : ""}</span>
        </div>
        {dayItems.length === 0 ? (
          <p className="muted" style={{ margin: 0, padding: 20, border: "1px dashed var(--line)", borderRadius: 6, textAlign: "center" }}>
            No work on this day.
          </p>
        ) : null}
        {dayItems.map((item) => (
          <Link key={`${item.id}-${item.session}`} href={`/app/bookings/${item.id}`} style={{ textDecoration: "none", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 6, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span className="display" style={{ fontSize: 20 }}>{item.clientName}</span>
              <StatusBadge status={item.status} />
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              {CATEGORY_LABEL[item.category]} · {personsLabel(item.persons)} · ready by {formatReadyBy(item.readyBy)}
            </span>
            <span style={{ fontSize: 13 }}>{servicesSummary(item.serviceLines)}</span>
            <span className="muted" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}>
              <IconPin />
              {item.location}
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
