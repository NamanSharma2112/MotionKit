import type { Metadata } from "next";
import PageHeader from "../compoents/ui/PageHeader";
import MorePlaygrounds from "../compoents/ui/MorePlaygrounds";
import AsciiAnimator from "./Animator";

export const metadata: Metadata = {
  title: "ASCII animator",
  description: "Turn images, videos or your camera into animated ASCII art. Export text, coloured HTML, React, SVG, PNG or a video clip.",
  alternates: { canonical: "/ascii" },
};

export default function AsciiPage() {
  return (
    <main className="mk-page">
      <PageHeader title="ASCII animator" description="Turn an image, a video or your camera into animated text art, then export it in colour." />
      <AsciiAnimator />
      <MorePlaygrounds current="/ascii" />
    </main>
  );
}
