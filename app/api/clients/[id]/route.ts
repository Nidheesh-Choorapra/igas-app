import { NextResponse } from "next/server";
import { getClient, updateClient } from "@/lib/bookings";
import { withErrors } from "@/lib/http";
import { clientInputSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

export const GET = withErrors(async (_request: Request, context: Context) => {
  await requireAdmin();
  const { id } = await context.params;
  return NextResponse.json(await getClient(id));
});

export const PATCH = withErrors(async (request: Request, context: Context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = clientInputSchema.parse(await request.json());
  return NextResponse.json(await updateClient(id, body));
});
