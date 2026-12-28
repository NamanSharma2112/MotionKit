import type { Metadata } from "next";
import PageHeader from "../compoents/ui/PageHeader";
import MorePlaygrounds from "../compoents/ui/MorePlaygrounds";
import BackgroundStudio from "./Studio";

export const metadata: Metadata = {
  title: "Background playground",
  description: "Build gradients, mesh backgrounds and grid patterns, check text contrast, and export CSS, Tailwind, React or PNG.",
  alternates: { canonical: "/background" },
};

export default function BackgroundPage() {
  return (
    <main className="mk-page">
      <PageHeader title="Background playground" description="Gradients, draggable meshes and grid patterns. Start from a preset or build your own, then export CSS, Tailwind, React or a PNG." />
      <BackgroundStudio />
      <MorePlaygrounds current="/background" />
    </main>
  );
}
