import type { Metadata } from "next";
import PageHeader from "../compoents/ui/PageHeader";
import MorePlaygrounds from "../compoents/ui/MorePlaygrounds";
import CssPlayground from "./Playground";

export const metadata: Metadata = {
  title: "CSS playground",
  description: "Style an element with hover, pressed and enter states, shape its easing or spring, and export CSS, Tailwind or Motion code.",
  alternates: { canonical: "/css" },
};

export default function CSSPlaygroundPage() {
  return (
    <main className="mk-page">
      <PageHeader title="CSS playground" description="Style one element across its hover, pressed and enter states, shape the easing, then copy CSS, Tailwind or Motion." />
      <CssPlayground />
      <MorePlaygrounds current="/css" />
    </main>
  );
}
