import { createHash, randomBytes } from "crypto";
import fs from "fs/promises";
import { Types } from "mongoose";
import { workDays } from "@/lib/days";
import { db, getSettings } from "@/lib/db";
import {
  CATEGORY_LABEL,
  fillClause,
  firstName,
  formatDateTime,
  ordinal,
  serviceLineLabel,
  toIsoDate,
} from "@/lib/format";
import { HttpError } from "@/lib/http";
import { Agreement, Booking, Client, one, type AgreementDoc, type ServiceLine } from "@/lib/models";
import { notify } from "@/lib/notify";
import type { AgreementSnapshot } from "@/lib/agreement-snapshot";
import { agreementHtml, safePdfFile, writeAgreementPdf } from "@/lib/pdf";

const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3001").replace(/\/$/, "");
}

async function loadBooking(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "That booking wasn't found.");
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, "That booking wasn't found.");
  const client = await Client.findById(booking.clientId);
  if (!client) throw new HttpError(404, "That client wasn't found.");
  return { booking, client };
}

function snapshotFrom(
  booking: Parameters<typeof workDays>[0] & {
    payments: { kind: string; amount: number; paidOn: Date }[];
    balanceDue: number;
    category: AgreementSnapshot["category"];
    persons: number;
    totalAmount: number;
  },
  client: { name: string; address?: string },
  settings: { studioName: string; studioAddress?: string; agreementClauses: string[] },
): AgreementSnapshot {
  const payments = booking.payments;
  const advancePayments = payments.filter((payment) => payment.kind === "advance");
  const advanceReceived = advancePayments.reduce((sum, payment) => sum + payment.amount, 0);
  const latestAdvance = advancePayments.slice().sort((a, b) => b.paidOn.getTime() - a.paidOn.getTime())[0];
  const balanceDue = booking.balanceDue;
  const days = workDays(booking).map((day) => ({
    eventDate: day.eventDate,
    readyBy: day.readyBy,
    location: day.location,
    serviceLines: day.serviceLines.map((line) => ({
      label: serviceLineLabel(line),
      count: line.count,
    })),
  }));
  const first = days[0];
  return {
    studioName: settings.studioName,
    studioAddress: settings.studioAddress || "",
    clientName: client.name,
    clientAddress: client.address || "",
    eventDate: first.eventDate,
    readyBy: first.readyBy,
    location: first.location,
    category: booking.category,
    persons: booking.persons,
    serviceLines: first.serviceLines,
    days,
    totalAmount: booking.totalAmount,
    advanceReceived,
    advancePaidOn: latestAdvance ? toIsoDate(latestAdvance.paidOn) : "",
    balanceDue,
    clauses: settings.agreementClauses.map((clause) => fillClause(clause, advanceReceived, balanceDue, days.length > 1)),
  };
}

export async function buildSnapshot(bookingId: string): Promise<AgreementSnapshot> {
  const { booking, client } = await loadBooking(bookingId);
  const settings = await getSettings();
  if (!settings.studioAddress?.trim()) {
    throw new HttpError(400, "Add the studio address in Settings before creating an agreement.");
  }
  return snapshotFrom(booking, client, settings);
}

export async function createAgreementLink(bookingId: string) {
  const { booking, client } = await loadBooking(bookingId);
  if (booking.status === "cancelled") throw new HttpError(400, "A cancelled booking can't have an agreement link.");
  const settings = await getSettings();
  if (!settings.studioAddress?.trim()) {
    throw new HttpError(400, "Add the studio address in Settings before creating an agreement.");
  }
  const snapshot = snapshotFrom(booking, client, settings);
  await Agreement.updateMany({ bookingId: booking._id, status: "sent" }, { $set: { status: "revoked" } });
  const { token, hash } = newToken();
  await Agreement.create({
    bookingId: booking._id,
    tokenHash: hash,
    snapshot,
    status: "sent",
    expiresAt: new Date(Date.now() + FOURTEEN_DAYS),
  });
  const url = `${appUrl()}/sign/${token}`;
  return { url, clientName: client.name };
}

export async function revokeAgreement(bookingId: string) {
  if (!Types.ObjectId.isValid(bookingId)) throw new HttpError(404, "That booking wasn't found.");
  await Agreement.updateMany({ bookingId, status: "sent" }, { $set: { status: "revoked" } });
}

export async function activeAgreement(bookingId: string) {
  return one<AgreementDoc>(
    await Agreement.findOne({ bookingId, status: { $ne: "revoked" } }).sort({ createdAt: -1 }).lean(),
  );
}

const INACTIVE = { active: false as const, message: "This link is no longer active." };

