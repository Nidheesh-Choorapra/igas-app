import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { assertRateLimit, clientIp, ensureUnderLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/schemas";
import { startSession } from "@/lib/session";

export const POST = withErrors(async (request: Request) => {
  const ip = clientIp(request.headers.get("x-forwarded-for"));
  const limitKey = `login:${ip}`;
  ensureUnderLimit(limitKey, 5, 15 * 60 * 1000, "Too many attempts. Try again in a few minutes.");
  const body = loginSchema.parse(await request.json());
  const settings = await getSettings();
  const email = body.email.trim().toLowerCase();
  const matches = email === settings.admin.email && (await bcrypt.compare(body.password, settings.admin.passwordHash));
  if (!matches) {
    assertRateLimit(limitKey, 5, 15 * 60 * 1000, "Too many attempts. Try again in a few minutes.");
    return NextResponse.json({ error: "That email or password isn't right." }, { status: 401 });
  }
  const session = await startSession(body.remember !== false);
  session.admin = true;
  session.email = settings.admin.email;
  await session.save();
  return NextResponse.json({ ok: true });
});
