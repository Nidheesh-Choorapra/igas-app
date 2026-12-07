import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { Notification } from "@/lib/models";
import { readNotificationsSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async (request: Request) => {
  await requireAdmin();
  await db();
  const body = readNotificationsSchema.parse(await request.json());
  const now = new Date();
  if ("all" in body) {
    await Notification.updateMany({ readAt: null }, { $set: { readAt: now } });
  } else {
    await Notification.updateOne({ _id: body.id, readAt: null }, { $set: { readAt: now } });
  }
  const unread = await Notification.countDocuments({ readAt: null });
  return NextResponse.json({ ok: true, unread });
});
