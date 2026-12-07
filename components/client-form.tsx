"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconBack } from "@/components/icons";

export function ClientForm({
  id,
  initial,
}: {
  id?: string;
  initial?: { name: string; phone: string; instagram: string; email: string; address: string; notes: string };
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = {
      name: form.get("name"),
      phone: form.get("phone"),
      instagram: form.get("instagram"),
      email: form.get("email"),
      address: form.get("address"),
      notes: form.get("notes"),
    };
    try {
      const response = await fetch(id ? `/api/clients/${id}` : "/api/clients", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Check the form and try again.");
      router.push(`/app/clients/${data.id || id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check the form and try again.");
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <header style={{ padding: "12px 8px 12px 4px", display: "flex", alignItems: "center", gap: 4, borderBottom: "1px solid var(--line)" }}>
        <Link href={id ? `/app/clients/${id}` : "/app/clients"} aria-label="Back to clients" style={{ width: 44, height: 44, display: "grid", placeItems: "center", color: "var(--ink-muted)" }}>
          <IconBack />
        </Link>
        <h1 className="h2" style={{ flex: 1 }}>{id ? "Edit client" : "New client"}</h1>
      </header>
      <form onSubmit={onSubmit} style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        <label className="lbl">Full name<input className="fld" name="name" defaultValue={initial?.name} required /></label>
        <label className="lbl">Phone<input className="fld" name="phone" defaultValue={initial?.phone} autoComplete="off" /></label>
        <label className="lbl">Instagram<input className="fld" name="instagram" defaultValue={initial?.instagram} placeholder="without @" /></label>
        <label className="lbl">Email<input className="fld" name="email" type="email" defaultValue={initial?.email} /></label>
        <label className="lbl">Address<input className="fld" name="address" defaultValue={initial?.address} /></label>
        <label className="lbl">Notes<textarea className="fld" name="notes" rows={3} defaultValue={initial?.notes} /></label>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <button className="btn-primary" disabled={saving} type="submit">{saving ? "Saving" : "Save client"}</button>
      </form>
    </div>
  );
}
