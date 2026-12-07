import mongoose, { Schema, type Types } from "mongoose";

function defineSchema(definition: Record<string, unknown>, options?: mongoose.SchemaOptions): Schema {
  const Ctor = Schema as unknown as new (
    definition: Record<string, unknown>,
    options?: mongoose.SchemaOptions,
  ) => Schema;
  return new Ctor(definition, options);
}

const ServiceLineSchema = defineSchema(
  {
    makeup: { type: Boolean, default: false },
    hair: { type: Boolean, default: false },
    saree: { type: Boolean, default: false },
    count: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const PaymentSchema = defineSchema(
  {
    kind: { type: String, enum: ["advance", "balance", "other"], required: true },
    amount: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ["upi", "cash", "bank"], required: true },
    paidOn: { type: Date, required: true },
    reference: { type: String, default: "" },
  },
  { _id: true },
);

const ClientSchema = defineSchema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "" },
    instagram: { type: String, default: "" },
    email: { type: String, default: "" },
    address: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: true, collection: "clients" },
);
ClientSchema.index({ name: "text" });
ClientSchema.index({ name: 1 });

const DaySchema = defineSchema(
  {
    eventDate: { type: Date, required: true },
    readyBy: { type: String, required: true },
    location: { type: String, required: true },
    mapUrl: { type: String, default: "" },
    serviceLines: { type: [ServiceLineSchema], required: true },
  },
  { _id: false },
);

const BookingSchema = defineSchema(
  {
    ref: { type: String, required: true, unique: true },
    clientId: { type: Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    status: {
      type: String,
      enum: ["lead", "advance", "confirmed", "completed", "cancelled"],
      required: true,
      index: true,
    },
    category: { type: String, enum: ["bridal", "groom", "guest", "model_shoot"], required: true },
    eventDate: { type: Date, required: true, index: true },
    readyBy: { type: String, required: true },
    location: { type: String, required: true },
    mapUrl: { type: String, default: "" },
    serviceLines: { type: [ServiceLineSchema], required: true },
    days: { type: [DaySchema], default: [] },
    persons: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    payments: { type: [PaymentSchema], default: [] },
    balanceDue: { type: Number, required: true },
    notes: { type: String, default: "" },
    cancelledReason: { type: String, default: "" },
    sentReminders: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "bookings" },
);
BookingSchema.index({ "days.eventDate": 1 });

const AgreementSchema = defineSchema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ["sent", "signed", "revoked"], required: true },
    expiresAt: { type: Date, required: true },
    signedName: { type: String, default: "" },
    signatureSvg: { type: String, default: "" },
    signedAt: { type: Date },
    signerIp: { type: String, default: "" },
    signerUserAgent: { type: String, default: "" },
    pdfPath: { type: String, default: "" },
    sentReminders: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: "agreements" },
);

const NotificationSchema = defineSchema(
  {
    type: {
      type: String,
      enum: ["agreement_signed", "upcoming_work", "balance_due", "lead_created", "agreement_expiring"],
      required: true,
    },
    bookingId: { type: Schema.Types.ObjectId, ref: "Booking" },
    title: { type: String, required: true },
    body: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "notifications" },
);
NotificationSchema.index({ createdAt: -1 });

const PushSubscriptionSchema = defineSchema(
  {
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    deviceLabel: { type: String, default: "" },
    lastSuccessAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "push_subscriptions" },
);

const SettingsSchema = defineSchema(
  {
    singleton: { type: String, default: "studio", unique: true },
    studioName: { type: String, required: true },
    studioAddress: { type: String, default: "" },
    agreementClauses: { type: [String], default: [] },
    reminders: {
      dayBeforeAt: { type: String, default: "19:00" },
      morningOfAt: { type: String, default: "05:00" },
      leadAfterDays: { type: Number, default: 3 },
      balanceDue: { type: Boolean, default: true },
    },
    socialLinks: {
      instagram: { type: String, default: "" },
      email: { type: String, default: "" },
    },
    theme: { type: String, enum: ["dark", "light", "system"], default: "dark" },
    admin: {
      email: { type: String, required: true },
      passwordHash: { type: String, required: true },
      resetTokenHash: { type: String, default: "" },
      resetExpires: { type: Date },
    },
  },
  { timestamps: true, collection: "settings" },
);

export type ClientDoc = {
  _id: Types.ObjectId;
  name: string;
  phone: string;
  instagram: string;
  email: string;
  address: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
};

export type ServiceLine = { makeup: boolean; hair: boolean; saree: boolean; count: number };
export type BookingDay = {
  eventDate: Date;
  readyBy: string;
  location: string;
  mapUrl: string;
  serviceLines: ServiceLine[];
};
export type PaymentLine = {
  _id: Types.ObjectId;
  kind: "advance" | "balance" | "other";
  amount: number;
  mode: "upi" | "cash" | "bank";
  paidOn: Date;
  reference: string;
};

export type BookingDoc = {
  _id: Types.ObjectId;
  ref: string;
  clientId: Types.ObjectId;
  status: "lead" | "advance" | "confirmed" | "completed" | "cancelled";
  category: "bridal" | "groom" | "guest" | "model_shoot";
  eventDate: Date;
  readyBy: string;
  location: string;
  mapUrl: string;
  serviceLines: ServiceLine[];
  days: BookingDay[];
  persons: number;
  totalAmount: number;
  payments: PaymentLine[];
  balanceDue: number;
  notes: string;
  cancelledReason: string;
  sentReminders: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
};

export type AgreementDoc = {
  _id: Types.ObjectId;
  bookingId: Types.ObjectId;
  tokenHash: string;
  snapshot: Record<string, unknown>;
  status: "sent" | "signed" | "revoked";
  expiresAt: Date;
  signedName: string;
  signatureSvg: string;
  signedAt?: Date;
  signerIp: string;
  signerUserAgent: string;
  pdfPath: string;
  sentReminders: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
};

export type NotificationDoc = {
  _id: Types.ObjectId;
  type: "agreement_signed" | "upcoming_work" | "balance_due" | "lead_created" | "agreement_expiring";
  bookingId?: Types.ObjectId;
  title: string;
  body: string;
  readAt?: Date | null;
  createdAt: Date;
};

export type PushDoc = {
  _id: Types.ObjectId;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  deviceLabel: string;
  lastSuccessAt?: Date;
  createdAt: Date;
};

export type SettingsDoc = {
  _id: Types.ObjectId;
  singleton: string;
  studioName: string;
  studioAddress: string;
  agreementClauses: string[];
  reminders: { dayBeforeAt: string; morningOfAt: string; leadAfterDays: number; balanceDue: boolean };
  socialLinks: { instagram: string; email: string };
  theme: "dark" | "light" | "system";
  admin: { email: string; passwordHash: string; resetTokenHash?: string; resetExpires?: Date };
  createdAt: Date;
  updatedAt: Date;
};

function model(name: string, schema: Schema): any {
  const existing = mongoose.models[name];
  if (existing) return existing;
  return mongoose.model(name, schema);
}

export const Client = model("Client", ClientSchema);
export const Booking = model("Booking", BookingSchema);
export const Agreement = model("Agreement", AgreementSchema);
export const Notification = model("Notification", NotificationSchema);
export const PushSubscription = model("PushSubscription", PushSubscriptionSchema);
export const Settings = model("Settings", SettingsSchema);

export function rows<T>(value: unknown): T[] {
  return value as T[];
}

export function one<T>(value: unknown): T | null {
  return (value ?? null) as T | null;
}
