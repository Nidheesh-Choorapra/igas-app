"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconBack, IconTheme } from "@/components/icons";
import { cycleTheme } from "@/components/theme";
import type { WorkDay } from "@/lib/days";
import {
  addDays,
  type Category,
  formatINR,
  serviceLineLabel,
  serviceTotals,
  type Status,
  todayIso,
} from "@/lib/format";
import type { ClientView } from "@/lib/serialize";

type Line = { makeup: boolean; hair: boolean; saree: boolean; count: number };
type Day = WorkDay;

function startingDays(initial?: {
  days?: Day[];
  eventDate?: string;
  readyBy?: string;
  location?: string;
  mapUrl?: string;
  serviceLines?: Line[];
}): Day[] {
  if (initial?.days?.length) {
    return initial.days.map((day) => ({
      ...day,
      serviceLines: day.serviceLines.map((line) => ({ ...line })),
    }));
  }
  return [
    {
      eventDate: initial?.eventDate || todayIso(),
      readyBy: initial?.readyBy || "08:00",
      location: initial?.location || "",
      mapUrl: initial?.mapUrl || "",
      serviceLines: initial?.serviceLines?.length
        ? initial.serviceLines.map((line) => ({ ...line }))
        : [{ makeup: true, hair: false, saree: false, count: 1 }],
    },
  ];
}

const categories: { id: Category; label: string }[] = [
  { id: "bridal", label: "Bridal" },
  { id: "groom", label: "Groom" },
  { id: "guest", label: "Guest" },
  { id: "model_shoot", label: "Model shoot" },
];

