import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { HttpError, withErrors } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { resetSchema } from "@/lib/schemas";

export const POST = withErrors(async (request: Request) => {
  const ip = clientIp(request.headers.get("x-forwarded-for"));
  assertRateLimit(`reset:${ip}`, 8, 15 * 60 * 1000, "Too many attempts. Try again in a few minutes.");
  const body = resetSchema.parse(await request.json());
  const settings = await getSettings();
  const hash = createHash("sha256").update(body.token).digest("hex");
  const expires = settings.admin.resetExpires?.getTime() ?? 0;
  if (!settings.admin.resetTokenHash || settings.admin.resetTokenHash !== hash || expires < Date.now()) {
    throw new HttpError(400, "This reset link is no longer active.");
  }
  settings.admin.passwordHash = await bcrypt.hash(body.password, 12);
  settings.admin.resetTokenHash = "";
  settings.admin.resetExpires = undefined;
  await settings.save();
  return NextResponse.json({ ok: true });
});
