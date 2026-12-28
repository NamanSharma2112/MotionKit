import type { Metadata } from "next";
import PageHeader from "../compoents/ui/PageHeader";
import MorePlaygrounds from "../compoents/ui/MorePlaygrounds";
import SvgStudio from "./Studio";
import "./svg.css";

export const metadata: Metadata = {
  title: "SVG studio",
  description: "Draw or import SVGs, trace images into clean vector paths, and export SVG, React, PNG or an SVG that draws itself.",
  alternates: { canonical: "/svg" },
};

export default function SvgPage() {
  return (
    <main className="mk-page svg-page">
      <PageHeader title="SVG studio" description="Draw or import vectors, trace an image into clean paths, then export SVG, React, PNG or an SVG that draws itself." />
      <SvgStudio />
      <MorePlaygrounds current="/svg" />
    </main>
  );
}
