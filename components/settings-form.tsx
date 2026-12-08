"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { applyTheme, type ThemeChoice } from "@/components/theme";

type Settings = {
  studioName: string;
  studioAddress: string;
  agreementClauses: string[];
  reminders: { dayBeforeAt: string; morningOfAt: string; leadAfterDays: number; balanceDue: boolean };
  socialLinks: { instagram: string; email: string };
  theme: ThemeChoice;
  email: string;
  vapidPublicKey: string;
};

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export function SettingsForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [studioName, setStudioName] = useState(initial.studioName);
  const [studioAddress, setStudioAddress] = useState(initial.studioAddress);
  const [clauses, setClauses] = useState(initial.agreementClauses);
  const [dayBeforeAt, setDayBeforeAt] = useState(initial.reminders.dayBeforeAt);
  const [morningOfAt, setMorningOfAt] = useState(initial.reminders.morningOfAt);
  const [leadAfterDays, setLeadAfterDays] = useState(initial.reminders.leadAfterDays);
  const [balanceDue, setBalanceDue] = useState(initial.reminders.balanceDue);
  const [instagram, setInstagram] = useState(initial.socialLinks.instagram);
  const [contactEmail, setContactEmail] = useState(initial.socialLinks.email);
  const [theme, setTheme] = useState<ThemeChoice>(initial.theme);
  const [pushOn, setPushOn] = useState(false);
  const [pushNote, setPushNote] = useState("Off for this phone");
  const [tested, setTested] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    void navigator.serviceWorker?.ready.then(async (registration) => {
      const existing = await registration.pushManager.getSubscription();
      setPushOn(Boolean(existing));
      setPushNote(ios && !standalone ? "Add to Home Screen first" : existing ? "On for this phone" : "Off for this phone");
    });
  }, []);

  async function togglePush() {
    setError("");
    setTested(false);
    if (!initial.vapidPublicKey) {
      setError("Push isn't configured on the server yet.");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setError("This browser can't receive push notifications.");
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    if (pushOn && existing) {
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: existing.endpoint }),
      });
      await existing.unsubscribe();
      setPushOn(false);
      setPushNote("Off for this phone");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setError("Notifications are blocked in the browser.");
      return;
    }
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(initial.vapidPublicKey),
    });
    const json = subscription.toJSON();
    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(json),
    });
    setPushOn(true);
    setPushNote("On for this phone");
  }

  async function testPush() {
    setError("");
    const response = await fetch("/api/push/test", { method: "POST" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "The test didn't send.");
      return;
    }
    setTested(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studioName,
        studioAddress,
        agreementClauses: clauses.map((clause) => clause.trim()).filter(Boolean),
        reminders: { dayBeforeAt, morningOfAt, leadAfterDays, balanceDue },
        socialLinks: { instagram, email: contactEmail },
        theme,
      }),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(data.error || "Check the form and try again.");
      return;
    }
    setMessage("Saved.");
    router.refresh();
  }

  async function changePassword() {
    const response = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "The password wasn't changed.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setPasswordOpen(false);
    setMessage("Password changed.");
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <form onSubmit={save} style={{ maxWidth: 760, margin: "0 auto", padding: "20px 16px 32px", display: "flex", flexDirection: "column", gap: 16 }}>
      <header>
        <span className="wordmark">IGA&apos;S MAKEOVER</span>
        <h1 className="h1">Settings</h1>
      </header>
      <section className="card">
        <p className="kick">STUDIO</p>
        <label className="lbl">Studio name<input className="fld" value={studioName} onChange={(event) => setStudioName(event.target.value)} required /></label>
        <label className="lbl">Studio address (printed on agreements)<input className="fld" value={studioAddress} onChange={(event) => setStudioAddress(event.target.value)} placeholder="Street, town, district, PIN" /></label>
        <label className="lbl">Instagram, shown on the website<input className="fld" value={instagram} onChange={(event) => setInstagram(event.target.value)} placeholder="without @" /></label>
        <label className="lbl">Email, shown on the website<input className="fld" type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="studio@example.com" /></label>
      </section>
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <p className="kick">AGREEMENT TERMS</p>
          <span className="muted" style={{ fontSize: 12 }}>{clauses.length} {clauses.length === 1 ? "term" : "terms"}</span>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Used for new agreement links. Links already sent keep the terms they were sent with. [advance] and [balance] fill in automatically.</p>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          {clauses.map((clause, index) => (
            <li key={index} style={{ display: "grid", gridTemplateColumns: "22px minmax(0, 1fr) 36px", gap: 8, alignItems: "start" }}>
              <span className="gold-text" style={{ fontWeight: 500, lineHeight: "44px" }}>{index + 1}</span>
              <textarea className="fld" rows={2} aria-label={`Term ${index + 1}`} value={clause} onChange={(event) => setClauses((current) => current.map((item, i) => (i === index ? event.target.value : item)))} />
              <button type="button" aria-label={`Remove term ${index + 1}`} onClick={() => setClauses((current) => current.filter((_, i) => i !== index))} style={{ width: 36, height: 44, border: 0, background: "transparent", color: "var(--ink-muted)", fontSize: 20 }}>×</button>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => setClauses((current) => current.concat(""))} style={{ minHeight: 44, border: "1px dashed var(--gold)", borderRadius: 2, background: "transparent", color: "var(--gold-text)", letterSpacing: "0.14em", fontWeight: 500 }}>+ ADD A TERM</button>
      </section>
      <section className="card">
        <p className="kick">REMINDERS</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label className="lbl">Day before, at<input className="fld" type="time" value={dayBeforeAt} onChange={(event) => setDayBeforeAt(event.target.value)} /></label>
          <label className="lbl">Morning of, at<input className="fld" type="time" value={morningOfAt} onChange={(event) => setMorningOfAt(event.target.value)} /></label>
        </div>
        <label className="lbl">
          Follow up a lead after
          <select className="fld" value={leadAfterDays} onChange={(event) => setLeadAfterDays(Number(event.target.value))}>
            <option value={2}>2 days</option>
            <option value={3}>3 days</option>
            <option value={5}>5 days</option>
            <option value={7}>7 days</option>
          </select>
        </label>
        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 }}>
          Remind me about unpaid balances
          <input type="checkbox" checked={balanceDue} onChange={(event) => setBalanceDue(event.target.checked)} style={{ width: 20, height: 20, accentColor: "var(--gold)" }} />
        </label>
      </section>
      <section className="card">
        <p className="kick">THIS DEVICE</p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span>
            <span style={{ display: "block", fontWeight: 500 }}>Push notifications</span>
            <span className="muted" style={{ fontSize: 12 }}>{pushNote}</span>
          </span>
          <button type="button" role="switch" aria-checked={pushOn} aria-label="Push notifications on this device" onClick={() => void togglePush()} style={{ position: "relative", width: 52, height: 32, borderRadius: 999, border: `1px solid ${pushOn ? "var(--gold)" : "var(--line-strong)"}`, background: pushOn ? "var(--gold)" : "transparent" }}>
            <span style={{ position: "absolute", top: 3, left: pushOn ? 23 : 3, width: 24, height: 24, borderRadius: 999, background: pushOn ? "var(--btn-fg)" : "var(--line-strong)" }} />
          </button>
        </div>
        <button type="button" className="btn-secondary" disabled={!pushOn} onClick={() => void testPush()}>Send test notification</button>
        {tested ? <p role="status" className="gold-text" style={{ margin: 0, fontSize: 13 }}>Test sent. It should appear on this device within a few seconds.</p> : null}
        <p style={{ margin: 0, padding: 12, borderRadius: 6, background: "var(--gold-soft)", fontSize: 12, lineHeight: "18px" }}>
          On iPhone, add the app to your Home Screen first (Share, then Add to Home Screen), then turn notifications on from there.
        </p>
      </section>
      <section className="card">
        <p className="kick">APPEARANCE</p>
        <div role="radiogroup" aria-label="Theme" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", border: "1px solid var(--line-strong)", borderRadius: 2, overflow: "hidden" }}>
          {(["dark", "light", "system"] as ThemeChoice[]).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={theme === value}
              className="seg"
              onClick={() => {
                setTheme(value);
                applyTheme(value);
              }}
            >
              {value === "dark" ? "Dark" : value === "light" ? "Light" : "System"}
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <p className="kick">ACCOUNT</p>
        <div className="row"><span className="muted">Signed in as</span><span>{initial.email}</span></div>
        <button type="button" className="btn-secondary" onClick={() => setPasswordOpen((value) => !value)}>Change password</button>
        {passwordOpen ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label className="lbl">Current password<input className="fld" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" /></label>
            <label className="lbl">New password<input className="fld" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} autoComplete="new-password" /></label>
            <button type="button" className="btn-secondary" onClick={() => void changePassword()}>Update password</button>
          </div>
        ) : null}
        <button type="button" onClick={() => void signOut()} style={{ minHeight: 44, border: 0, background: "transparent", color: "var(--status-cancelled)", letterSpacing: "0.14em", fontWeight: 500 }}>SIGN OUT</button>
      </section>
      {error ? <p className="err" role="alert">{error}</p> : null}
      {message ? <p role="status" className="gold-text" style={{ margin: 0 }}>{message}</p> : null}
      <button className="btn-primary" type="submit" disabled={saving}>{saving ? "Saving" : "Save changes"}</button>
    </form>
  );
}
