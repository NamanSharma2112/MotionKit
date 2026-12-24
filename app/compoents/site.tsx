import type { ReactNode } from "react";
import {
  Box,
  Code2,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  PenTool,
  Sparkles,
  Terminal,
} from "lucide-react";

/* Single source for site navigation: the header menu, the ⌘K palette,
   the homepage and the "more playgrounds" rail all read from here. */

export type Playground = {
  href: string;
  title: string;
  desc: string;
  icon: ReactNode;
  art: string;
};

export const playgrounds: Playground[] = [
  { href: "/svg", title: "SVG maker", desc: "Draw paths and export animated SVG.", icon: <PenTool size={15} />, art: "svg" },
  { href: "/shaders", title: "Shaders", desc: "Tweak GPU gradients in real time.", icon: <Sparkles size={15} />, art: "shader" },
  { href: "/ascii", title: "ASCII animator", desc: "Turn images into living text art.", icon: <Terminal size={15} />, art: "ascii" },
  { href: "/isometric", title: "Isometric maker", desc: "Stack blocks on an isometric grid.", icon: <Box size={15} />, art: "iso" },
  { href: "/shadow", title: "Shadow studio", desc: "Layer soft, realistic box shadows.", icon: <Layers size={15} />, art: "shadow" },
  { href: "/background", title: "Backgrounds", desc: "Gradient and grid backdrops.", icon: <ImageIcon size={15} />, art: "bg" },
  { href: "/css", title: "CSS playground", desc: "Try properties and copy the result.", icon: <Code2 size={15} />, art: "css" },
];

export const templatesLink: Playground = {
  href: "/templates",
  title: "Templates",
  desc: "Bigger compositions, ready to drop in.",
  icon: <LayoutTemplate size={15} />,
  art: "tpl",
};

