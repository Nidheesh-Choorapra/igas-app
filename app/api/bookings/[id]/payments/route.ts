import { NextResponse } from "next/server";
import { addPayment } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { paymentSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = paymentSchema.parse(await request.json());
  return NextResponse.json(await addPayment(id, body));
});
