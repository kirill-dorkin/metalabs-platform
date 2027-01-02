import { memes } from "../../data";
import Exhibit from "../../Exhibit";

type Props = { params: Promise<{ id: string }> };

// ▸ 4
export default async function MemePage({ params }: Props) {
  const { id } = await params;
  return <Exhibit id={id} />;
}
// ◂

// ▸ 7
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const meme = memes.find((m) => m.id === id);
  return { title: meme?.title };
}
// ◂
