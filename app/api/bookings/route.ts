import { NextResponse } from "next/server";
import { createBooking, listBookings } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { bookingCreateSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const GET = withErrors(async (request: Request) => {
  await requireAdmin();
  const params = new URL(request.url).searchParams;
  const data = await listBookings({
    status: params.get("status") || undefined,
    category: params.get("category") || undefined,
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
    q: params.get("q") || undefined,
    page: Number(params.get("page") || 1),
  });
  return NextResponse.json(data);
});

export const POST = withErrors(async (request: Request) => {
  await requireAdmin();
  const body = bookingCreateSchema.parse(await request.json());
  const result = await createBooking(body);
  return NextResponse.json(result, { status: 201 });
});
