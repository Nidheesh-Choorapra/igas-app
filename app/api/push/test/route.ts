import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { HttpError, withErrors } from "@/lib/http";
import { sendTestPush } from "@/lib/notify";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async () => {
  await requireAdmin();
  await db();
  const result = await sendTestPush();
  if (!result.configured) throw new HttpError(400, "Push isn't configured on the server yet.");
  if (!result.devices) throw new HttpError(400, "Turn notifications on for this device first.");
  return NextResponse.json({ ok: true, sent: result.sent });
});
