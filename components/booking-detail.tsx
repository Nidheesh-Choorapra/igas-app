"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconBack, IconDownload, IconTheme } from "@/components/icons";
import { StatusMark } from "@/components/status-mark";
import { cycleTheme } from "@/components/theme";
import {
  CATEGORY_LABEL,
  formatDateTime,
  formatDaySpan,
  formatINR,
  formatLongDate,
  formatMediumDate,
  formatReadyBy,
  formatShortDate,
  toIsoDate,
  KIND_LABEL,
  MODE_LABEL,
  personsLabel,
  safeHttpUrl,
  serviceLineLabel,
  serviceTotals,
  STATUS_LABEL,
  type Status,
} from "@/lib/format";
import type { BookingView } from "@/lib/serialize";

const steps: Status[] = ["lead", "advance", "confirmed", "completed"];

function noteFor(booking: BookingView) {
  if (booking.status === "cancelled") return booking.cancelledReason || "Cancelled. The advance stays recorded.";
  if (booking.status === "completed" && booking.balanceDue > 0) return "Work marked done. A balance is still due.";
  if (booking.status === "completed") return "Work done and balance received.";
  if (booking.status === "confirmed") {
    return booking.days.length > 1
      ? "Agreement signed. Balance is collected on the first day of work."
      : "Agreement signed. Balance is collected on the day of work.";
  }
  if (booking.status === "advance") return "Slot held. Confirmed once the agreement is signed.";
  return "Enquiry logged. Nothing paid yet.";
}

