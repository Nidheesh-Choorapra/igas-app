"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const next = params.get("next") || "/app";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
          remember: form.get("remember") === "on",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "That email or password isn't right.");
      router.replace(next.startsWith("/app") ? next : "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That email or password isn't right.");
      setPending(false);
    }
  }

  async function forgot(event: React.MouseEvent) {
    event.preventDefault();
    const email = (document.getElementById("email") as HTMLInputElement | null)?.value || "";
    setError("");
    if (!email) {
      setNotice("Enter the studio email first.");
      return;
    }
    const response = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    setNotice(data.message || data.error || "If that email is the studio's, a reset link is on its way. It works for 30 minutes.");
  }

  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "var(--bg)" }}>
      <div style={{ width: "min(420px, 100%)", minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
        <div
          style={{
            background: "#032a22",
            height: 280,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            borderRadius: "0 0 195px 195px / 0 0 60px 60px",
          }}
        >
          <span style={{ fontFamily: "var(--font-caps-face), Georgia, serif", fontWeight: 500, fontSize: 22, letterSpacing: "0.1em", color: "#c9a55c" }}>
            IGA&apos;S MAKEOVER
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "var(--font-caps-face), Georgia, serif", fontSize: 10, letterSpacing: "0.3em", color: "#c9c2b4" }}>
            <span style={{ width: 20, height: 1, background: "#c9a55c" }} />
            STUDIO
            <span style={{ width: 20, height: 1, background: "#c9a55c" }} />
          </span>
        </div>
        <form onSubmit={onSubmit} style={{ flex: 1, padding: "40px 24px 32px", display: "flex", flexDirection: "column", gap: 18 }}>
          <h1 className="display" style={{ margin: "0 0 6px", fontWeight: 400, fontSize: 32, lineHeight: 1.1 }}>
            Welcome back
          </h1>
          <label className="lbl" htmlFor="email">
            Email
            <input id="email" className="fld" name="email" type="email" autoComplete="username" required placeholder="studio@example.com" />
          </label>
          <label className="lbl" htmlFor="password">
            Password
            <span style={{ position: "relative", display: "block" }}>
              <input
                id="password"
                className="fld"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                required
                style={{ paddingRight: 72 }}
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow((value) => !value)}
                style={{ position: "absolute", right: 4, top: 4, height: 36, padding: "0 12px", border: 0, background: "transparent", color: "var(--gold-text)", letterSpacing: "0.1em", fontSize: 12, fontWeight: 500 }}
              >
                {show ? "HIDE" : "SHOW"}
              </button>
            </span>
          </label>
          {error ? <p className="err" role="alert">{error}</p> : null}
          {notice ? <p role="status" className="muted" style={{ margin: 0, fontSize: 13, lineHeight: "18px" }}>{notice}</p> : null}
          <label style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 44, fontSize: 14 }}>
            <input type="checkbox" name="remember" defaultChecked style={{ width: 20, height: 20, accentColor: "var(--gold)" }} />
            Keep me signed in on this device
          </label>
          <button className="btn-primary" type="submit" disabled={pending}>
            {pending ? "Signing in" : "Sign in"}
          </button>
          <button type="button" onClick={forgot} className="btn-quiet" style={{ alignSelf: "center", textDecoration: "underline", textUnderlineOffset: 4, letterSpacing: 0, textTransform: "none", fontWeight: 400 }}>
            Forgot password?
          </button>
          <p className="muted" style={{ margin: "auto 0 0", textAlign: "center", fontSize: 12, lineHeight: "18px" }}>
            Private studio app. Clients sign agreements from the link they&apos;re sent.
          </p>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
