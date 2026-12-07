import { NextResponse } from "next/server";
import { createAgreementLink, revokeAgreement } from "@/lib/agreements";
import { withErrors } from "@/lib/http";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await context.params;
  const link = await createAgreementLink(id);
  return NextResponse.json({ url: link.url });
});

export const DELETE = withErrors(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await context.params;
  await revokeAgreement(id);
  return NextResponse.json({ ok: true });
});
