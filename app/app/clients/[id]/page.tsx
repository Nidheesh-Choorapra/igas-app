import Link from "next/link";
import { IconBack } from "@/components/icons";
import { StatusMark } from "@/components/status-mark";
import { getClient } from "@/lib/bookings";
import { CATEGORY_LABEL, formatDaySpan, formatMediumDate, initials, personsLabel, STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client, bookings } = await getClient(id);
  const since = client.createdAt
    ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(client.createdAt))
    : "";
  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <header style={{ padding: "12px 8px 12px 4px", display: "flex", alignItems: "center", gap: 4, borderBottom: "1px solid var(--line)" }}>
        <Link href="/app/clients" aria-label="Back to clients" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)" }}>
          <IconBack />
        </Link>
        <span style={{ flex: 1, color: "var(--ink-muted)", letterSpacing: "0.06em", fontSize: 13 }}>Client</span>
        <Link href={`/app/clients/${client.id}/edit`} className="btn-quiet">Edit</Link>
      </header>
      <div style={{ padding: "24px 16px 32px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ width: 64, height: 64, borderRadius: 999, border: "1px solid var(--gold)", display: "grid", placeItems: "center", fontFamily: "var(--font-display-face), Georgia, serif", fontSize: 24, color: "var(--gold-text)" }}>{initials(client.name)}</span>
          <div>
            <h1 className="h1">{client.name}</h1>
            {since ? <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>Client since {since}</p> : null}
          </div>
        </div>
        <section className="card" style={{ padding: "6px 16px" }}>
          <div className="row" style={{ padding: "10px 0" }}><span className="muted">Phone</span><span>{client.phone || "—"}</span></div>
          <div className="row" style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}><span className="muted">Instagram</span><span>{client.instagram ? `@${client.instagram}` : "—"}</span></div>
          <div className="row" style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}><span className="muted">Email</span><span>{client.email || "—"}</span></div>
          <div className="row" style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}><span className="muted">Address</span><span>{client.address || "—"}</span></div>
        </section>
        {client.notes ? <p style={{ margin: 0 }}>{client.notes}</p> : null}
        <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 className="kick">BOOKINGS</h2>
          {bookings.length === 0 ? <p className="muted" style={{ margin: 0 }}>No bookings yet.</p> : null}
          {bookings.map((booking) => (
            <Link key={booking.id} href={`/app/bookings/${booking.id}`} style={{ textDecoration: "none", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 16px", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 6 }}>
              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontWeight: 500 }}>{booking.days.length > 1 ? formatDaySpan(booking.days.map((day) => day.eventDate)) : formatMediumDate(booking.eventDate)}</span>
                <span className="muted" style={{ fontSize: 13 }}>{CATEGORY_LABEL[booking.category]} · {booking.days.length > 1 ? `${booking.days.length} days` : personsLabel(booking.persons)}</span>
              </span>
              <span className="mark-word" style={{ textDecoration: booking.status === "cancelled" ? "line-through" : "none" }}>
                <StatusMark status={booking.status} />
                {STATUS_LABEL[booking.status]}
              </span>
            </Link>
          ))}
        </section>
        <Link href={`/app/bookings/new?client=${client.id}`} className="btn-primary">New booking for {client.name.split(" ")[0]}</Link>
      </div>
    </div>
  );
}
