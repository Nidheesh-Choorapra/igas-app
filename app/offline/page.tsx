export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
        <p className="wordmark">IGA&apos;S MAKEOVER</p>
        <h1 className="h1">You&apos;re offline</h1>
        <p className="muted" style={{ maxWidth: 320 }}>Bookings need a connection. The studio will open again when you&apos;re back.</p>
      </div>
    </main>
  );
}
