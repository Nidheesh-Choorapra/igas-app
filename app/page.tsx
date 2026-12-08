import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PublicSite } from "@/components/public-site";
import { publicStudio } from "@/lib/db";
import { getSession } from "@/lib/session";

function hostnameOf(value: string | undefined) {
  if (!value) return "";
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return "";
  }
}

async function onPublicSite() {
  const host = ((await headers()).get("host") || "").split(":")[0].trim().toLowerCase();
  const publicHost = hostnameOf(process.env.APP_URL);
  const adminHost = hostnameOf(process.env.ADMIN_URL);
  return Boolean(publicHost && adminHost && publicHost !== adminHost && host === publicHost);
}

export async function generateMetadata(): Promise<Metadata> {
  if (!(await onPublicSite())) return {};
  return {
    title: { absolute: "Iga's Makeover" },
    description: "Bridal makeup, hair styling and saree draping in Kerala. Grace, made to last.",
    robots: { index: true, follow: true },
    openGraph: {
      title: "Iga's Makeover",
      description: "Bridal makeup, hair styling and saree draping in Kerala.",
      url: "https://igasmakeover.in",
    },
  };
}

export default async function HomePage() {
  if (await onPublicSite()) {
    return <PublicSite studio={await publicStudio()} />;
  }
  const session = await getSession();
  redirect(session.admin ? "/app" : "/login");
}
