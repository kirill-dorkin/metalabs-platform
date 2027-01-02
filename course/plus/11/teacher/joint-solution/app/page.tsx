import BookingForm from "./BookingForm";
import { readBookings, TIMES } from "./store";

export default async function Home() {
  const bookings = await readBookings();
  return (
    <>
      <h1>Запись в барбершоп</h1>
      <BookingForm times={TIMES} />
      <ul>
        {bookings.map((booking) => (
          <li key={booking.time}>{booking.time}, {booking.name}</li>
        ))}
      </ul>
    </>
  );
}
