import { NextResponse } from "next/server";
import { calendarMonth } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { requireAdmin } from "@/lib/session";

export const GET = withErrors(async (request: Request) => {
  await requireAdmin();
  const month = new URL(request.url).searchParams.get("month") || "";
  return NextResponse.json({ items: await calendarMonth(month) });
});
