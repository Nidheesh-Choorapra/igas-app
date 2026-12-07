import Link from "next/link";
import { StatusMark } from "@/components/status-mark";
import { listBookings } from "@/lib/bookings";
import {
  balanceCaption,
  CATEGORY_LABEL,
  type Category,
  dayOfMonth,
  formatDaySpan,
  formatMonthLabel,
  formatReadyBy,
  daysInMonth,
  formatWeekdayShort,
  pad,
  personsLabel,
  type Status,
  STATUS_LABEL,
} from "@/lib/format";

export const dynamic = "force-dynamic";

const filters: { id: string; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "lead", label: "Lead" },
  { id: "advance", label: "Advance paid" },
  { id: "confirmed", label: "Confirmed" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string; month?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const status = params.status || "upcoming";
  const month = /^\d{4}-\d{2}$/.test(params.month || "") ? params.month! : "";
  const data = await listBookings({
    status,
    category: params.category,
    from: month ? `${month}-01` : undefined,
    to: month ? `${month}-${pad(daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7))))}` : undefined,
    q: params.q,
    page: Number(params.page || 1),
  });
  const groups: { month: string; items: typeof data.items }[] = [];
  for (const item of data.items) {
    const label = formatMonthLabel(item.eventDate);
    const group = groups.find((entry) => entry.month === label);
    if (group) group.items.push(item);
    else groups.push({ month: label, items: [item] });
  }
  const query = (patch: Record<string, string>) => {
    const next = new URLSearchParams();
    const merged = { status, category: params.category || "", month, q: params.q || "", ...patch };
    for (const [key, value] of Object.entries(merged)) if (value) next.set(key, value);
    const text = next.toString();
    return text ? `/app/bookings?${text}` : "/app/bookings";
  };

  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>
      <header style={{ padding: "20px 16px 8px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
          <div>
            <span className="wordmark">IGA&apos;S MAKEOVER</span>
            <h1 className="h1">Bookings</h1>
          </div>
          <span className="muted">{data.total} {data.total === 1 ? "booking" : "bookings"}</span>
        </div>
        <form action="/app/bookings" style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 46, padding: "0 14px", border: "1px solid var(--line-strong)", borderRadius: 2, background: "var(--surface)" }}>
          <input type="hidden" name="status" value={status} />
          {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
          {month ? <input type="hidden" name="month" value={month} /> : null}
          <input name="q" defaultValue={params.q || ""} placeholder="Search by client name" aria-label="Search bookings by client name" style={{ flex: 1, border: 0, outline: "none", background: "transparent", minHeight: 44 }} />
        </form>
        <div role="group" aria-label="Filter by status" style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
          {filters.map((filter) => (
            <Link key={filter.id} href={query({ status: filter.id === "upcoming" ? "" : filter.id })} className="chip" aria-current={status === filter.id ? "page" : undefined} style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
              {filter.label}
            </Link>
          ))}
        </div>
        <form action="/app/bookings" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <input type="hidden" name="status" value={status === "upcoming" ? "" : status} />
          {params.q ? <input type="hidden" name="q" value={params.q} /> : null}
          <label className="lbl">
            Category
            <select className="fld" name="category" defaultValue={params.category || ""}>
              <option value="">All types</option>
              <option value="bridal">Bridal</option>
              <option value="groom">Groom</option>
              <option value="guest">Guest</option>
              <option value="model_shoot">Model shoot</option>
            </select>
          </label>
          <label className="lbl">
            Month
            <input className="fld" type="month" name="month" defaultValue={month} />
          </label>
          <button className="btn-secondary" type="submit" style={{ gridColumn: "1 / -1" }}>Apply filters</button>
        </form>
      </header>
      <div style={{ padding: "8px 16px 24px", display: "flex", flexDirection: "column", gap: 18 }}>
        {data.items.length === 0 ? (
          <p className="muted" style={{ margin: "24px 0", padding: 24, border: "1px dashed var(--line)", borderRadius: 6, textAlign: "center" }}>
            No bookings match. Try another filter or name.
          </p>
        ) : null}
        {groups.map((group) => (
          <section key={group.month} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h2 className="kick">{group.month}</h2>
            {group.items.map((booking) => {
              const caption = balanceCaption(booking.status, booking.balanceDue, booking.days.length > 1);
              return (
                <Link key={booking.id} href={`/app/bookings/${booking.id}`} style={{ textDecoration: "none", display: "grid", gridTemplateColumns: "48px minmax(0, 1fr)", gap: 14, alignItems: "start", padding: 14, background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 6 }}>
                  <span style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 2 }}>
                    <span className="display" style={{ fontSize: 26 }}>{dayOfMonth(booking.eventDate)}</span>
                    <span className="muted" style={{ fontSize: 11, letterSpacing: "0.08em" }}>{booking.days.length > 1 ? `${booking.days.length} DAYS` : formatWeekdayShort(booking.eventDate)}</span>
                  </span>
                  <span style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span className="display" style={{ fontSize: 19, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: booking.status === "cancelled" ? "line-through" : "none", color: booking.status === "cancelled" ? "var(--ink-muted)" : "inherit" }}>{booking.client.name}</span>
                      <span className="mark-word"><StatusMark status={booking.status as Status} />{STATUS_LABEL[booking.status]}</span>
                    </span>
                    <span className="muted" style={{ fontSize: 13 }}>{booking.days.length > 1 ? `${formatDaySpan(booking.days.map((day) => day.eventDate))} · ${CATEGORY_LABEL[booking.category as Category]}` : `${CATEGORY_LABEL[booking.category as Category]} · ${personsLabel(booking.persons)} · ready by ${formatReadyBy(booking.readyBy)}`}</span>
                    <span className="muted" style={{ fontSize: 13 }}>{booking.location}</span>
                    <span style={{ fontSize: 12, fontWeight: 500, color: caption.tone === "gold" ? "var(--gold-text)" : "var(--ink-muted)" }}>{caption.text}</span>
                  </span>
                </Link>
              );
            })}
          </section>
        ))}
        {data.total > data.pageSize ? (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {data.page > 1 ? <Link href={query({ page: String(data.page - 1) })} className="gold-text">Previous</Link> : <span />}
            {data.page * data.pageSize < data.total ? <Link href={query({ page: String(data.page + 1) })} className="gold-text">Next</Link> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
