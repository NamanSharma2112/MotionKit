"use client";

import { useEffect } from "react";
import Link from "next/link";
import PageHeader from "./compoents/ui/PageHeader";

/* Shown in place of a page that crashed. The header and footer keep working. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="mk-page">
      <PageHeader title="This page stopped working" description="Try again first. Anything you made in a playground is saved in this browser, so it should still be there.">
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="mk-btn mk-btn-primary" onClick={() => retry()}>
            Try again
          </button>
          <Link href="/" className="mk-btn mk-btn-ghost">
            Go to the homepage
          </Link>
        </div>
      </PageHeader>
      {digest && <p className="text-center text-[12.5px] text-mk-muted">Error code: {digest}</p>}
    </main>
  );
}
