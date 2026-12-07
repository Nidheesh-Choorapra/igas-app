"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function ResetPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const password = String(new FormData(event.currentTarget).get("password") || "");
    const response = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: params.token, password }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "This reset link is no longer active.");
      setPending(false);
      return;
    }
    router.replace("/login");
  }

  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <form onSubmit={onSubmit} style={{ width: "min(420px, 100%)", display: "flex", flexDirection: "column", gap: 16 }}>
        <p className="wordmark">IGA&apos;S MAKEOVER</p>
        <h1 className="h1">Choose a new password</h1>
        <label className="lbl">New password<input className="fld" type="password" name="password" minLength={8} required autoComplete="new-password" /></label>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <button className="btn-primary" disabled={pending} type="submit">{pending ? "Saving" : "Save password"}</button>
      </form>
    </main>
  );
}
