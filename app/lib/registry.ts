import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { componentMeta, componentSlugs } from "../compoents/site";

export const SITE_URL = "https://www.motionlib.me";

/* Where each component's source lives, relative to app/compoents. The files on
   disk are the single source: pages, the copy buttons and the shadcn registry
   all read them, so what people copy is always what runs here. */
const FILES: Record<string, string[]> = {
  "svg-gradient-trace": ["Name.tsx"],
  "play-pause-morph": ["PlayPauseMorph.tsx"],
  "gooey-dropdown": ["GooeyDropdown.tsx"],
  "animated-counter": ["AnimatedCounter.tsx"],
  "character-counter": ["CharacterCounter.tsx"],
  "animate-presence-modes": ["AnimatePresenceModes.tsx"],
  "stacked-cards": ["StackedCards.tsx"],
  "gooey-search": ["Gooey.tsx"],
  "text-scramble": ["TextScramble.tsx"],
  "staggered-list": ["StaggeredList.tsx"],
  "smooth-button": ["button.tsx"],
  typewriter: ["Typewriter.tsx"],
  "magnetic-button": ["MagneticButton.tsx"],
  "letter-swap": ["LetterSwap.tsx"],
  "parallax-tilt-card": ["ParallaxTiltCard.tsx"],
  "scroll-reveal": ["ScrollReveal.tsx"],
  "squiggly-text": ["SquigglyText.tsx"],
  "bunny-mascot": ["BunnyIcon.tsx"],
  "chrome-blob": ["kit/ChromeBlob.tsx"],
  "dot-globe": ["kit/DotGlobe.tsx"],
  "ring-gallery": ["kit/RingGallery.tsx"],
  "coin-flip": ["kit/CoinFlip.tsx"],
  keycaps: ["kit/Keycaps.tsx"],
  "credit-card-3d": ["kit/CreditCard3D.tsx"],
  "dice-roll": ["kit/DiceRoll.tsx"],
  "split-flap": ["kit/SplitFlap.tsx"],
  "cover-flow": ["kit/CoverFlow.tsx"],
  "wheel-picker": ["kit/WheelPicker.tsx"],
  "layer-stack": ["kit/LayerStack.tsx"],
  "hold-button": ["kit/HoldButton.tsx"],
  "slide-to-confirm": ["kit/SlideToConfirm.tsx"],
  "like-button": ["kit/LikeButton.tsx"],
  "otp-input": ["kit/OtpInput.tsx"],
  "elastic-slider": ["kit/ElasticSlider.tsx"],
  "reorder-list": ["kit/ReorderList.tsx"],
  dock: ["kit/Dock.tsx"],
  "morph-menu": ["kit/MorphMenu.tsx"],
  "tooltip-group": ["kit/TooltipGroup.tsx"],
  "rolling-price": ["kit/RollingPrice.tsx"],
  "thinking-text": ["kit/ThinkingText.tsx"],
  "dynamic-island": ["kit/DynamicIsland.tsx"],
  "toast-stack": ["kit/ToastStack.tsx"],
  "avatar-group": ["kit/AvatarGroup.tsx"],
};

/* Templates are copyable too, but have no component page of their own. */
const TEMPLATES: Record<string, { title: string; description: string; files: string[] }> = {
  "workspace-dashboard": {
    title: "Workspace dashboard",
    description: "A project workspace with working popovers, tasks and a command palette.",
    files: ["templates/WorkspaceDashboard.tsx"],
  },
  "edit-profile": {
    title: "Edit profile modal",
    description: "A profile form with a live preview card and a shared-layout transition.",
    files: ["EditProfileModal.tsx"],
  },
  "apple-accordion": {
    title: "Apple accordion",
    description: "An expandable accordion with a media panel that crossfades between items.",
    files: ["apple-accordion/AppleAccordion.tsx", "apple-accordion/data.ts", "apple-accordion/icons.tsx"],
  },
};

export const registryNames = [...componentSlugs, ...Object.keys(TEMPLATES)];

const read = async (file: string) =>
  (await readFile(path.join(process.cwd(), "app", "compoents", file), "utf8")).replace(/\r\n/g, "\n");

/** npm packages imported by the source, minus React itself. */
function packages(source: string) {
  const found = new Set<string>();
  for (const [, from] of source.matchAll(/from\s+["']([^."'][^"']*)["']/g)) {
    const name = from.startsWith("@") ? from.split("/").slice(0, 2).join("/") : from.split("/")[0];
    if (!["react", "react-dom", "next"].includes(name)) found.add(name);
  }
  return [...found].sort();
}

export async function getEntry(slug: string) {
  const template = TEMPLATES[slug];
  const meta = componentMeta[slug] ?? template;
  const paths = FILES[slug] ?? template?.files;
  if (!meta || !paths) return null;

  const files = await Promise.all(
    paths.map(async (file) => ({
      name:
        paths.length === 1
          ? `components/motion/${slug}.tsx`
          : `components/motion/${slug}/${path.basename(file)}`,
      content: await read(file),
    })),
  );
  return {
    slug,
    title: meta.title,
    description: meta.description,
    dependencies: packages(files.map((f) => f.content).join("\n")),
    files,
  };
}

/** The shape `npx shadcn add <url>` expects. */
export async function registryItem(slug: string) {
  const entry = await getEntry(slug);
  if (!entry) return null;
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: entry.slug,
    type: "registry:component",
    title: entry.title,
    description: entry.description,
    dependencies: entry.dependencies,
    files: entry.files.map((f) => ({
      path: f.name,
      type: "registry:component",
      target: f.name,
      content: f.content,
    })),
  };
}
