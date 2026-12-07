import { NextResponse } from "next/server";
import { createClient, listClients } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { clientInputSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const GET = withErrors(async (request: Request) => {
  await requireAdmin();
  const q = new URL(request.url).searchParams.get("q") || "";
  return NextResponse.json({ items: await listClients(q) });
});

export const POST = withErrors(async (request: Request) => {
  await requireAdmin();
  const body = clientInputSchema.parse(await request.json());
  return NextResponse.json(await createClient(body), { status: 201 });
});