export function BookingDetail({ booking, studioReady }: { booking: BookingView; studioReady: boolean }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const several = booking.days.length > 1;
  const current = steps.indexOf(booking.status);
  const first = booking.client.name.split(" ")[0];

  useEffect(() => {
    setLink(sessionStorage.getItem(`iga-link-${booking.id}`) || "");
  }, [booking.id]);

  async function send(url: string, init: RequestInit) {
    setError("");
    setBusy(true);
    try {
      const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init.headers } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Something went wrong. Try again.");
      if (data.url) {
        sessionStorage.setItem(`iga-link-${booking.id}`, data.url);
        setLink(data.url);
      }
      setPayOpen(false);
      setCancelOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <header style={{ padding: "12px 8px 12px 4px", display: "flex", alignItems: "center", gap: 4, borderBottom: "1px solid var(--line)" }}>
        <Link href="/app" aria-label="Back to calendar" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)" }}>
          <IconBack />
        </Link>
        <span style={{ flex: 1, fontSize: 13, color: "var(--ink-muted)", letterSpacing: "0.06em" }}>Booking · {booking.ref}</span>
        <Link href={`/app/bookings/${booking.id}/edit`} className="btn-quiet">Edit</Link>
        <button type="button" aria-label="Switch theme" onClick={cycleTheme} style={{ width: 44, height: 44, border: 0, background: "transparent", color: "var(--gold)", display: "grid", placeItems: "center" }}>
          <IconTheme />
        </button>
      </header>
      <div style={{ padding: "20px 16px 40px", display: "flex", flexDirection: "column", gap: 16 }}>
        <section style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <p className="kick">{CATEGORY_LABEL[booking.category].toUpperCase()} · {several ? `${booking.days.length} DAYS` : personsLabel(booking.persons).toUpperCase()}</p>
          <h1 className="display" style={{ margin: 0, fontSize: 34, lineHeight: 1.1, textDecoration: booking.status === "cancelled" ? "line-through" : "none", color: booking.status === "cancelled" ? "var(--ink-muted)" : "inherit" }}>
            {booking.client.name}
          </h1>
          <p style={{ margin: 0 }}>{formatDaySpan(booking.days.map((day) => day.eventDate))}</p>
          {booking.status === "completed" && booking.balanceDue > 0 ? <p className="gold-text" style={{ margin: 0 }}>Balance due</p> : null}
        </section>

        <section className="card" aria-label="Status">
          {booking.status === "cancelled" ? (
            <span className="mark-word" style={{ color: "var(--ink)" }}><StatusMark status="cancelled" /> Cancelled</span>
          ) : (
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
              {steps.map((step, index) => (
                <li key={step} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <span style={{ display: "block", height: 3, borderRadius: 2, background: index <= current ? "var(--gold)" : "var(--line)" }} />
                  <span style={{ fontSize: 12, fontWeight: index === current ? 500 : 400, color: index === current ? "var(--ink)" : "var(--ink-muted)" }}>{STATUS_LABEL[step]}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>{noteFor(booking)}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {booking.status === "advance" ? (
              <button type="button" className="btn-secondary" style={{ width: "auto", padding: "0 14px" }} disabled={busy} onClick={() => send(`/api/bookings/${booking.id}/status`, { method: "POST", body: JSON.stringify({ status: "confirmed" }) })}>Mark confirmed</button>
            ) : null}
            {booking.status === "confirmed" || booking.status === "advance" ? (
              <button type="button" className="btn-secondary" style={{ width: "auto", padding: "0 14px" }} disabled={busy} onClick={() => send(`/api/bookings/${booking.id}/status`, { method: "POST", body: JSON.stringify({ status: "completed" }) })}>Mark completed</button>
            ) : null}
            {booking.status !== "completed" && booking.status !== "cancelled" ? (
              <button type="button" className="btn-quiet" onClick={() => setCancelOpen((value) => !value)}>Cancel booking</button>
            ) : null}
          </div>
          {cancelOpen ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const reason = String(new FormData(event.currentTarget).get("reason") || "");
                void send(`/api/bookings/${booking.id}/status`, { method: "POST", body: JSON.stringify({ status: "cancelled", reason }) });
              }}
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
            >
              <label className="lbl">Reason<input className="fld" name="reason" required /></label>
              <button className="btn-danger" type="submit" disabled={busy}>Confirm cancellation</button>
            </form>
          ) : null}
        </section>

        {booking.days.map((day, index) => {
          const totals = serviceTotals(day.serviceLines);
          const map = safeHttpUrl(day.mapUrl);
          return (
            <section className="card" key={`${day.eventDate}-${index}`}>
              <p className="kick">{several ? `DAY ${index + 1}` : "SERVICES"}</p>
              <div className="row"><span>{formatLongDate(day.eventDate)}</span><span>ready by {formatReadyBy(day.readyBy)}</span></div>
              <p className="muted" style={{ margin: 0 }}>
                {day.location}
                {map ? <> · <a href={map} style={{ color: "var(--gold-text)" }} target="_blank" rel="noreferrer">Open map</a></> : null}
              </p>
              {day.serviceLines.map((line, lineIndex) => (
                <div className="row" key={lineIndex}><span>{serviceLineLabel(line)}</span><span>× {line.count}</span></div>
              ))}
              <div className="row muted" style={{ borderTop: "1px solid var(--line)", paddingTop: 12, fontSize: 13 }}>
                <span>Makeup {totals.makeup} · Hair {totals.hair} · Saree {totals.saree}</span>
                <span>{personsLabel(totals.persons)}</span>
              </div>
            </section>
          );
        })}

        <section className="card">
          <p className="kick">PAYMENTS</p>
          <div className="row"><span>Total</span><span className="display" style={{ fontSize: 20 }}>{formatINR(booking.totalAmount)}</span></div>
          {booking.payments.map((payment) => (
            <div className="row" key={payment.id}>
              <span>
                {KIND_LABEL[payment.kind]} {payment.kind === "advance" ? <span className="muted">(non-refundable)</span> : null}
                <br />
                <span className="muted" style={{ fontSize: 12 }}>{MODE_LABEL[payment.mode]} · {formatMediumDate(payment.paidOn)}{payment.reference ? ` · ref ${payment.reference}` : ""}</span>
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="display" style={{ fontSize: 20 }}>{formatINR(payment.amount)}</span>
                <button type="button" aria-label="Remove this payment" className="btn-quiet" style={{ minHeight: 32, padding: 0 }} disabled={busy} onClick={() => send(`/api/bookings/${booking.id}/payments/${payment.id}`, { method: "DELETE", body: "{}" })}>×</button>
              </span>
            </div>
          ))}
          <div className="row" style={{ borderTop: "1px solid var(--line)", paddingTop: 12 }}>
            <span>{booking.balanceDue > 0 ? `Balance due on ${formatShortDate(booking.eventDate)}${several ? ", the first day" : ""}` : booking.balanceDue < 0 ? "Overpaid" : "Balance received"}</span>
            <span className="display gold-text" style={{ fontSize: 26 }}>{formatINR(Math.abs(booking.balanceDue))}</span>
          </div>
          {booking.balanceDue > 0 && booking.status !== "cancelled" ? (
            <button type="button" className="btn-secondary" onClick={() => setPayOpen((value) => !value)}>Record balance payment</button>
          ) : null}
          {booking.status === "lead" ? (
            <button type="button" className="btn-secondary" onClick={() => setPayOpen(true)}>Record advance</button>
          ) : null}
          {payOpen ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void send(`/api/bookings/${booking.id}/payments`, {
                  method: "POST",
                  body: JSON.stringify({
                    kind: form.get("kind"),
                    amount: Number(String(form.get("amount") || "").replace(/[^\d]/g, "")),
                    mode: form.get("mode"),
                    paidOn: form.get("paidOn"),
                    reference: form.get("reference"),
                  }),
                });
              }}
              style={{ display: "flex", flexDirection: "column", gap: 10 }}
            >
              <label className="lbl">
                Kind
                <select className="fld" name="kind" defaultValue={booking.status === "lead" ? "advance" : "balance"}>
                  <option value="advance">Advance, non-refundable</option>
                  <option value="balance">Balance</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="lbl">Amount (₹)<input className="fld" name="amount" inputMode="numeric" defaultValue={booking.balanceDue > 0 ? booking.balanceDue : ""} required /></label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label className="lbl">Paid by
                  <select className="fld" name="mode"><option value="upi">UPI</option><option value="cash">Cash</option><option value="bank">Bank transfer</option></select>
                </label>
                <label className="lbl">On<input className="fld" type="date" name="paidOn" defaultValue={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })} required /></label>
              </div>
              <label className="lbl">Reference<input className="fld" name="reference" /></label>
              <button className="btn-primary" type="submit" disabled={busy}>Save payment</button>
            </form>
          ) : null}
        </section>

        <section className="card">
          <p className="kick">AGREEMENT</p>
          {!booking.agreement || booking.agreement.status === "revoked" ? (
            <>
              <p className="muted" style={{ margin: 0 }}>
                Create a private link for {first} to read and sign. They see a thank-you message after signing. You get notified and can download the PDF.
              </p>
              {!studioReady ? <p className="err">Add the studio address in Settings before creating an agreement.</p> : null}
              <button type="button" className="btn-primary" disabled={busy || !studioReady} onClick={() => send(`/api/bookings/${booking.id}/agreement`, { method: "POST" })}>Create agreement link</button>
            </>
          ) : null}
          {booking.agreement?.status === "sent" ? (
            <>
              <div className="row"><span>Link sent</span><span className="muted" style={{ fontSize: 12 }}>Waiting for signature · expires {formatMediumDate(toIsoDate(booking.agreement.expiresAt))}</span></div>
              {link ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid var(--line-strong)", borderRadius: 2, paddingLeft: 12 }}>
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, color: "var(--ink-muted)" }}>{link.replace(/^https?:\/\//, "")}</span>
                  <button type="button" onClick={() => void copy()} style={{ minHeight: 44, padding: "0 14px", border: 0, borderLeft: "1px solid var(--line-strong)", background: "transparent", color: "var(--gold-text)", letterSpacing: "0.12em", fontWeight: 500 }}>{copied ? "COPIED" : "COPY"}</button>
                </div>
              ) : (
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>The link is shown only when it is created. Issue a new one if you need to copy it again.</p>
              )}
              {link ? <a href={link} target="_blank" rel="noreferrer" style={{ color: "var(--gold-text)", fontSize: 13 }}>Preview what {first} sees</a> : null}
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => send(`/api/bookings/${booking.id}/agreement`, { method: "POST" })}>Issue a new link</button>
              <button type="button" className="btn-quiet" disabled={busy} onClick={() => { sessionStorage.removeItem(`iga-link-${booking.id}`); setLink(""); void send(`/api/bookings/${booking.id}/agreement`, { method: "DELETE" }); }}>Revoke link</button>
            </>
          ) : null}
          {booking.agreement?.status === "signed" ? (
            <>
              <div className="row">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><StatusMark status="confirmed" />Signed by {booking.agreement.signedName || booking.client.name}</span>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: 12 }}>
                {booking.agreement.signedAt ? formatDateTime(booking.agreement.signedAt) : ""}
                {booking.agreement.signerIp ? ` · ${booking.agreement.signerIp}` : ""} · signature, typed name and timestamp recorded
              </p>
              <a className="btn-primary" href={`/api/bookings/${booking.id}/agreement/pdf`} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                <IconDownload /> Download PDF
              </a>
            </>
          ) : null}
        </section>

        <section className="card">
          <p className="kick">CLIENT</p>
          <div className="row"><span className="muted">Phone</span><span>{booking.client.phone || "—"}</span></div>
          <div className="row"><span className="muted">Instagram</span><span>{booking.client.instagram ? `@${booking.client.instagram}` : "—"}</span></div>
          <div className="row"><span className="muted">Email</span><span>{booking.client.email || "—"}</span></div>
          <div className="row"><span className="muted">Address</span><span>{booking.client.address || "—"}</span></div>
          <Link href={`/app/clients/${booking.client.id}`} style={{ color: "var(--gold-text)", fontSize: 13 }}>Open client</Link>
        </section>

        {booking.notes ? (
          <section className="card">
            <p className="kick">NOTES</p>
            <p style={{ margin: 0, lineHeight: "22px" }}>{booking.notes}</p>
          </section>
        ) : null}
        {error ? <p className="err" role="alert">{error}</p> : null}
      </div>
    </div>
  );
}
