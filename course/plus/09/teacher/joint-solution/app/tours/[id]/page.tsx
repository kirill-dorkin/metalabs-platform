import { notFound } from "next/navigation";
import { tours } from "../../data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return { title: tours.find((t) => t.id === id)?.title };
}

export default async function TourPage({ params }: Props) {
  const { id } = await params;
  const tour = tours.find((t) => t.id === id);
  if (!tour) notFound();
  return (
    <>
      <h1>{tour.title}</h1>
      <p>Высота: {tour.height} м</p>
      <p>Дней: {tour.days}</p>
      <p>{tour.text}</p>
    </>
  );
}
