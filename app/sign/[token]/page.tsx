import { readSignLink } from "@/lib/agreements";
import { SignForm } from "./sign-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Service agreement",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

export default async function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await readSignLink(token);
  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)" }}>
      <header style={{ background: "#032a22", color: "#f4eee3", padding: "28px 20px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}>
        <span style={{ fontFamily: "var(--font-caps-face), Georgia, serif", fontWeight: 500, fontSize: 20, letterSpacing: "0.08em", color: "#c9a55c" }}>
          IGA&apos;S MAKEOVER
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "var(--font-caps-face), Georgia, serif", fontSize: 10, letterSpacing: "0.3em", color: "#c9c2b4" }}>
          <span style={{ width: 20, height: 1, background: "#c9a55c" }} />
          BRIDAL MAKEUP ARTISTRY
          <span style={{ width: 20, height: 1, background: "#c9a55c" }} />
        </span>
      </header>
      {result.active ? (
        <SignForm token={token} snapshot={result.snapshot} />
      ) : (
        <main style={{ padding: "72px 28px", textAlign: "center", maxWidth: 420, margin: "0 auto" }}>
          <h1 className="display" style={{ fontWeight: 400, fontSize: 34 }}>This link is no longer active</h1>
          <p className="muted">If you have already signed, we have your agreement. Ask the studio if you need anything else.</p>
        </main>
      )}
    </div>
  );
}
