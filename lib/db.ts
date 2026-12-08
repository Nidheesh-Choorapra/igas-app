import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { DRAFT_CLAUSES } from "@/lib/format";
import { Client, Booking, Agreement, Notification, PushSubscription, Settings } from "@/lib/models";

const globalCache = globalThis as unknown as { igaMongoose?: Promise<typeof mongoose>; igaSeed?: Promise<void> };

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set.");
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!globalCache.igaMongoose) {
    globalCache.igaMongoose = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  }
  try {
    await globalCache.igaMongoose;
  } catch (error) {
    globalCache.igaMongoose = undefined;
    throw error;
  }
  return mongoose;
}

async function seed() {
  await Promise.all([
    Client.createIndexes(),
    Booking.createIndexes(),
    Agreement.createIndexes(),
    Notification.createIndexes(),
    PushSubscription.createIndexes(),
    Settings.createIndexes(),
  ]);
  const existing = await Settings.findOne({ singleton: "studio" });
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (existing) {
    if (email && existing.admin?.email !== email) {
      existing.set("admin.email", email);
      await existing.save();
    }
    return;
  }
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required the first time the studio account is created.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await Settings.create({
    singleton: "studio",
    studioName: "Iga's Makeover",
    studioAddress: "",
    agreementClauses: DRAFT_CLAUSES,
    reminders: { dayBeforeAt: "19:00", morningOfAt: "05:00", leadAfterDays: 3, balanceDue: true },
    socialLinks: { instagram: "", email: "" },
    theme: "dark",
    admin: { email, passwordHash },
  });
}

export async function db() {
  await connectDB();
  if (!globalCache.igaSeed) {
    globalCache.igaSeed = seed().catch((error) => {
      globalCache.igaSeed = undefined;
      throw error;
    });
  }
  await globalCache.igaSeed;
  const { startScheduler } = await import("@/lib/scheduler");
  startScheduler();
}

export async function publicStudio() {
  await db();
  const settings = await Settings.findOne({ singleton: "studio" }).select("studioName studioAddress socialLinks").lean();
  const social = settings?.socialLinks || {};
  return {
    name: settings?.studioName?.trim() || "Iga's Makeover",
    address: settings?.studioAddress?.trim() || "",
    instagram: (social.instagram || "").replace(/^@/, "").trim(),
    email: (social.email || "").trim().toLowerCase(),
  };
}

export async function getSettings() {
  await db();
  const settings = await Settings.findOne({ singleton: "studio" });
  if (!settings) throw new Error("Studio settings are missing.");
  return settings;
}
