import type { ReactNode } from "react";

export interface TimelineEntry {
  period: string;
  title: string;
  note?: string;
  href?: string;
}

export function Timeline({ entries }: { entries: readonly TimelineEntry[] }) {
  return (
    <ul className="sj-timeline">
      {entries.map(({ period, title, note, href }) => (
        <li key={period + "-" + title}>
          <span>{period}</span>
          <strong>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {title}
              </a>
            ) : (
              title
            )}
          </strong>
          {note && <p>{note}</p>}
        </li>
      ))}
    </ul>
  );
}

export interface SkillGridProps {
  items: readonly { name: string; icon: ReactNode }[];
  showNames?: boolean;
}

export function SkillGrid({ items, showNames = false }: SkillGridProps) {
  return (
    <ul className="sj-skill-grid" data-labels={showNames}>
      {items.map(({ name, icon }) => (
        <li key={name}>
          <div aria-hidden="true">{icon}</div>
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}
