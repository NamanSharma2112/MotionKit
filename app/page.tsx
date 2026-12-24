import { ArrowRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import Hero from "./compoents/home/Hero";
import HeroCollage from "./compoents/home/HeroCollage";
import ImportLine from "./compoents/home/ImportLine";
import ComponentGrid from "./compoents/home/ComponentGrid";
import Spotlight from "./compoents/home/Spotlight";
import { ClosingCta, Faq, Playgrounds, Principles } from "./compoents/home/Sections";
import { componentSlugs } from "./compoents/site";
import { GithubIcon } from "./compoents/home/icons";
import TweakHost from "./compoents/home/TweakHost";

/* A taste of the library; the rest lives on /components. */
const FEATURED = [
  "dot-globe",
  "keycaps",
  "dock",
  "chrome-blob",
  "dynamic-island",
  "ring-gallery",
  "rolling-price",
  "coin-flip",
  "slide-to-confirm",
  "wheel-picker",
  "toast-stack",
  "layer-stack",
];

export default function Home() {
  return (
    <div className="mk-root">
      <main>
        <Hero />
        <HeroCollage />

        <section className="mk-section" id="components">
          <div className="mk-section-head">
            <ImportLine />
            <h2 className="mk-h2">
              Copy-paste components
              <br />
              with motion built in
            </h2>
            <p className="mk-lead">
              Globes, coins, docks, sliders and menus. Every card is the real component running
              live, in 2D and 3D.
            </p>
            <div className="mk-hero-ctas">
              <Link href="/components" className="mk-btn mk-btn-primary">
                <LayoutGrid size={15} /> See all {componentSlugs.length} components
              </Link>
              <a
                href="https://github.com/NamanSharma2112/MotionKit"
                target="_blank"
                rel="noopener noreferrer"
                className="mk-btn mk-btn-ghost"
              >
                <GithubIcon size={15} /> View source
              </a>
            </div>
          </div>
          <ComponentGrid slugs={FEATURED} />
          <div className="mk-grid-more">
            <Link href="/components" className="mk-btn mk-btn-ghost">
              Browse all {componentSlugs.length} components <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <Spotlight />
        <Playgrounds />
        <Principles />
        <Faq />
        <ClosingCta />
      </main>
      <TweakHost />
    </div>
  );
}
