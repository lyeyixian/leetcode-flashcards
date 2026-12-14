import { notFound } from "next/navigation";
import { OpenCard } from "@/components/OpenCard";
import { getClientContent, getContent } from "@/lib/content";

export function generateStaticParams() {
  return getContent().cards.map((c) => ({ number: String(c.number) }));
}

export const dynamicParams = false;

export default async function CardPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const content = getClientContent();
  const card = content.cards.find((c) => c.number === Number(number));
  if (!card) notFound();
  return (
    <OpenCard
      card={card}
      patterns={content.patterns}
      tree={content.tree}
      popularLists={content.popularLists}
      companyLists={content.companyLists}
    />
  );
}
