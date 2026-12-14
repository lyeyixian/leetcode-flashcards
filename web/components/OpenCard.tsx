"use client";

import type { CardPattern } from "@/lib/content/client";
import type { Card, DecisionTree, ProblemList } from "@/lib/content/types";
import { listTags } from "@/lib/tags";
import { useApp } from "./AppProvider";
import { Flashcard } from "./Flashcard";

/** A card with all its steps open, as the patterns page shows it. */
export function OpenCard(props: {
  card: Card;
  patterns: CardPattern[];
  tree: DecisionTree;
  popularLists: ProblemList[];
  companyLists: Record<string, ProblemList>;
}) {
  const { settings } = useApp();
  return (
    <Flashcard
      card={props.card}
      patterns={props.patterns}
      tree={props.tree}
      tags={listTags(props.card, props.popularLists, props.companyLists, settings.companies)}
      open
    />
  );
}