export async function readSignLink(token: string) {
  await db();
  const agreement = one<AgreementDoc>(await Agreement.findOne({ tokenHash: hashToken(token) }).lean());
  if (!agreement || agreement.status !== "sent" || agreement.expiresAt.getTime() <= Date.now()) return INACTIVE;
  return { active: true as const, snapshot: agreement.snapshot as AgreementSnapshot };
}

export async function submitSignature(
  token: string,
  input: { name: string; signature: string },
  meta: { ip: string; userAgent: string },
) {
  await db();
  const now = new Date();
  const agreement = await Agreement.findOneAndUpdate(
    { tokenHash: hashToken(token), status: "sent", expiresAt: { $gt: now } },
    {
      $set: {
        status: "signed",
        signedName: input.name.trim(),
        signatureSvg: input.signature,
        signedAt: now,
        signerIp: meta.ip,
        signerUserAgent: meta.userAgent.slice(0, 300),
      },
    },
    { new: true },
  );
  if (!agreement) return INACTIVE;

  const booking = await Booking.findById(agreement.bookingId);
  const snapshot = agreement.snapshot as AgreementSnapshot;
  if (booking && booking.status !== "cancelled" && booking.status !== "completed") {
    booking.status = "confirmed";
    await booking.save();
  }

  const signedAt = formatDateTime(now);
  const fileName = `${(booking?.ref || agreement._id.toString()).replace(/[^\w.-]/g, "")}.pdf`;
  try {
    const html = agreementHtml(snapshot, input.signature, input.name.trim(), signedAt);
    await writeAgreementPdf(fileName, html);
    agreement.pdfPath = fileName;
    await agreement.save();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "PDF generation failed");
  }

  const name = snapshot.clientName;
  await notify({
    type: "agreement_signed",
    bookingId: agreement.bookingId.toString(),
    title: `${name} signed the agreement`,
    body: "Download the PDF and share it.",
    url: `/app/bookings/${agreement.bookingId.toString()}`,
  });

  const dates = (snapshot.days?.length ? snapshot.days : [snapshot]).map((day) =>
    ordinal(Number(day.eventDate.slice(8, 10))),
  );
  const uniqueDates = [...new Set(dates)];
  const day =
    uniqueDates.length <= 1
      ? uniqueDates[0]
      : `${uniqueDates.slice(0, -1).join(", the ")} and the ${uniqueDates.at(-1)}`;
  return {
    active: true as const,
    ok: true as const,
    firstName: firstName(input.name),
    day,
    category: CATEGORY_LABEL[snapshot.category],
  };
}

export async function agreementPdf(bookingId: string) {
  await db();
  if (!Types.ObjectId.isValid(bookingId)) throw new HttpError(404, "That booking wasn't found.");
  const agreement = await Agreement.findOne({ bookingId, status: "signed" }).sort({ signedAt: -1 });
  if (!agreement) throw new HttpError(404, "There isn't a signed agreement yet.");
  const booking = await Booking.findById(bookingId);
  if (!agreement.pdfPath) {
    const fileName = `${(booking?.ref || agreement._id.toString()).replace(/[^\w.-]/g, "")}.pdf`;
    const html = agreementHtml(
      agreement.snapshot as AgreementSnapshot,
      agreement.signatureSvg,
      agreement.signedName,
      agreement.signedAt ? formatDateTime(agreement.signedAt) : "",
    );
    await writeAgreementPdf(fileName, html);
    agreement.pdfPath = fileName;
    await agreement.save();
  }
  const file = safePdfFile(agreement.pdfPath);
  if (!file) throw new HttpError(404, "The PDF isn't available.");
  const bytes = await fs.readFile(file);
  const filename = booking?.ref ? `${booking.ref}.pdf` : "agreement.pdf";
  return { bytes, filename };
}

export function snapshotChanged(
  before: {
    eventDate: Date | string;
    readyBy: string;
    location: string;
    mapUrl?: string;
    serviceLines: ServiceLine[];
    days?: { eventDate: Date | string; readyBy: string; location: string; mapUrl?: string; serviceLines?: ServiceLine[] }[];
    category: string;
    totalAmount: number;
    balanceDue: number;
    payments: { kind: string; amount: number }[];
  },
  after: typeof before,
) {
  const pack = (booking: typeof before) =>
    JSON.stringify({
      category: booking.category,
      days: workDays(booking).map((day) => ({
        eventDate: day.eventDate,
        readyBy: day.readyBy,
        location: day.location,
        lines: day.serviceLines,
      })),
      totalAmount: booking.totalAmount,
      balanceDue: booking.balanceDue,
      advance: booking.payments.filter((payment) => payment.kind === "advance").reduce((sum, payment) => sum + payment.amount, 0),
    });
  return pack(before) !== pack(after);
}

