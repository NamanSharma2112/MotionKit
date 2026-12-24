"use client";

import { catalog, catalogBySlug } from "./catalog";
import ShowcaseCard from "./ShowcaseCard";

export default function ComponentGrid({ slugs }: { slugs?: string[] }) {
  const items = slugs ? slugs.map((s) => catalogBySlug[s]) : catalog;
  return (
    <div className="mk-grid">
      {items.map((item) => (
        <ShowcaseCard key={item.slug} item={item} />
      ))}
    </div>
  );
}
