import { NextResponse } from "next/server";
import { getBooking, updateBooking } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { bookingUpdateSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_request: Request, context: Context) => {
  await requireAdmin();
  const { id } = await context.params;
  return NextResponse.json(await getBooking(id));
});

export const PATCH = withErrors(async (request: Request, context: Context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = bookingUpdateSchema.parse(await request.json());
  return NextResponse.json(await updateBooking(id, body));
});
