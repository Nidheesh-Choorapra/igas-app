import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

function hostnameOf(value: string | undefined) {
  if (!value) return "";
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export default async function HomePage() {
  const host = ((await headers()).get("host") || "").split(":")[0].trim().toLowerCase();
  const publicHost = hostnameOf(process.env.APP_URL);
  const adminHost = hostnameOf(process.env.ADMIN_URL);
  if (publicHost && adminHost && publicHost !== adminHost && host === publicHost) {
    return (
      <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 28 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <p className="kick">Iga&apos;s Makeover</p>
          <h1 className="display" style={{ margin: "8px 0 12px", fontWeight: 400, fontSize: 40 }}>Service agreement</h1>
          <p className="muted" style={{ margin: 0 }}>Open the link you were sent to read and sign your agreement.</p>
        </div>
      </main>
    );
  }
  const session = await getSession();
  redirect(session.admin ? "/app" : "/login");
}
