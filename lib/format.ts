export const TZ = "Asia/Kolkata";

export type Status = "lead" | "advance" | "confirmed" | "completed" | "cancelled";
export type Category = "bridal" | "groom" | "guest" | "model_shoot";
export type PayMode = "upi" | "cash" | "bank";
export type PayKind = "advance" | "balance" | "other";

export const STATUS_LABEL: Record<Status, string> = {
  lead: "Lead",
  advance: "Advance paid",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  bridal: "Bridal",
  groom: "Groom",
  guest: "Guest",
  model_shoot: "Model shoot",
};

export const MODE_LABEL: Record<PayMode, string> = {
  upi: "UPI",
  cash: "Cash",
  bank: "Bank transfer",
};

export const KIND_LABEL: Record<PayKind, string> = {
  advance: "Advance",
  balance: "Balance",
  other: "Other",
};

export function formatINR(rupees: number): string {
  const sign = rupees < 0 ? "−" : "";
  return sign + "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.abs(rupees));
}

export function formatNumber(rupees: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(rupees);
}

export function personsLabel(count: number): string {
  return `${count} ${count === 1 ? "person" : "persons"}`;
}

export function serviceLineLabel(line: { makeup: boolean; hair: boolean; saree: boolean }): string {
  const parts = [line.makeup ? "Makeup" : "", line.hair ? "Hair" : "", line.saree ? "Saree" : ""].filter(Boolean);
  return parts.join(" + ");
}

export function servicesSummary(lines: { makeup: boolean; hair: boolean; saree: boolean; count: number }[]): string {
  return lines.map((line) => `${serviceLineLabel(line)} × ${line.count}`).join(" · ");
}

export function serviceTotals(lines: { makeup: boolean; hair: boolean; saree: boolean; count: number }[]) {
  return lines.reduce(
    (acc, line) => {
      acc.persons += line.count;
      if (line.makeup) acc.makeup += line.count;
      if (line.hair) acc.hair += line.count;
      if (line.saree) acc.saree += line.count;
      return acc;
    },
    { persons: 0, makeup: 0, hair: 0, saree: 0 },
  );
}

export function balanceOf(total: number, payments: { amount: number }[]): number {
  return total - payments.reduce((sum, payment) => sum + payment.amount, 0);
}

export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function todayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function currentMonth(now = new Date()): string {
  return todayIso(now).slice(0, 7);
}

export function toIsoDate(value: Date | string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = typeof value === "string" ? new Date(value) : value;
  return todayIso(date);
}

export function kolkataStart(iso: string): Date {
  return new Date(`${iso}T00:00:00+05:30`);
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 0 = Monday … 6 = Sunday, from the civil date, not the server time zone. */
export function mondayIndex(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  const sunday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (sunday + 6) % 7;
}

export function formatReadyBy(hhmm: string): string {
  const [hourRaw, minuteRaw] = hhmm.split(":");
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return hhmm;
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${pad(minute)} ${suffix}`;
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(kolkataStart(iso));
}

export function formatDayHeading(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(kolkataStart(iso));
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
  }).format(kolkataStart(iso));
}

export function formatDaySpan(dates: string[]): string {
  const unique = [...new Set(dates)].sort();
  if (unique.length <= 1) return formatMediumDate(unique[0] || "");
  const first = unique[0];
  const last = unique[unique.length - 1];
  if (first.slice(0, 7) === last.slice(0, 7)) return `${Number(first.slice(8))}–${formatMediumDate(last)}`;
  return `${formatShortDate(first)} – ${formatShortDate(last)}`;
}

export function formatMediumDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(kolkataStart(iso));
}

export function formatWeekdayShort(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short" })
    .format(kolkataStart(iso))
    .replace(".", "")
    .toUpperCase();
}

export function formatMonthLabel(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "long", year: "numeric" })
    .format(kolkataStart(iso))
    .toUpperCase();
}

export function formatMonthTitle(month: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "long", year: "numeric" }).format(
    kolkataStart(`${month}-01`),
  );
}

export function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return formatted.replace(/\b(am|pm)\b/gi, (part) => part.toUpperCase());
}

export function formatTimeOnly(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return formatted.replace(/\b(am|pm)\b/gi, (part) => part.toUpperCase());
}

export function dayOfMonth(iso: string): number {
  return Number(iso.slice(8, 10));
}

export function ordinal(day: number): string {
  const mod100 = day % 100;
  const mod10 = day % 10;
  const suffix = mod100 >= 11 && mod100 <= 13 ? "th" : mod10 === 1 ? "st" : mod10 === 2 ? "nd" : mod10 === 3 ? "rd" : "th";
  return `${day}${suffix}`;
}

export function firstName(name: string): string {
  const [first] = name.trim().split(/\s+/);
  return first || name.trim();
}

export function initials(name: string): string {
  return name
    .split(/[\s&]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function nowParts(now = new Date()): { date: string; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function minutesOf(hhmm: string): number {
  const [hour, minute] = hhmm.split(":").map(Number);
  return hour * 60 + minute;
}

export function hasReached(now: { date: string; minutes: number }, date: string, minutes: number): boolean {
  if (now.date > date) return true;
  if (now.date < date) return false;
  return now.minutes >= minutes;
}

export function fillClause(text: string, advance: number, balance: number, several = false): string {
  const advanceText = formatNumber(Math.max(0, advance));
  const balanceText = formatNumber(Math.max(0, balance));
  let filled = text
    .replaceAll("₹[advance]", formatINR(Math.max(0, advance)))
    .replaceAll("[advance]", advanceText)
    .replaceAll("₹[balance]", formatINR(Math.max(0, balance)))
    .replaceAll("[balance]", balanceText);
  if (several) {
    filled = filled
      .replaceAll("on the date and at the location stated", "on the dates and at the locations stated")
      .replaceAll("secures the date and", "secures the dates and")
      .replaceAll("on the day of work", "on the first day of work");
  }
  return filled;
}

export function safeHttpUrl(value: string | undefined | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function normalizeInstagram(value: string): string {
  let handle = value.trim();
  handle = handle.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "");
  handle = handle.replace(/^@/, "");
  handle = handle.split(/[/?#]/)[0] ?? "";
  return handle.trim();
}

export function balanceCaption(status: Status, balanceDue: number, several = false): { text: string; tone: "gold" | "muted" } {
  if (status === "lead") return { text: "No advance yet", tone: "muted" };
  if (status === "cancelled") return { text: "Cancelled, advance kept", tone: "muted" };
  if (balanceDue > 0) {
    const when = several ? "on the first day" : "on the day";
    return {
      text: status === "completed" ? `Balance ${formatINR(balanceDue)} still due` : `Balance ${formatINR(balanceDue)} ${when}`,
      tone: "gold",
    };
  }
  if (balanceDue < 0) return { text: `Overpaid ${formatINR(Math.abs(balanceDue))}`, tone: "muted" };
  return { text: "Paid in full", tone: "muted" };
}

export const DRAFT_CLAUSES = [
  "The Artist will provide the services listed above on the date and at the location stated.",
  "The advance of ₹[advance] secures the date and is non-refundable, including if the Client cancels or postpones.",
  "The balance of ₹[balance] is to be paid in full on the day of work.",
  "Any change to the number of persons or services must be agreed with the Artist in advance and may change the total.",
  "The Client will make sure everyone is available at the location on time, so the work can be finished by the ready-by time.",
];
