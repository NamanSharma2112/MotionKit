import type { Metadata } from "next";
import PageHeader from "../compoents/ui/PageHeader";
import MorePlaygrounds from "../compoents/ui/MorePlaygrounds";
import ShaderStudio from "./Studio";

export const metadata: Metadata = {
  title: "Shader playground",
  description: "Tune GPU backgrounds live or write your own GLSL. Import from Shadertoy and export a React component, a plain HTML page, PNG or video.",
  alternates: { canonical: "/shaders" },
};

export default function ShadersPage() {
  return (
    <main className="mk-page">
      <PageHeader title="Shader playground" description="GPU backgrounds you can tune live. Start from a preset or write your own GLSL, then take it with you as React, HTML or video." />
      <ShaderStudio />
      <MorePlaygrounds current="/shaders" />
    </main>
  );
}
