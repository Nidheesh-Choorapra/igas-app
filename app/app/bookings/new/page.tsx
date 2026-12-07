import { BookingForm } from "@/components/booking-form";
import { clientChoices } from "@/lib/bookings";
import { todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ client?: string; date?: string }> }) {
  const params = await searchParams;
  const clients = await clientChoices();
  const prefill = clients.find((client) => client.id === params.client);
  return (
    <BookingForm
      mode="create"
      clients={clients}
      initial={
        prefill || params.date
          ? {
              status: "lead",
              clientId: prefill?.id || "",
              category: "bridal",
              eventDate: params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayIso(),
              readyBy: "08:00",
              location: "",
              mapUrl: "",
              serviceLines: [{ makeup: true, hair: false, saree: false, count: 1 }],
              totalAmount: 0,
              notes: "",
              name: prefill?.name || "",
              phone: prefill?.phone || "",
              instagram: prefill?.instagram || "",
              email: prefill?.email || "",
              address: prefill?.address || "",
            }
          : undefined
      }
    />
  );
}