export const categories = [
  { id: "3d", label: "3D" },
  { id: "actions", label: "Actions" },
  { id: "inputs", label: "Inputs" },
  { id: "navigation", label: "Navigation" },
  { id: "text", label: "Text" },
  { id: "display", label: "Display" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

export type ComponentMeta = {
  title: string;
  description: string;
  category: CategoryId;
  isNew?: boolean;
};

/* Every component in the library. Order here is the order on the site. */
export const componentMeta: Record<string, ComponentMeta> = {
  "chrome-blob": { title: "Chrome blob", description: "Liquid metal that melts, turns and follows the cursor, drawn in one WebGL shader.", category: "3d", isNew: true },
  "dot-globe": { title: "Dot globe", description: "A draggable dotted Earth with live arcs between cities. No textures, no three.js.", category: "3d", isNew: true },
  "ring-gallery": { title: "Ring gallery", description: "Cards on a turning ring. Throw it and it lands square on a card.", category: "3d", isNew: true },
  "coin-flip": { title: "Coin flip", description: "A thick coin with a real edge that tosses, spins and bounces to a fair result.", category: "3d", isNew: true },
  "keycaps": { title: "Keycaps", description: "Chunky 3D keys that sink when you press them, or the real ones on your keyboard.", category: "3d", isNew: true },
  "credit-card-3d": { title: "Credit card", description: "Leans toward the pointer with a foil sheen and flips to show the back.", category: "3d", isNew: true },
  "dice-roll": { title: "Dice roll", description: "Solid dice that tumble on both axes and settle on a random face.", category: "3d", isNew: true },
  "split-flap": { title: "Split-flap board", description: "A departures board whose letters flap through the alphabet to the next message.", category: "3d", isNew: true },
  "cover-flow": { title: "Cover flow", description: "Angled covers that swing to face you as you drag, click or use the arrow keys.", category: "3d", isNew: true },
  "wheel-picker": { title: "Wheel picker", description: "Curved drums with momentum and snapping. Works with touch, wheel and keyboard.", category: "3d", isNew: true },
  "layer-stack": { title: "Layer stack", description: "Isometric layers that lift apart to show what sits underneath.", category: "3d", isNew: true },
  "parallax-tilt-card": { title: "Parallax tilt card", description: "3D perspective and glare that track the pointer.", category: "3d" },

  "hold-button": { title: "Hold to confirm", description: "Destructive actions fill as you hold and rewind when you let go.", category: "actions", isNew: true },
  "slide-to-confirm": { title: "Slide to confirm", description: "Drag the knob across to commit. It springs back if you change your mind.", category: "actions", isNew: true },
  "like-button": { title: "Like button", description: "The heart pops, sparks fly and the count rolls over.", category: "actions", isNew: true },
  "smooth-button": { title: "Smooth button", description: "Idle, loading and success states that blur into each other.", category: "actions" },
  "magnetic-button": { title: "Magnetic button", description: "A button that leans toward your cursor.", category: "actions" },
  "play-pause-morph": { title: "Play / pause morph", description: "Icon paths morph between states on a spring.", category: "actions" },

  "otp-input": { title: "One-time code", description: "Digits rise into place under a travelling focus ring. Paste and autofill work.", category: "inputs", isNew: true },
  "elastic-slider": { title: "Elastic slider", description: "Pull past either end and the track stretches, then snaps back.", category: "inputs", isNew: true },
  "reorder-list": { title: "Reorder list", description: "Drag rows into order and tick them off. Arrow keys work too.", category: "inputs", isNew: true },
  "character-counter": { title: "Character counter", description: "A limit ring whose spring velocity grows as you near the end.", category: "inputs" },
  "gooey-search": { title: "Gooey search", description: "A search button that stretches into an input.", category: "inputs" },

  "dock": { title: "Magnifying dock", description: "Icons swell under the pointer with a smooth falloff to their neighbours.", category: "navigation", isNew: true },
  "morph-menu": { title: "Morph menu", description: "A button that becomes its own menu, with full keyboard support.", category: "navigation", isNew: true },
  "tooltip-group": { title: "Travelling tooltip", description: "One tooltip that glides between buttons and resizes to fit each label.", category: "navigation", isNew: true },
  "gooey-dropdown": { title: "Gooey dropdown", description: "A menu that melts out of its trigger with an SVG goo filter.", category: "navigation" },

  "rolling-price": { title: "Rolling price", description: "Each digit rolls on its own drum when the billing period changes.", category: "text", isNew: true },
  "thinking-text": { title: "Thinking text", description: "A shimmering status line for AI and other slow work, one step at a time.", category: "text", isNew: true },
  "animated-counter": { title: "Animated counter", description: "Digits roll into place with blur and stagger.", category: "text" },
  "letter-swap": { title: "Letter swap", description: "Shared letters glide between words.", category: "text" },
  "text-scramble": { title: "Text scramble", description: "Characters resolve out of noise with a soft blur.", category: "text" },
  "typewriter": { title: "Typewriter", description: "Multi-phrase typing with a blinking caret.", category: "text" },
  "squiggly-text": { title: "Squiggly text", description: "A hand-drawn wobble from an SVG turbulence filter.", category: "text" },

  "dynamic-island": { title: "Dynamic island", description: "One pill that springs between calls, music, timers and recordings.", category: "display", isNew: true },
  "toast-stack": { title: "Toast stack", description: "Toasts pile up, fan out on hover and swipe away. Call toast() from anywhere.", category: "display", isNew: true },
  "avatar-group": { title: "Avatar group", description: "Faces rise in a wave under the pointer, with names above.", category: "display", isNew: true },
  "stacked-cards": { title: "Stacked cards", description: "A draggable deck of 3D cards you can flick away.", category: "display" },
  "staggered-list": { title: "Staggered list", description: "Rows cascade in one after another.", category: "display" },
  "animate-presence-modes": { title: "Presence modes", description: "sync, wait and popLayout exits, side by side.", category: "display" },
  "scroll-reveal": { title: "Scroll reveal", description: "Fade and rise as content enters the viewport.", category: "display" },
  "svg-gradient-trace": { title: "SVG gradient trace", description: "A radial gradient stroke that follows the cursor across SVG paths.", category: "display" },
  "bunny-mascot": { title: "Bunny mascot", description: "An SVG character whose eyes follow you around.", category: "display" },
};

export const componentSlugs = Object.keys(componentMeta);
export const componentHref = (slug: string) => `/components/${slug}`;
