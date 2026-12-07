import { NextResponse } from "next/server";
import { readSignLink, submitSignature } from "@/lib/agreements";
import { withErrors } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { signSchema } from "@/lib/schemas";

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export const GET = withErrors(async (_request: Request, context: { params: Promise<{ token: string }> }) => {
  const { token } = await context.params;
  const result = await readSignLink(token);
  return NextResponse.json(result, { headers: noStore });
});

export const POST = withErrors(async (request: Request, context: { params: Promise<{ token: string }> }) => {
  const ip = clientIp(request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip"));
  assertRateLimit(`sign:${ip}`, 20, 15 * 60 * 1000, "Please wait a moment and try again.");
  const { token } = await context.params;
  const existing = await readSignLink(token);
  if (!existing.active) return NextResponse.json(existing, { headers: noStore });
  const body = signSchema.parse(await request.json());
  const result = await submitSignature(token, body, {
    ip,
    userAgent: request.headers.get("user-agent") || "",
  });
  return NextResponse.json(result, { headers: noStore });
});