export function BookingForm({
  mode,
  clients,
  bookingId,
  signed,
  linkSent,
  alreadyPaid = 0,
  initial,
}: {
  mode: "create" | "edit";
  clients: ClientView[];
  bookingId?: string;
  signed?: boolean;
  linkSent?: boolean;
  alreadyPaid?: number;
  initial?: {
    status: Status;
    clientId: string;
    category: Category;
    eventDate: string;
    readyBy: string;
    location: string;
    mapUrl: string;
    serviceLines: Line[];
    days?: Day[];
    totalAmount: number;
    notes: string;
    name: string;
    phone: string;
    instagram: string;
    email: string;
    address: string;
  };
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"lead" | "advance" | "confirmed">(
    initial && initial.status !== "completed" && initial.status !== "cancelled" ? initial.status : "lead",
  );
  const [clientId, setClientId] = useState(initial?.clientId || "");
  const [name, setName] = useState(initial?.name || "");
  const [phone, setPhone] = useState(initial?.phone || "");
  const [instagram, setInstagram] = useState(initial?.instagram || "");
  const [email, setEmail] = useState(initial?.email || "");
  const [address, setAddress] = useState(initial?.address || "");
  const [category, setCategory] = useState<Category>(initial?.category || "bridal");
  const [days, setDays] = useState<Day[]>(() => startingDays(initial));
  const [total, setTotal] = useState(initial ? String(initial.totalAmount) : "");
  const [advance, setAdvance] = useState("");
  const [modePay, setModePay] = useState<"upi" | "cash" | "bank">("upi");
  const [paidOn, setPaidOn] = useState(todayIso());
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState(initial?.notes || "");
  const [createAgreement, setCreateAgreement] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const totalAmount = Number(total.replace(/[^\d]/g, "")) || 0;
  const advanceAmount = Number(advance.replace(/[^\d]/g, "")) || 0;
  const balance = totalAmount - (mode === "create" ? advanceAmount : alreadyPaid);

  function pickClient(id: string) {
    setClientId(id);
    const client = clients.find((item) => item.id === id);
    if (!client) {
      setName("");
      setPhone("");
      setInstagram("");
      setEmail("");
      setAddress("");
      return;
    }
    setName(client.name);
    setPhone(client.phone);
    setInstagram(client.instagram);
    setEmail(client.email);
    setAddress(client.address);
  }

  function patchDay(index: number, patch: Partial<Day>) {
    setDays((current) => current.map((day, i) => (i === index ? { ...day, ...patch } : day)));
  }

  function patchLine(dayIndex: number, lineIndex: number, patch: Partial<Line>) {
    setDays((current) =>
      current.map((day, i) =>
        i === dayIndex
          ? { ...day, serviceLines: day.serviceLines.map((line, j) => (j === lineIndex ? { ...line, ...patch } : line)) }
          : day,
      ),
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const client = { name, phone, instagram, email, address };
    const shared = {
      clientId,
      client,
      category,
      days,
      totalAmount,
      notes,
      createAgreement,
    };
    try {
      const response = await fetch(mode === "create" ? "/api/bookings" : `/api/bookings/${bookingId}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "create"
            ? { ...shared, status, advance: { amount: advanceAmount, mode: modePay, paidOn, reference } }
            : shared,
        ),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Check the form and try again.");
      const id = data.booking?.id || bookingId;
      if (data.agreementUrl) sessionStorage.setItem(`iga-link-${id}`, data.agreementUrl);
      router.push(`/app/bookings/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check the form and try again.");
      setSaving(false);
    }
  }

  const lockedStatus = initial?.status === "completed" || initial?.status === "cancelled";

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <header style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--bg)", borderBottom: "1px solid var(--line)", padding: "12px 8px 12px 4px", display: "flex", alignItems: "center", gap: 4 }}>
        <Link href={bookingId ? `/app/bookings/${bookingId}` : "/app"} aria-label="Back" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)" }}>
          <IconBack />
        </Link>
        <h1 className="h2" style={{ flex: 1 }}>{mode === "create" ? "New booking" : "Edit booking"}</h1>
        <button type="button" aria-label="Switch theme" onClick={cycleTheme} style={{ width: 44, height: 44, border: 0, background: "transparent", color: "var(--gold)", display: "grid", placeItems: "center" }}>
          <IconTheme />
        </button>
      </header>
      <form onSubmit={onSubmit} style={{ padding: "20px 16px 24px", display: "flex", flexDirection: "column", gap: 32 }}>
        {signed ? (
          <p className="card" style={{ margin: 0, color: "var(--gold-text)" }}>
            The signed PDF reflects the details from when it was signed. Saving changes does not alter that PDF.
          </p>
        ) : null}
        {linkSent ? <p className="muted" style={{ margin: 0 }}>Saving changes to the work replaces the agreement link. Copy the new one from the booking.</p> : null}
        <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <legend className="kick">STATUS</legend>
          {lockedStatus ? (
            <p style={{ margin: 0 }}>{initial?.status === "completed" ? "Completed" : "Cancelled"}</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", border: "1px solid var(--line-strong)", borderRadius: 2, overflow: "hidden" }}>
              {(["lead", "advance", "confirmed"] as const).map((value) => (
                <button key={value} type="button" className="seg" aria-pressed={status === value} onClick={() => setStatus(value)}>
                  {value === "lead" ? "Lead" : value === "advance" ? "Advance paid" : "Confirmed"}
                </button>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <legend className="kick">CLIENT</legend>
          <label className="lbl">
            Existing client
            <select className="fld" value={clientId} onChange={(event) => pickClient(event.target.value)}>
              <option value="">New client</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </label>
          <label className="lbl">Full name<input className="fld" value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            <label className="lbl">Phone<input className="fld" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="off" /></label>
            <label className="lbl">Instagram<input className="fld" value={instagram} onChange={(event) => setInstagram(event.target.value)} placeholder="without @" /></label>
          </div>
          <label className="lbl">Email<input className="fld" type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="lbl">Address (for the agreement)<input className="fld" value={address} onChange={(event) => setAddress(event.target.value)} /></label>
        </fieldset>

        <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <legend className="kick">THE WORK</legend>
          <div className="lbl">
            Type of service
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {categories.map((item) => (
                <button key={item.id} type="button" className="chip" aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>One quote covers every day. Each day has its own time, place and services.</p>
          {days.map((day, dayIndex) => {
            const totals = serviceTotals(day.serviceLines);
            return (
              <div key={dayIndex} className="card" style={{ gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="kick" style={{ margin: 0 }}>DAY {dayIndex + 1}</span>
                  {days.length > 1 ? (
                    <button type="button" className="btn-quiet" onClick={() => setDays((current) => current.filter((_, index) => index !== dayIndex))}>Remove day</button>
                  ) : null}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  <label className="lbl">Date<input className="fld" type="date" value={day.eventDate} onChange={(event) => patchDay(dayIndex, { eventDate: event.target.value })} required /></label>
                  <label className="lbl">Ready by<input className="fld" type="time" value={day.readyBy} onChange={(event) => patchDay(dayIndex, { readyBy: event.target.value })} required /></label>
                </div>
                <label className="lbl">Location<input className="fld" value={day.location} onChange={(event) => patchDay(dayIndex, { location: event.target.value })} required /></label>
                <label className="lbl">Map link (optional)<input className="fld" value={day.mapUrl} onChange={(event) => patchDay(dayIndex, { mapUrl: event.target.value })} placeholder="Paste a Google Maps link" /></label>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>Add one line for each combination, then set how many people take it.</p>
                {day.serviceLines.map((line, lineIndex) => (
                  <div key={lineIndex} style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 8, borderTop: "1px solid var(--line)" }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      {(["makeup", "hair", "saree"] as const).map((key) => (
                        <button key={key} type="button" className="chip" aria-pressed={line[key]} onClick={() => patchLine(dayIndex, lineIndex, { [key]: !line[key] })}>
                          {key === "makeup" ? "Makeup" : key === "hair" ? "Hair" : "Saree"}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-label="Remove this line"
                        onClick={() =>
                          patchDay(dayIndex, {
                            serviceLines: day.serviceLines.length === 1 ? day.serviceLines : day.serviceLines.filter((_, index) => index !== lineIndex),
                          })
                        }
                        style={{ marginLeft: "auto", width: 36, height: 36, border: 0, background: "transparent", color: "var(--ink-muted)", fontSize: 20 }}
                      >
                        ×
                      </button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span>{serviceLineLabel(line) || "Pick at least one service"}</span>
                      <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--line-strong)", borderRadius: 2 }}>
                        <button type="button" aria-label="One fewer person" onClick={() => patchLine(dayIndex, lineIndex, { count: Math.max(1, line.count - 1) })} style={{ width: 40, height: 40, border: 0, background: "transparent" }}>−</button>
                        <span style={{ minWidth: 28, textAlign: "center", fontWeight: 500 }}>{line.count}</span>
                        <button type="button" aria-label="One more person" onClick={() => patchLine(dayIndex, lineIndex, { count: line.count + 1 })} style={{ width: 40, height: 40, border: 0, background: "transparent" }}>+</button>
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => patchDay(dayIndex, { serviceLines: day.serviceLines.concat({ makeup: true, hair: false, saree: false, count: 1 }) })}
                  style={{ minHeight: 44, border: "1px dashed var(--line-strong)", borderRadius: 6, background: "transparent", color: "var(--ink)", letterSpacing: "0.08em", fontWeight: 500 }}
                >
                  + ADD COMBINATION
                </button>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>Makeup {totals.makeup} · Hair {totals.hair} · Saree {totals.saree} · {totals.persons} {totals.persons === 1 ? "person" : "persons"}</p>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => {
              const previous = days[days.length - 1];
              setDays((current) =>
                current.concat({
                  eventDate: addDays(previous.eventDate, 1),
                  readyBy: previous.readyBy,
                  location: previous.location,
                  mapUrl: previous.mapUrl,
                  serviceLines: [{ makeup: true, hair: false, saree: false, count: 1 }],
                }),
              );
            }}
            style={{ minHeight: 48, border: "1px dashed var(--gold)", borderRadius: 6, background: "transparent", color: "var(--gold-text)", letterSpacing: "0.14em", fontWeight: 500 }}
          >
            + ADD A DAY
          </button>
        </fieldset>

        <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <legend className="kick">PAYMENT</legend>
          <label className="lbl">{days.length > 1 ? "Quote for the whole booking (₹)" : "Total amount (₹)"}<input className="fld" inputMode="numeric" value={total} onChange={(event) => setTotal(event.target.value)} required /></label>
          {mode === "create" ? (
            <>
              <label className="lbl">Advance received (₹), non-refundable<input className="fld" inputMode="numeric" value={advance} onChange={(event) => setAdvance(event.target.value)} /></label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                <label className="lbl">
                  Paid by
                  <select className="fld" value={modePay} onChange={(event) => setModePay(event.target.value as "upi" | "cash" | "bank")}>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank">Bank transfer</option>
                  </select>
                </label>
                <label className="lbl">On<input className="fld" type="date" value={paidOn} onChange={(event) => setPaidOn(event.target.value)} /></label>
              </div>
              <label className="lbl">Reference (UPI ID or note)<input className="fld" value={reference} onChange={(event) => setReference(event.target.value)} /></label>
            </>
          ) : (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Further payments are recorded on the booking itself. The advance already taken stays as it is.</p>
          )}
          <div className="row" style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
            <span className="muted">{days.length > 1 ? "Balance on the first day of work" : "Balance on the day of work"}</span>
            <span className="display gold-text" style={{ fontSize: 26 }}>{formatINR(balance)}</span>
          </div>
        </fieldset>

        <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <legend className="kick">NOTES</legend>
          <textarea className="fld" rows={3} aria-label="Notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          {!signed ? (
            <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 44, fontSize: 14 }}>
              <input type="checkbox" checked={createAgreement} onChange={(event) => setCreateAgreement(event.target.checked)} style={{ width: 20, height: 20, accentColor: "var(--gold)" }} />
              {linkSent ? "Replace the agreement link after saving" : "Create the agreement link after saving"}
            </label>
          ) : null}
          {error ? <p className="err" role="alert">{error}</p> : null}
        </fieldset>
        <button className="btn-primary" type="submit" disabled={saving}>{saving ? "Saving" : "Save booking"}</button>
      </form>
    </div>
  );
}
