import { AppShell } from "@/components/shell";
import { unreadCount } from "@/lib/notify";
import { requirePage } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function StudioTemplate({ children }: { children: React.ReactNode }) {
  await requirePage();
  const unread = await unreadCount();
  return <AppShell unread={unread}>{children}</AppShell>;
}
