"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { categories, componentMeta, componentSlugs, type CategoryId } from "../site";
import ComponentGrid from "../home/ComponentGrid";
import SegmentedTabs from "../ui/SegmentedTabs";

type Filter = "all" | "new" | CategoryId;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  ...categories.map((c) => ({ value: c.id as Filter, label: c.label })),
];

export default function LibraryBrowser() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());

  const slugs = useMemo(
    () =>
      componentSlugs.filter((slug) => {
        const m = componentMeta[slug];
        if (filter === "new" ? !m.isNew : filter !== "all" && m.category !== filter) return false;
        return !search || `${m.title} ${m.description} ${m.category}`.toLowerCase().includes(search);
      }),
    [filter, search],
  );

  return (
    <>
      <div className="mk-filter">
        <SegmentedTabs size="sm" label="Category" items={FILTERS} value={filter} onChange={setFilter} />
        <label className="mk-filter-search">
          <Search size={14} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter components"
            aria-label="Filter components"
          />
        </label>
      </div>
      <p className="mk-sr-only" role="status">
        {slugs.length} components
      </p>
      {slugs.length > 0 ? (
        <ComponentGrid slugs={slugs} />
      ) : (
        <div className="mk-empty">
          <p className="mk-card-title">No components match</p>
          <p className="mk-card-desc">Try another word or category.</p>
          <button
            type="button"
            className="mk-btn mk-btn-ghost mk-btn-sm"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            <X size={14} /> Clear filters
          </button>
        </div>
      )}
    </>
  );
}
