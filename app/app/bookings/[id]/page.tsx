import { BookingDetail } from "@/components/booking-detail";
import { getBooking } from "@/lib/bookings";
import { getSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [booking, settings] = await Promise.all([getBooking(id), getSettings()]);
  return <BookingDetail booking={booking} studioReady={Boolean(settings.studioAddress?.trim())} />;
}
