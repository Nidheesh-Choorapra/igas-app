"use client";

import { useState } from "react";
import { SignaturePad } from "@/components/signature-pad";
import type { AgreementSnapshot } from "@/lib/agreement-snapshot";
import { CATEGORY_LABEL, formatINR, formatLongDate, formatMediumDate, formatReadyBy } from "@/lib/format";

export function SignForm({ token, snapshot }: { token: string; snapshot: AgreementSnapshot }) {
  const [name, setName] = useState("");
  const [signature, setSignature] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [done, setDone] = useState<{ firstName: string; day: string } | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const ready = name.trim().length > 2 && signature.length > 8 && agreed;

  async function submit() {
    if (!ready) return;
    setPending(true);
    setError("");
    const response = await fetch(`/api/sign/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, signature, agreed: true }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok || data.active === false) {
      setError(data.message || data.error || "This link is no longer active.");
      return;
    }
    setDone({ firstName: data.firstName, day: data.day });
  }

  if (done) {
    return (
      <main style={{ padding: "72px 28px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 20 }}>
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="var(--gold)" strokeWidth="1.25" aria-hidden="true">
          <path d="M8 60V30a24 24 0 0 1 48 0v30" />
          <path d="M22 34l7 7 13-14" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <h1 className="display" style={{ margin: 0, fontWeight: 400, fontSize: 40, lineHeight: 1.05 }}>
          Thank you,
          <br />
          <em style={{ color: "var(--gold)" }}>{done.firstName}</em>
        </h1>
        <p className="muted" style={{ margin: 0, maxWidth: 300, fontWeight: 300, fontSize: 16, lineHeight: "26px" }}>
          We&apos;ve received your signed agreement. We can&apos;t wait to get you ready on the {done.day}.
        </p>
        <span className="wordmark">IGA&apos;S MAKEOVER</span>
      </main>
    );
  }

  const advanceLabel = snapshot.advancePaidOn
    ? `Advance received, ${formatMediumDate(snapshot.advancePaidOn)}`
    : "Advance received";

  return (
    <main style={{ padding: "28px 20px 40px", maxWidth: 640, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <h1 className="display" style={{ margin: 0, fontWeight: 400, fontSize: 34, lineHeight: 1.1 }}>Service agreement</h1>
        <p className="muted" style={{ margin: "8px 0 0" }}>Please read it through, then sign at the bottom.</p>
      </div>
      <section style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid var(--gold)", paddingTop: 18 }}>
        <p className="kick">BETWEEN</p>
        <p style={{ margin: 0 }}><strong style={{ fontWeight: 500 }}>{snapshot.studioName}</strong>, {snapshot.studioAddress} (“the Artist”)</p>
        <p style={{ margin: 0 }}>and <strong style={{ fontWeight: 500 }}>{snapshot.clientName}</strong>{snapshot.clientAddress ? `, ${snapshot.clientAddress}` : ""} (“the Client”)</p>
      </section>
      <section style={{ display: "flex", flexDirection: "column", gap: 14, borderTop: "1px solid var(--line)", paddingTop: 18 }}>
        <p className="kick">THE WORK</p>
        <div className="row"><span className="muted">Type</span><span>{CATEGORY_LABEL[snapshot.category]}</span></div>
        {(snapshot.days?.length ? snapshot.days : [{ eventDate: snapshot.eventDate, readyBy: snapshot.readyBy, location: snapshot.location, serviceLines: snapshot.serviceLines }]).map((day, index, all) => (
          <div key={`${day.eventDate}-${index}`} style={{ display: "flex", flexDirection: "column", gap: 6, borderTop: index > 0 ? "1px solid var(--line)" : undefined, paddingTop: index > 0 ? 12 : 0 }}>
            {all.length > 1 ? <p className="kick" style={{ margin: 0 }}>Day {index + 1}</p> : null}
            <div className="row"><span className="muted">Date</span><span>{formatLongDate(day.eventDate)}</span></div>
            <div className="row"><span className="muted">Ready by</span><span>{formatReadyBy(day.readyBy)}</span></div>
            <div className="row"><span className="muted">Location</span><span style={{ textAlign: "right" }}>{day.location}</span></div>
            <div style={{ background: "var(--gold-soft)", borderRadius: 6, padding: "12px 14px" }}>
              {day.serviceLines.map((line, lineIndex) => (
                <div className="row" key={`${line.label}-${lineIndex}`}><span>{line.label}</span><span>× {line.count}</span></div>
              ))}
            </div>
          </div>
        ))}
      </section>
      <section style={{ display: "flex", flexDirection: "column", gap: 6, borderTop: "1px solid var(--line)", paddingTop: 18 }}>
        <p className="kick">FEES</p>
        <div className="row"><span>Total</span><span>{formatINR(snapshot.totalAmount)}</span></div>
        <div className="row"><span>{advanceLabel}</span><span>{formatINR(snapshot.advanceReceived)}</span></div>
        <div className="row" style={{ fontWeight: 500 }}><span>{(snapshot.days?.length || 1) > 1 ? "Balance on the first day of work" : "Balance on the day of work"}</span><span>{formatINR(snapshot.balanceDue)}</span></div>
      </section>
      <section style={{ display: "flex", flexDirection: "column", gap: 12, borderTop: "1px solid var(--line)", paddingTop: 18 }}>
        <p className="kick">TERMS</p>
        {snapshot.clauses.map((clause, index) => (
          <p key={index} style={{ margin: 0 }}>{index + 1}. {clause}</p>
        ))}
      </section>
      <section style={{ display: "flex", flexDirection: "column", gap: 14, borderTop: "1px solid var(--gold)", paddingTop: 18 }}>
        <p className="kick">SIGNATURE</p>
        <label className="lbl">
          Type your full name
          <input className="fld" value={name} onChange={(event) => setName(event.target.value)} placeholder={snapshot.clientName} />
        </label>
        <SignaturePad onChange={setSignature} />
        <label style={{ display: "flex", alignItems: "flex-start", gap: 12, fontSize: 14, lineHeight: "22px" }}>
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} style={{ width: 20, height: 20, marginTop: 1, accentColor: "var(--gold)", flex: "none" }} />
          I have read and agree to the terms above, including that the advance is non-refundable.
        </label>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <button type="button" className="btn-primary" disabled={!ready || pending} onClick={() => void submit()}>
          {pending ? "Signing" : "Sign agreement"}
        </button>
      </section>
    </main>
  );
}
