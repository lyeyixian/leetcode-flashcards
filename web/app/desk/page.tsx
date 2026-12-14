import { DeskView } from "@/components/DeskView";
import { getContent } from "@/lib/content";

export const metadata = { title: "Desk list" };

export default function DeskPage() {
  const c = getContent();
  return (
    <DeskView
      cards={c.cards.map(({ number, title, url, pattern }) => ({ number, title, url, pattern }))}
      patterns={c.patterns.map(({ id, name }) => ({ id, name }))}
    />
  );
}
