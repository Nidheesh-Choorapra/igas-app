import { workDays, type ServiceLine, type WorkDay } from "@/lib/days";
import type { Category, PayKind, PayMode, Status } from "@/lib/format";
import { toIsoDate } from "@/lib/format";

type Line = ServiceLine;

export type ClientView = {
  id: string;
  name: string;
  phone: string;
  instagram: string;
  email: string;
  address: string;
  notes: string;
  createdAt: string;
};

export type PaymentView = {
  id: string;
  kind: PayKind;
  amount: number;
  mode: PayMode;
  paidOn: string;
  reference: string;
};

export type AgreementView = {
  status: "sent" | "signed" | "revoked";
  expiresAt: string;
  signedName: string;
  signedAt: string;
  signerIp: string;
  hasPdf: boolean;
};

export type BookingView = {
  id: string;
  ref: string;
  status: Status;
  category: Category;
  eventDate: string;
  readyBy: string;
  location: string;
  mapUrl: string;
  serviceLines: Line[];
  days: WorkDay[];
  persons: number;
  totalAmount: number;
  payments: PaymentView[];
  balanceDue: number;
  notes: string;
  cancelledReason: string;
  createdAt: string;
  client: ClientView;
  agreement: AgreementView | null;
};

type LeanClient = {
  _id: { toString(): string };
  name: string;
  phone?: string;
  instagram?: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt?: Date;
};

type LeanPayment = {
  _id: { toString(): string };
  kind: PayKind;
  amount: number;
  mode: PayMode;
  paidOn: Date;
  reference?: string;
};

type LeanAgreement = {
  status: "sent" | "signed" | "revoked";
  expiresAt: Date;
  signedName?: string;
  signedAt?: Date;
  signerIp?: string;
  pdfPath?: string;
};

export function serializeClient(client: LeanClient): ClientView {
  return {
    id: client._id.toString(),
    name: client.name,
    phone: client.phone ?? "",
    instagram: client.instagram ?? "",
    email: client.email ?? "",
    address: client.address ?? "",
    notes: client.notes ?? "",
    createdAt: client.createdAt ? client.createdAt.toISOString() : "",
  };
}

export function serializeBooking(
  booking: {
    _id: { toString(): string };
    ref: string;
    status: Status;
    category: Category;
    eventDate: Date;
    readyBy: string;
    location: string;
    mapUrl?: string;
    serviceLines: Line[];
    days?: { eventDate: Date | string; readyBy: string; location: string; mapUrl?: string; serviceLines: Line[] }[];
    persons: number;
    totalAmount: number;
    payments?: LeanPayment[];
    balanceDue: number;
    notes?: string;
    cancelledReason?: string;
    createdAt?: Date;
  },
  client: LeanClient,
  agreement?: LeanAgreement | null,
): BookingView {
  const days = workDays(booking);
  const first = days[0];
  return {
    id: booking._id.toString(),
    ref: booking.ref,
    status: booking.status,
    category: booking.category,
    eventDate: first.eventDate,
    readyBy: first.readyBy,
    location: first.location,
    mapUrl: first.mapUrl,
    serviceLines: first.serviceLines,
    days,
    persons: booking.persons,
    totalAmount: booking.totalAmount,
    payments: (booking.payments ?? []).map((payment) => ({
      id: payment._id.toString(),
      kind: payment.kind,
      amount: payment.amount,
      mode: payment.mode,
      paidOn: toIsoDate(payment.paidOn),
      reference: payment.reference ?? "",
    })),
    balanceDue: booking.balanceDue,
    notes: booking.notes ?? "",
    cancelledReason: booking.cancelledReason ?? "",
    createdAt: booking.createdAt ? booking.createdAt.toISOString() : "",
    client: serializeClient(client),
    agreement: agreement
      ? {
          status: agreement.status,
          expiresAt: agreement.expiresAt.toISOString(),
          signedName: agreement.signedName ?? "",
          signedAt: agreement.signedAt ? agreement.signedAt.toISOString() : "",
          signerIp: agreement.signerIp ?? "",
          hasPdf: Boolean(agreement.pdfPath),
        }
      : null,
  };
}
