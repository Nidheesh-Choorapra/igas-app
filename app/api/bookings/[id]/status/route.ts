import { NextResponse } from "next/server";
import { setBookingStatus } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { statusChangeSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = statusChangeSchema.parse(await request.json());
  return NextResponse.json(await setBookingStatus(id, body.status, body.reason || ""));
});
