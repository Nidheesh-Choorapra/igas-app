import webpush from "web-push";
import { db } from "@/lib/db";
import { Notification, PushSubscription, rows, type NotificationDoc, type PushDoc } from "@/lib/models";

let vapidReady = false;

function ensureVapid() {
  if (vapidReady) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:studio@example.com";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidReady = true;
  return true;
}

export function vapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY || "";
}

function statusCode(error: unknown) {
  if (typeof error === "object" && error && "statusCode" in error) {
    return Number((error as { statusCode: number }).statusCode);
  }
  return 0;
}

export async function notify(input: {
  type: "agreement_signed" | "upcoming_work" | "balance_due" | "lead_created" | "agreement_expiring";
  bookingId?: string;
  title: string;
  body: string;
  url?: string;
}) {
  await Notification.create({
    type: input.type,
    bookingId: input.bookingId,
    title: input.title,
    body: input.body,
  });
  if (!ensureVapid()) return;
  const subs = rows<PushDoc>(await PushSubscription.find().lean());
  const payload = JSON.stringify({
    title: input.title,
    body: input.body,
    url: input.url || (input.bookingId ? `/app/bookings/${input.bookingId}` : "/app"),
  });
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
          payload,
        );
        await PushSubscription.updateOne({ _id: sub._id }, { $set: { lastSuccessAt: new Date() } });
      } catch (error) {
        const code = statusCode(error);
        if (code === 404 || code === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        }
      }
    }),
  );
}

export async function unreadCount() {
  await db();
  return Notification.countDocuments({ readAt: null });
}

export async function recentNotifications(limit = 8) {
  await db();
  const [items, unread] = await Promise.all([
    rows<NotificationDoc>(await Notification.find().sort({ createdAt: -1 }).limit(limit).lean()),
    Notification.countDocuments({ readAt: null }),
  ]);
  return {
    unread,
    items: items.map((item) => ({
      id: item._id.toString(),
      type: item.type as string,
      bookingId: item.bookingId ? item.bookingId.toString() : "",
      title: item.title,
      body: item.body,
      read: Boolean(item.readAt),
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

export async function sendTestPush() {
  if (!ensureVapid()) {
    return { sent: 0, configured: false };
  }
  const subs = rows<PushDoc>(await PushSubscription.find().lean());
  const payload = JSON.stringify({
    title: "Test from Iga's Makeover",
    body: "This device can receive studio reminders.",
    url: "/app/settings",
  });
  let sent = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
        payload,
      );
      sent += 1;
      await PushSubscription.updateOne({ _id: sub._id }, { $set: { lastSuccessAt: new Date() } });
    } catch (error) {
      const code = statusCode(error);
      if (code === 404 || code === 410) await PushSubscription.deleteOne({ _id: sub._id });
    }
  }
  return { sent, configured: true, devices: subs.length };
}
