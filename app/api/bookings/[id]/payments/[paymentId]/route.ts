import { NextResponse } from "next/server";
import { removePayment } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { requireAdmin } from "@/lib/session";

export const DELETE = withErrors(async (_request: Request, context: { params: Promise<{ id: string; paymentId: string }> }) => {
  await requireAdmin();
  const { id, paymentId } = await context.params;
  return NextResponse.json(await removePayment(id, paymentId));
});
