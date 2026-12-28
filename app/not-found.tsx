import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "./compoents/ui/PageHeader";
import MorePlaygrounds from "./compoents/ui/MorePlaygrounds";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mk-page">
      <PageHeader title="This page doesn’t exist" description="The link may be old, or the address has a typo. The components and playgrounds are all still here.">
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/components" className="mk-btn mk-btn-primary">
            Browse components
          </Link>
          <Link href="/" className="mk-btn mk-btn-ghost">
            Go to the homepage
          </Link>
        </div>
      </PageHeader>
      <MorePlaygrounds current="" />
    </main>
  );
}
