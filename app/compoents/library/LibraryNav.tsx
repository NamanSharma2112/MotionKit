"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { categories, componentHref, componentMeta } from "../site";

export default function LibraryNav() {
  const pathname = usePathname();
  const root = useRef<HTMLElement>(null);

  // Bring the current entry into view inside the sidebar, never the page.
  useEffect(() => {
    const nav = root.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !link) return;
    const top = link.offsetTop;
    if (top < nav.scrollTop + 40 || top > nav.scrollTop + nav.clientHeight - 60) {
      nav.scrollTop = top - nav.clientHeight / 2;
    }
  }, [pathname]);

  return (
    <nav className="mk-side" aria-label="Components" ref={root}>
      {categories.map((c) => (
        <div key={c.id} className="mk-side-group">
          <p className="mk-side-head">{c.label}</p>
          {Object.entries(componentMeta)
            .filter(([, m]) => m.category === c.id)
            .map(([slug, m]) => (
              <Link
                key={slug}
                href={componentHref(slug)}
                className="mk-side-link"
                aria-current={pathname === componentHref(slug) ? "page" : undefined}
                prefetch={false}
              >
                {m.title}
                {m.isNew && <span className="mk-side-dot" title="New" />}
              </Link>
            ))}
        </div>
      ))}
    </nav>
  );
}
