import { BookingForm } from "@/components/booking-form";
import { clientChoices, getBooking } from "@/lib/bookings";

export const dynamic = "force-dynamic";

export default async function EditBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [booking, clients] = await Promise.all([getBooking(id), clientChoices()]);
  const paid = booking.payments.reduce((sum, payment) => sum + payment.amount, 0);
  return (
    <BookingForm
      mode="edit"
      bookingId={booking.id}
      clients={clients}
      signed={booking.agreement?.status === "signed"}
      linkSent={booking.agreement?.status === "sent"}
      alreadyPaid={paid}
      initial={{
        status: booking.status,
        clientId: booking.client.id,
        category: booking.category,
        eventDate: booking.eventDate,
        readyBy: booking.readyBy,
        location: booking.location,
        mapUrl: booking.mapUrl,
        serviceLines: booking.serviceLines,
        days: booking.days,
        totalAmount: booking.totalAmount,
        notes: booking.notes,
        name: booking.client.name,
        phone: booking.client.phone,
        instagram: booking.client.instagram,
        email: booking.client.email,
        address: booking.client.address,
      }}
    />
  );
}
