import type { Metadata } from "next";
import LibraryBrowser from "../compoents/library/LibraryBrowser";
import TweakHost from "../compoents/home/TweakHost";
import PageHeader from "../compoents/ui/PageHeader";
import { componentSlugs } from "../compoents/site";

const description = `${componentSlugs.length} animated React components in 2D and 3D. Preview, tune, then copy or install.`;

export const metadata: Metadata = { title: "Components", description };

export default function ComponentsPage() {
  return (
    <main className="mk-page">
      <PageHeader title="Components" description={description} />
      <LibraryBrowser />
      <TweakHost />
    </main>
  );
}
