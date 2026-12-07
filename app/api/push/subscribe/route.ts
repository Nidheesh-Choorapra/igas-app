import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { PushSubscription } from "@/lib/models";
import { pushSubscribeSchema, pushUnsubscribeSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async (request: Request) => {
  await requireAdmin();
  await db();
  const body = pushSubscribeSchema.parse(await request.json());
  const label = body.deviceLabel || request.headers.get("user-agent")?.slice(0, 120) || "This device";
  await PushSubscription.findOneAndUpdate(
    { endpoint: body.endpoint },
    { endpoint: body.endpoint, keys: body.keys, deviceLabel: label },
    { upsert: true, new: true },
  );
  return NextResponse.json({ ok: true });
});

export const DELETE = withErrors(async (request: Request) => {
  await requireAdmin();
  await db();
  const body = pushUnsubscribeSchema.parse(await request.json());
  await PushSubscription.deleteOne({ endpoint: body.endpoint });
  return NextResponse.json({ ok: true });
});
