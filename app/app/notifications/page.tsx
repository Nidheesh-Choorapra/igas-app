import { NotificationsScreen } from "@/components/notifications-screen";
import { recentNotifications } from "@/lib/notify";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const inbox = await recentNotifications(100);
  return <NotificationsScreen initial={inbox.items} />;
}
