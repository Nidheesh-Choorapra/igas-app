import type { CSSProperties } from "react";
import type { Status } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/format";

export function StatusMark({ status, size = 10 }: { status: Status; size?: number }) {
  if (status === "completed") {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" style={{ flex: "none" }}>
        <path d="M2 6.2 4.7 9 10 3" fill="none" stroke="var(--status-done)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === "cancelled") {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" style={{ flex: "none" }}>
        <path d="M3 3l6 6M9 3 3 9" fill="none" stroke="var(--status-cancelled)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: 999,
    boxSizing: "border-box",
    display: "inline-block",
    flex: "none",
  };
  if (status === "lead") return <span style={{ ...style, border: "1.5px dashed var(--status-lead)" }} />;
  if (status === "advance") {
    return (
      <span
        style={{
          ...style,
          border: "1.5px solid var(--status-advance)",
          background: "linear-gradient(90deg, var(--status-advance) 50%, transparent 50%)",
        }}
      />
    );
  }
  return <span style={{ ...style, background: "var(--status-confirmed)" }} />;
}

export function StatusBadge({ status, pill = true }: { status: Status; pill?: boolean }) {
  return (
    <span className={pill ? "badge" : "mark-word"}>
      <StatusMark status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}
