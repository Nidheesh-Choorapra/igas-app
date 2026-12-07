import { ClientForm } from "@/components/client-form";
import { getClient } from "@/lib/bookings";

export const dynamic = "force-dynamic";

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { client } = await getClient(id);
  return <ClientForm id={client.id} initial={client} />;
}
