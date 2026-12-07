import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { Notification, rows, type NotificationDoc } from "@/lib/models";
import { requireAdmin } from "@/lib/session";

export const GET = withErrors(async () => {
  await requireAdmin();
  await db();
  const [items, unread] = await Promise.all([
    rows<NotificationDoc>(await Notification.find().sort({ createdAt: -1 }).limit(100).lean()),
    Notification.countDocuments({ readAt: null }),
  ]);
  return NextResponse.json({
    unread,
    items: items.map((item) => ({
      id: item._id.toString(),
      type: item.type,
      bookingId: item.bookingId ? item.bookingId.toString() : "",
      title: item.title,
      body: item.body,
      readAt: item.readAt ? item.readAt.toISOString() : "",
      createdAt: item.createdAt.toISOString(),
    })),
  });
});
