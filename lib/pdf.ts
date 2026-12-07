import fs from "fs/promises";
import path from "path";
import type { AgreementSnapshot } from "@/lib/agreement-snapshot";
import { CATEGORY_LABEL, formatINR, formatLongDate, formatMediumDate, formatReadyBy } from "@/lib/format";

export type { AgreementSnapshot };

function esc(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function agreementDays(snapshot: AgreementSnapshot) {
  if (snapshot.days?.length) return snapshot.days;
  return [
    {
      eventDate: snapshot.eventDate,
      readyBy: snapshot.readyBy,
      location: snapshot.location,
      serviceLines: snapshot.serviceLines,
    },
  ];
}

export function agreementHtml(snapshot: AgreementSnapshot, signature: string, signedName: string, signedAt: string) {
  const days = agreementDays(snapshot);
  const work = days
    .map((day, index) => {
      const lines = day.serviceLines
        .map((line) => `<div class="row"><span>${esc(line.label)}</span><span>× ${line.count}</span></div>`)
        .join("");
      const heading = days.length > 1 ? `<p class="muted" style="letter-spacing:0.14em;font-size:11px;margin:0 0 4px">DAY ${index + 1}</p>` : "";
      return `${heading}<div class="row"><span class="muted">Date</span><span>${esc(formatLongDate(day.eventDate))}</span></div>
<div class="row"><span class="muted">Ready by</span><span>${esc(formatReadyBy(day.readyBy))}</span></div>
<div class="row"><span class="muted">Location</span><span>${esc(day.location)}</span></div>
<div class="lines">${lines}</div>`;
    })
    .join(`<hr class="hair">`);
  const clauses = snapshot.clauses.map((clause, index) => `<p>${index + 1}. ${esc(clause)}</p>`).join("");
  const balanceLabel = days.length > 1 ? "Balance on the first day of work" : "Balance on the day of work";
  const advanceLine = snapshot.advancePaidOn
    ? `Advance received, ${esc(formatMediumDate(snapshot.advancePaidOn))}`
    : "Advance received";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@300;400;500&display=swap">
<style>
  @page { size: A4; margin: 16mm 16mm 18mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fbf8f2; color: #141716; font: 400 13px/22px Jost, sans-serif; }
  header { text-align: center; padding-bottom: 8mm; }
  .wordmark { font: 500 18px/1.2 Cinzel, serif; letter-spacing: 0.08em; color: #7e5f22; }
  .tag { margin-top: 6px; font: 500 9px/1.4 Cinzel, serif; letter-spacing: 0.28em; color: #7e5f22; }
  h1 { margin: 0 0 4px; font: 400 32px/1.1 "Cormorant Garamond", serif; font-weight: 400; }
  .muted { color: #5c605c; }
  .gold { border: 0; border-top: 1px solid #a8823a; margin: 6mm 0; }
  .hair { border: 0; border-top: 1px solid #e3dccd; margin: 6mm 0; }
  h2 { margin: 0 0 8px; font: 500 11px/1.4 Cinzel, serif; letter-spacing: 0.28em; color: #7e5f22; }
  .row { display: flex; justify-content: space-between; gap: 16px; margin: 2px 0; }
  .lines { background: #f3e9d2; padding: 10px 12px; border-radius: 6px; margin-top: 8px; }
  p { margin: 0 0 8px; }
  .sig { margin-top: 4mm; height: 28mm; }
  .sig svg { width: 70mm; height: 24mm; }
  .name { font: 500 22px/1.2 "Cormorant Garamond", serif; margin: 0; }
</style>
</head>
<body>
<header>
  <div class="wordmark">${esc(snapshot.studioName.toUpperCase())}</div>
  <div class="tag">BRIDAL MAKEUP ARTISTRY</div>
</header>
<h1>Service agreement</h1>
<p class="muted">Between the artist and the client, for the booking below.</p>
<hr class="gold">
<h2>BETWEEN</h2>
<p><strong>${esc(snapshot.studioName)}</strong>, ${esc(snapshot.studioAddress || "the studio")} (“the Artist”)</p>
<p>and <strong>${esc(snapshot.clientName)}</strong>${snapshot.clientAddress ? `, ${esc(snapshot.clientAddress)}` : ""} (“the Client”)</p>
<hr class="hair">
<h2>THE WORK</h2>
<div class="row"><span class="muted">Type</span><span>${esc(CATEGORY_LABEL[snapshot.category])}</span></div>
${work}
<hr class="hair">
<h2>FEES</h2>
<div class="row"><span>Total</span><span>${esc(formatINR(snapshot.totalAmount))}</span></div>
<div class="row"><span>${advanceLine}</span><span>${esc(formatINR(snapshot.advanceReceived))}</span></div>
<div class="row"><span><strong>${balanceLabel}</strong></span><span><strong>${esc(formatINR(snapshot.balanceDue))}</strong></span></div>
<hr class="hair">
<h2>TERMS</h2>
${clauses}
<hr class="gold">
<h2>SIGNATURE</h2>
<div class="sig">
  <svg viewBox="0 0 360 120" fill="none" stroke="#141716" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${esc(signature)}"></path>
  </svg>
</div>
<p class="name">${esc(signedName)}</p>
<p class="muted">Signed ${esc(signedAt)}</p>
</body>
</html>`;
}

function pdfDir() {
  return process.env.PDF_DIR || path.join(process.cwd(), "storage", "agreements");
}

export function safePdfFile(name: string) {
  if (!/^[\w.-]+\.pdf$/.test(name)) return null;
  return path.join(pdfDir(), name);
}

let browserPromise: Promise<import("playwright").Browser> | null = null;

async function browser() {
  if (!browserPromise) {
    browserPromise = import("playwright").then(({ chromium }) =>
      chromium.launch({
        headless: true,
        executablePath: process.env.CHROMIUM_PATH || undefined,
        args: ["--no-sandbox", "--disable-dev-shm-usage"],
      }),
    );
  }
  try {
    return await browserPromise;
  } catch (error) {
    browserPromise = null;
    throw error;
  }
}

export async function writeAgreementPdf(fileName: string, html: string) {
  const dir = pdfDir();
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, fileName);
  const instance = await browser();
  const page = await instance.newPage();
  try {
    await page.setContent(html, { waitUntil: "networkidle", timeout: 20000 });
    await page.pdf({
      path: file,
      format: "A4",
      printBackground: true,
      margin: { top: "12mm", bottom: "12mm", left: "0", right: "0" },
    });
  } finally {
    await page.close();
  }
  return fileName;
}
