import { NextResponse } from "next/server";
import { withErrors } from "@/lib/http";
import { getSession } from "@/lib/session";

export const POST = withErrors(async () => {
  const session = await getSession();
  session.destroy();
  return NextResponse.json({ ok: true });
});
