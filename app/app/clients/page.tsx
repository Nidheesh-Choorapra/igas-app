import Link from "next/link";
import { listClients } from "@/lib/bookings";
import { initials } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const clients = await listClients(q);
  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>
      <header style={{ padding: "20px 16px 8px", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
          <div>
            <span className="wordmark">IGA&apos;S MAKEOVER</span>
            <h1 className="h1">Clients</h1>
          </div>
          <Link href="/app/clients/new" className="btn-secondary" style={{ width: "auto", minHeight: 44, padding: "0 14px", display: "inline-flex", alignItems: "center" }}>+ Add client</Link>
        </div>
        <form action="/app/clients" style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 46, padding: "0 14px", border: "1px solid var(--line-strong)", borderRadius: 2, background: "var(--surface)" }}>
          <input name="q" defaultValue={q} placeholder="Search name, Instagram or email" aria-label="Search clients" style={{ flex: 1, border: 0, outline: "none", background: "transparent", minHeight: 44 }} />
        </form>
      </header>
      {clients.length === 0 ? (
        <p className="muted" style={{ margin: 16, padding: 24, border: "1px dashed var(--line)", borderRadius: 6, textAlign: "center" }}>No clients yet.</p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: "4px 16px 24px" }}>
          {clients.map((client) => (
            <li key={client.id}>
              <Link href={`/app/clients/${client.id}`} style={{ display: "grid", gridTemplateColumns: "44px minmax(0, 1fr) auto", gap: 14, alignItems: "center", padding: "14px 0", borderBottom: "1px solid var(--line)", textDecoration: "none" }}>
                <span style={{ width: 44, height: 44, borderRadius: 999, border: "1px solid var(--gold)", display: "grid", placeItems: "center", fontFamily: "var(--font-display-face), Georgia, serif", color: "var(--gold-text)" }}>{initials(client.name)}</span>
                <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <span className="display" style={{ fontSize: 18 }}>{client.name}</span>
                  <span className="muted" style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {[client.instagram ? `@${client.instagram}` : "", client.email].filter(Boolean).join(" · ") || "No contact saved"}
                  </span>
                </span>
                <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, fontSize: 12, color: "var(--ink-muted)" }}>
                  <span>{client.bookingCount} {client.bookingCount === 1 ? "booking" : "bookings"}</span>
                  {client.nextLabel ? <span className="gold-text">{client.nextLabel}</span> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
