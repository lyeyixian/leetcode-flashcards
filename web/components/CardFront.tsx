import type { Card } from "@/lib/content/types";

export function CardFront({ card, tags }: { card: Card; tags: string[] }) {
  return (
    <section className="card-front" aria-label="Card front">
      <p className="meta">
        <span>{card.number}</span>
        <span className={`difficulty ${card.difficulty.toLowerCase()}`}>{card.difficulty}</span>
      </p>
      <h2 className="card-title">
        <a href={card.url} target="_blank" rel="noopener noreferrer">
          {card.title}
        </a>
      </h2>
      {tags.length > 0 && (
        <ul className="tags" aria-label="List tags">
          {tags.map((t) => (
            <li key={t} className={t === "new" ? "tag tag-new" : "tag"}>
              {t}
            </li>
          ))}
        </ul>
      )}
      <p className="ask">{card.ask}</p>
      <p className="example">
        <span className="label">Example</span> {card.example}
      </p>
      <p className="constraints">
        <span className="label">Constraints</span> {card.constraints}
      </p>
    </section>
  );
}
