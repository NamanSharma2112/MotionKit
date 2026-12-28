import type { Metadata } from "next";
import PageHeader from "../compoents/ui/PageHeader";
import MorePlaygrounds from "../compoents/ui/MorePlaygrounds";
import ShadowStudio from "./Studio";

export const metadata: Metadata = {
  title: "Shadow studio",
  description: "Design layered box shadows with a draggable light source, then export CSS, Tailwind, a full elevation scale or W3C design tokens with dark mode.",
  alternates: { canonical: "/shadow" },
};

export default function ShadowPage() {
  return (
    <main className="mk-page">
      <PageHeader
        title="Shadow studio"
        description="Stack realistic shadows, aim them with a light source, then export CSS, Tailwind or a whole elevation scale for your design system."
      />
      <ShadowStudio />
      <MorePlaygrounds current="/shadow" />
    </main>
  );
}
