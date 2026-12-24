"use client";

import React from "react";
import type { DialConfig } from "dialkit";
import dynamic from "next/dynamic";
import { componentMeta, componentSlugs, type CategoryId } from "../site";

/* Each demo is its own chunk, loaded when its card is about to be seen. */
const Gooey = dynamic(() => import("../Gooey"));
const TextScramble = dynamic(() => import("../TextScramble"));
const BunnyIcon = dynamic(() => import("../BunnyIcon"));
const SmoothButton = dynamic(() => import("../button"));
const StaggeredList = dynamic(() => import("../StaggeredList"));
const MagneticButton = dynamic(() => import("../MagneticButton"));
const AnimatedCounter = dynamic(() => import("../AnimatedCounter"));
const ParallaxTiltCard = dynamic(() => import("../ParallaxTiltCard"));
const ScrollReveal = dynamic(() => import("../ScrollReveal"));
const Typewriter = dynamic(() => import("../Typewriter"));
const LetterSwap = dynamic(() => import("../LetterSwap"));
const SquigglyText = dynamic(() => import("../SquigglyText"));
const CharacterCounter = dynamic(() => import("../CharacterCounter"));
const AnimatePresenceModes = dynamic(() => import("../AnimatePresenceModes"));
const StackedCards = dynamic(() => import("../StackedCards"));
const PlayPauseMorph = dynamic(() => import("../PlayPauseMorph"));
const GooeyDropdown = dynamic(() => import("../GooeyDropdown"));
const Name = dynamic(() => import("../Name"));
const ChromeBlob = dynamic(() => import("../kit/ChromeBlob"));
const DotGlobe = dynamic(() => import("../kit/DotGlobe"));
const RingGallery = dynamic(() => import("../kit/RingGallery"));
const CoinFlip = dynamic(() => import("../kit/CoinFlip"));
const Keycaps = dynamic(() => import("../kit/Keycaps"));
const CreditCard3D = dynamic(() => import("../kit/CreditCard3D"));
const DiceRoll = dynamic(() => import("../kit/DiceRoll"));
const SplitFlap = dynamic(() => import("../kit/SplitFlap"));
const CoverFlow = dynamic(() => import("../kit/CoverFlow"));
const WheelPicker = dynamic(() => import("../kit/WheelPicker"));
const LayerStack = dynamic(() => import("../kit/LayerStack"));
const HoldButton = dynamic(() => import("../kit/HoldButton"));
const SlideToConfirm = dynamic(() => import("../kit/SlideToConfirm"));
const LikeButton = dynamic(() => import("../kit/LikeButton"));
const OtpInput = dynamic(() => import("../kit/OtpInput"));
const ElasticSlider = dynamic(() => import("../kit/ElasticSlider"));
const ReorderList = dynamic(() => import("../kit/ReorderList"));
const Dock = dynamic(() => import("../kit/Dock"));
const MorphMenu = dynamic(() => import("../kit/MorphMenu"));
const TooltipGroup = dynamic(() => import("../kit/TooltipGroup"));
const RollingPrice = dynamic(() => import("../kit/RollingPrice"));
const ThinkingText = dynamic(() => import("../kit/ThinkingText"));
const DynamicIsland = dynamic(() => import("../kit/DynamicIsland"));
const ToastStack = dynamic(() => import("../kit/ToastStack"));
const AvatarGroup = dynamic(() => import("../kit/AvatarGroup"));

export type Props = Record<string, unknown>;
type Values = Record<string, unknown>;

export type Tweak = {
  /** DialKit controls; defaults match the item's base props. */
  config: DialConfig;
  /** Turns panel values into component props. */
  toProps: (v: Values) => Props;
};

export type CatalogItem = {
  slug: string;
  title: string;
  description: string;
  category: CategoryId;
  isNew?: boolean;
  /** Component name as exported from its file, used in usage snippets. */
  component: string;
  /** Suggested file name when pasting into a project. */
  file: string;
  /** Shows a "Replay" control; replay remounts the preview. */
  replay?: boolean;
  /** Scale applied to the live preview so large demos fit the card. */
  scale?: number;
  /** Scale on the component's own page, where there is more room. */
  stageScale?: number;
  /** Props the demo renders with. */
  props: Props;
  tweak?: Tweak;
  render: (props: Props) => React.ReactNode;
};

/* ─── helpers for mapping DialKit values to props ─── */

type DialSpring = { type?: string; [k: string]: unknown };

/** DialKit transitions carry a `type`; component spring props don't. */
const spring = (v: unknown): Props => {
  const { type: _type, ...rest } = (v ?? {}) as DialSpring;
  void _type;
  return rest;
};

const list = (v: unknown) =>
  String(v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const replayAction = { replay: { type: "action" as const, label: "Replay" } };

const meta = (slug: string, component: string) => ({
  slug,
  component,
  file: `${slug}.tsx`,
  ...componentMeta[slug],
});

// The component prop types are precise; the catalog passes loosely typed
// props from the tweak panel, so each render goes through this cast.
const as = <P,>(p: Props) => p as unknown as P;

const KATAKANA = "アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュル";

/** Shorthand for a time-based spring in a tweak panel. */
const timed = (visualDuration: number, bounce: number) => ({
  type: "spring" as const,
  visualDuration,
  bounce,
});
/* Most new components take the two spring values as separate props. */
const springProps = (v: unknown, base: { visualDuration: number; bounce: number }) => {
  const s = spring(v);
  return { visualDuration: s.visualDuration ?? base.visualDuration, bounce: s.bounce ?? base.bounce };
};
/* Panels whose controls match the props one to one. */
const same = (v: Values) => {
  const { replay: _replay, ...rest } = v;
  void _replay;
  return rest;
};

const items: CatalogItem[] = [
  {
    ...meta("svg-gradient-trace", "Name"),
    scale: 0.8,
    props: {},
    tweak: {
      config: { radius: [200, 60, 420, 10], strokeWidth: [3, 0.5, 8, 0.5], ghostOpacity: [0.08, 0, 0.4, 0.01] },
      toProps: (v) => ({ radius: v.radius, strokeWidth: v.strokeWidth, ghostOpacity: v.ghostOpacity }),
    },
    render: (p) => <Name {...as<React.ComponentProps<typeof Name>>(p)} />,
  },
  {
    ...meta("play-pause-morph", "PlayPauseMorph"),
    props: {},
    tweak: {
      config: { spring: { type: "spring", stiffness: 300, damping: 22, mass: 0.8 }, showLabel: true },
      toProps: (v) => ({ spring: spring(v.spring), showLabel: v.showLabel }),
    },
    render: (p) => <PlayPauseMorph {...as<React.ComponentProps<typeof PlayPauseMorph>>(p)} />,
  },
  {
    ...meta("gooey-dropdown", "GooeyDropdown"),
    props: {},
    tweak: {
      config: {
        trigger: "Share",
        width: [220, 160, 300, 2],
        itemHeight: [42, 32, 56, 1],
        gap: [14, 4, 32, 1],
        gooStrength: [8, 0, 16, 0.5],
        spring: { type: "spring", visualDuration: 0.3, bounce: 0.3 },
      },
      toProps: (v) => ({
        trigger: v.trigger,
        width: v.width,
        itemHeight: v.itemHeight,
        gap: v.gap,
        gooStrength: v.gooStrength,
        spring: v.spring,
      }),
    },
    render: (p) => <GooeyDropdown {...as<React.ComponentProps<typeof GooeyDropdown>>(p)} />,
  },
  {
    ...meta("animated-counter", "AnimatedCounter"),
    replay: true,
    scale: 0.8,
    props: { duration: 2, target: 18, label: "Components", suffix: "" },
    tweak: {
      config: {
        target: [18, 1, 10000, 1],
        timing: { type: "easing", duration: 2, ease: [0.22, 1, 0.36, 1] },
        label: "Components",
        suffix: "",
        ...replayAction,
      },
      toProps: (v) => {
        const t = v.timing as { type?: string; duration?: number; ease?: number[] };
        return {
          target: v.target,
          // The easing editor can switch to a spring; only an easing maps onto this API.
          ...(t?.type === "easing" ? { duration: t.duration, ease: t.ease } : {}),
          label: v.label,
          suffix: v.suffix,
        };
      },
    },
    render: (p) => <AnimatedCounter {...as<React.ComponentProps<typeof AnimatedCounter>>(p)} />,
  },
  {
    ...meta("character-counter", "CharacterCounter"),
    scale: 0.7,
    props: {},
    tweak: {
      config: {
        maxLength: [12, 4, 40, 1],
        placeholder: "Type here…",
        warningColor: "#e5484d",
        spring: { type: "spring", stiffness: 700, damping: 80 },
      },
      toProps: (v) => {
        const s = spring(v.spring);
        return {
          maxLength: v.maxLength,
          placeholder: v.placeholder,
          warningColor: v.warningColor,
          stiffness: s.stiffness,
          damping: s.damping,
        };
      },
    },
    render: (p) => <CharacterCounter {...as<React.ComponentProps<typeof CharacterCounter>>(p)} />,
  },
  {
    ...meta("animate-presence-modes", "AnimatePresenceModes"),
    scale: 0.7,
    props: {},
    tweak: {
      config: { duration: [0.3, 0.05, 1.5, 0.05], enterScale: [0.6, 0.5, 1, 0.05], exitScale: [0.8, 0.5, 1, 0.05] },
      toProps: (v) => ({ duration: v.duration, enterScale: v.enterScale, exitScale: v.exitScale }),
    },
    render: (p) => <AnimatePresenceModes {...as<React.ComponentProps<typeof AnimatePresenceModes>>(p)} />,
  },
  {
    ...meta("stacked-cards", "StackedCards"),
    scale: 0.55,
    props: {},
    tweak: {
      config: {
        spring: { type: "spring", stiffness: 380, damping: 32 },
        swipeThreshold: [100, 30, 200, 5],
        offset: [5, 0, 12, 0.5],
        scaleStep: [0.05, 0, 0.15, 0.01],
        maxRotate: [15, 0, 45, 1],
      },
      toProps: (v) => ({
        spring: spring(v.spring),
        swipeThreshold: v.swipeThreshold,
        offset: v.offset,
        scaleStep: v.scaleStep,
        maxRotate: v.maxRotate,
      }),
    },
    render: (p) => <StackedCards {...as<React.ComponentProps<typeof StackedCards>>(p)} />,
  },
  {
    ...meta("gooey-search", "Gooey"),
    scale: 0.85,
    props: {},
    tweak: {
      config: {
        placeholder: "Search",
        expandedWidth: [200, 140, 320, 5],
        gooBlur: [5, 0, 12, 0.5],
        spring: { type: "spring", visualDuration: 0.4, bounce: 0.25 },
      },
      toProps: (v) => ({
        placeholder: v.placeholder,
        expandedWidth: v.expandedWidth,
        gooBlur: v.gooBlur,
        spring: spring(v.spring),
      }),
    },
    render: (p) => <Gooey {...as<React.ComponentProps<typeof Gooey>>(p)} />,
  },
  {
    ...meta("text-scramble", "TextScramble"),
    replay: true,
    props: { text: "MotionKit", delay: 50 },
    tweak: {
      config: {
        text: "MotionKit",
        delay: [50, 0, 1000, 10],
        speed: [30, 10, 150, 5],
        characters: {
          type: "select",
          options: [
            { value: KATAKANA, label: "Katakana" },
            { value: "01", label: "Binary" },
            { value: "!<>-_\\/[]{}=+*^?#", label: "Symbols" },
            { value: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", label: "Letters" },
          ],
        },
        loop: false,
        ...replayAction,
      },
      toProps: (v) => ({ text: v.text, delay: v.delay, speed: v.speed, characters: v.characters, loop: v.loop }),
    },
    render: (p) => (
      <div className="mk-scramble">
        <TextScramble {...as<React.ComponentProps<typeof TextScramble>>(p)} />
      </div>
    ),
  },
  {
    ...meta("staggered-list", "StaggeredList"),
    replay: true,
    scale: 0.85,
    props: { staggerDelay: 0.08, direction: "up" },
    tweak: {
      config: {
        staggerDelay: [0.08, 0, 0.4, 0.01],
        direction: { type: "select", options: ["up", "down"] },
        distance: [16, 0, 60, 1],
        blur: [6, 0, 20, 1],
        spring: { type: "spring", stiffness: 300, damping: 24 },
        titles: "Component Library, Animation Guide, Design System, Motion Kit",
        ...replayAction,
      },
      toProps: (v) => ({
        staggerDelay: v.staggerDelay,
        direction: v.direction,
        distance: v.distance,
        blur: v.blur,
        spring: spring(v.spring),
        titles: list(v.titles),
      }),
    },
    render: (p) => <StaggeredList {...as<React.ComponentProps<typeof StaggeredList>>(p)} />,
  },
  {
    ...meta("smooth-button", "SmoothButton"),
    props: {},
    tweak: {
      config: {
        idleText: "Send me a login link",
        successText: "Login link sent!",
        loadingTime: [1750, 300, 5000, 50],
        successTime: [1750, 300, 5000, 50],
        spring: { type: "spring", visualDuration: 0.3, bounce: 0 },
      },
      toProps: (v) => ({
        idleText: v.idleText,
        successText: v.successText,
        loadingTime: v.loadingTime,
        successTime: v.successTime,
        spring: spring(v.spring),
      }),
    },
    render: (p) => <SmoothButton {...as<React.ComponentProps<typeof SmoothButton>>(p)} />,
  },
  {
    ...meta("typewriter", "Typewriter"),
    replay: true,
    scale: 0.8,
    props: { typeSpeed: 80, pauseDuration: 1500 },
    tweak: {
      config: {
        words: "Premium Animations, Liquid Transitions, Interactive UI, Modern Design",
        typeSpeed: [80, 20, 300, 5],
        deleteSpeed: [40, 10, 200, 5],
        pauseDuration: [1500, 200, 5000, 100],
        ...replayAction,
      },
      toProps: (v) => ({
        words: list(v.words),
        typeSpeed: v.typeSpeed,
        deleteSpeed: v.deleteSpeed,
        pauseDuration: v.pauseDuration,
      }),
    },
    render: (p) => <Typewriter {...as<React.ComponentProps<typeof Typewriter>>(p)} />,
  },
  {
    ...meta("magnetic-button", "MagneticButton"),
    scale: 0.8,
    props: { strength: 0.4 },
    tweak: {
      config: {
        strength: [0.4, 0, 1, 0.05],
        label: "Magnetic",
        spring: { type: "spring", stiffness: 150, damping: 15, mass: 0.1 },
      },
      toProps: (v) => ({ strength: v.strength, label: v.label, spring: spring(v.spring) }),
    },
    render: (p) => <MagneticButton {...as<React.ComponentProps<typeof MagneticButton>>(p)} />,
  },
  {
    ...meta("letter-swap", "LetterSwap"),
    props: { words: ["Motion", "Design", "Create", "Morph!"], interval: 2500, stiffness: 120, damping: 18 },
    tweak: {
      config: {
        words: "Motion, Design, Create, Morph!",
        interval: [2500, 600, 6000, 100],
        spring: { type: "spring", stiffness: 120, damping: 18 },
      },
      toProps: (v) => {
        const s = spring(v.spring);
        // Physics springs map onto the stiffness/damping props; time-based
        // springs use the full `spring` override.
        const timed = "visualDuration" in s || "bounce" in s;
        return {
          words: list(v.words),
          interval: v.interval,
          ...(timed ? { spring: s } : { stiffness: s.stiffness, damping: s.damping }),
        };
      },
    },
    render: (p) => (
      <div className="mk-letter-swap">
        <LetterSwap {...as<React.ComponentProps<typeof LetterSwap>>(p)} />
      </div>
    ),
  },
  {
    ...meta("parallax-tilt-card", "ParallaxTiltCard"),
    scale: 0.55,
    props: { maxTilt: 20, glare: true },
    tweak: {
      config: {
        maxTilt: [20, 0, 45, 0.5],
        glare: true,
        title: "3D parallax",
        description: "Tilt your device or move your mouse to explore the depth.",
        spring: { type: "spring", stiffness: 100, damping: 10, mass: 1 },
      },
      toProps: (v) => ({
        maxTilt: v.maxTilt,
        glare: v.glare,
        title: v.title,
        description: v.description,
        spring: spring(v.spring),
      }),
    },
    render: (p) => <ParallaxTiltCard {...as<React.ComponentProps<typeof ParallaxTiltCard>>(p)} />,
  },
  {
    ...meta("scroll-reveal", "ScrollReveal"),
    replay: true,
    props: { direction: "up", delay: 0.1 },
    tweak: {
      config: {
        direction: { type: "select", options: ["up", "down", "left", "right"] },
        delay: [0.1, 0, 1, 0.05],
        duration: [0.8, 0.1, 2, 0.05],
        distance: [50, 0, 150, 1],
        blur: [10, 0, 30, 1],
        ...replayAction,
      },
      toProps: (v) => ({
        direction: v.direction,
        delay: v.delay,
        duration: v.duration,
        distance: v.distance,
        blur: v.blur,
      }),
    },
    render: (p) => (
      <ScrollReveal {...as<Omit<React.ComponentProps<typeof ScrollReveal>, "children">>(p)}>
        <div className="mk-reveal-chip">Scroll me</div>
      </ScrollReveal>
    ),
  },
  {
    ...meta("squiggly-text", "SquigglyText"),
    props: { text: "Wiggly!", speed: 0.4, scale: 6, baseFrequency: 0.02 },
    tweak: {
      config: {
        text: "Wiggly!",
        speed: [0.4, 0.1, 2, 0.05],
        scale: [6, 0, 20, 0.5],
        baseFrequency: [0.02, 0.005, 0.1, 0.005],
      },
      toProps: (v) => ({ text: v.text, speed: v.speed, scale: v.scale, baseFrequency: v.baseFrequency }),
    },
    render: (p) => (
      <div className="mk-squiggly">
        <SquigglyText {...as<React.ComponentProps<typeof SquigglyText>>(p)} />
      </div>
    ),
  },
  {
    ...meta("bunny-mascot", "BunnyIcon"),
    props: { size: 140 },
    tweak: {
      config: {
        size: [140, 60, 220, 2],
        mood: { type: "select", options: ["auto", "awake", "sleeping", "surprised"] },
      },
      toProps: (v) => ({ size: v.size, forceEmotion: v.mood === "auto" ? undefined : v.mood }),
    },
    render: (p) => <BunnyIcon {...as<React.ComponentProps<typeof BunnyIcon>>(p)} />,
  },
  {
    ...meta("chrome-blob", "ChromeBlob"),
    stageScale: 1.35,
    props: {},
    tweak: {
      config: { tint: "#3b6dff", speed: [1, 0, 3, 0.1], goo: [0.55, 0.1, 1, 0.05], size: [260, 160, 320, 10] },
      toProps: same,
    },
    render: (p) => <ChromeBlob {...as<React.ComponentProps<typeof ChromeBlob>>(p)} />,
  },
  {
    ...meta("dot-globe", "DotGlobe"),
    scale: 0.95,
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { accent: "#2f7bff", size: [300, 200, 320, 10], dots: [3600, 1500, 9000, 100], speed: [12, 0, 60, 1], tilt: [18, -45, 45, 1] },
      toProps: same,
    },
    render: (p) => <DotGlobe {...as<React.ComponentProps<typeof DotGlobe>>(p)} />,
  },
  {
    ...meta("ring-gallery", "RingGallery"),
    scale: 0.72,
    stageScale: 1.2,
    props: {},
    tweak: {
      config: { cardWidth: [120, 80, 160, 2], cardHeight: [160, 100, 220, 2], gap: [16, 0, 60, 1], speed: [10, 0, 60, 1], tilt: [-8, -30, 30, 1] },
      toProps: same,
    },
    render: (p) => <RingGallery {...as<React.ComponentProps<typeof RingGallery>>(p)} />,
  },
  {
    ...meta("coin-flip", "CoinFlip"),
    scale: 0.85,
    stageScale: 1.2,
    props: {},
    tweak: {
      config: { size: [132, 80, 160, 2], thickness: [12, 4, 28, 1], height: [120, 40, 180, 5], spins: [4, 1, 10, 1], duration: [1.1, 0.4, 2.5, 0.05], heads: "1", tails: "★" },
      toProps: same,
    },
    render: (p) => <CoinFlip {...as<React.ComponentProps<typeof CoinFlip>>(p)} />,
  },
  {
    ...meta("keycaps", "Keycaps"),
    scale: 0.86,
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { size: [72, 48, 96, 2], depth: [26, 10, 48, 1], travel: [14, 2, 30, 1], tilt: [52, 0, 70, 1], turn: [-24, -60, 60, 1] },
      toProps: same,
    },
    render: (p) => <Keycaps {...as<React.ComponentProps<typeof Keycaps>>(p)} />,
  },
  {
    ...meta("credit-card-3d", "CreditCard3D"),
    scale: 0.8,
    stageScale: 1.25,
    props: {},
    tweak: {
      config: { name: "Ana Ruiz", last4: "4242", brand: "Northbank", tilt: [14, 0, 30, 1] },
      toProps: same,
    },
    render: (p) => <CreditCard3D {...as<React.ComponentProps<typeof CreditCard3D>>(p)} />,
  },
  {
    ...meta("dice-roll", "DiceRoll"),
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { color: "#ef4444", count: [2, 1, 3, 1], size: [64, 40, 80, 2], turns: [2, 1, 5, 1], spring: timed(0.9, 0.22) },
      toProps: (v) => {
        const { spring: s, ...rest } = v;
        return { ...rest, ...springProps(s, { visualDuration: 0.9, bounce: 0.22 }) };
      },
    },
    render: (p) => <DiceRoll {...as<React.ComponentProps<typeof DiceRoll>>(p)} />,
  },
  {
    ...meta("split-flap", "SplitFlap"),
    scale: 0.62,
    stageScale: 1.15,
    props: {},
    tweak: {
      config: { messages: "LISBON  09:40, KYOTO   11:15, OSLO    12:05, BOARDING NOW!", interval: [3600, 1500, 8000, 100], flipTime: [0.11, 0.04, 0.3, 0.01], stagger: [0.045, 0, 0.15, 0.005] },
      toProps: (v) => ({ ...v, messages: list(v.messages) }),
    },
    render: (p) => <SplitFlap {...as<React.ComponentProps<typeof SplitFlap>>(p)} />,
  },
  {
    ...meta("cover-flow", "CoverFlow"),
    scale: 0.66,
    stageScale: 1.1,
    props: {},
    tweak: {
      config: { size: [168, 100, 200, 4], angle: [58, 0, 80, 1], spacing: [46, 20, 90, 1], spring: timed(0.45, 0.12) },
      toProps: (v) => {
        const { spring: s, ...rest } = v;
        return { ...rest, ...springProps(s, { visualDuration: 0.45, bounce: 0.12 }) };
      },
    },
    render: (p) => <CoverFlow {...as<React.ComponentProps<typeof CoverFlow>>(p)} />,
  },
  {
    ...meta("wheel-picker", "WheelPicker"),
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { itemHeight: [38, 28, 48, 1], visible: [5, 3, 7, 2] },
      toProps: same,
    },
    render: (p) => <WheelPicker {...as<React.ComponentProps<typeof WheelPicker>>(p)} />,
  },
  {
    ...meta("layer-stack", "LayerStack"),
    scale: 0.86,
    stageScale: 1.35,
    props: {},
    tweak: {
      config: { size: [168, 120, 200, 4], gap: [58, 20, 90, 1], rest: [14, 0, 40, 1] },
      toProps: same,
    },
    render: (p) => <LayerStack {...as<React.ComponentProps<typeof LayerStack>>(p)} />,
  },
  {
    ...meta("hold-button", "HoldButton"),
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { label: "Hold to delete", doneLabel: "Deleted", holdTime: [1.2, 0.3, 3, 0.1], resetAfter: [1600, 500, 5000, 100] },
      toProps: same,
    },
    render: (p) => <HoldButton {...as<React.ComponentProps<typeof HoldButton>>(p)} />,
  },
  {
    ...meta("slide-to-confirm", "SlideToConfirm"),
    scale: 0.9,
    stageScale: 1.3,
    props: {},
    tweak: {
      config: { label: "Slide to pay", doneLabel: "Payment sent", width: [280, 220, 340, 5], threshold: [0.85, 0.4, 1, 0.05], resetAfter: [2000, 500, 5000, 100] },
      toProps: same,
    },
    render: (p) => <SlideToConfirm {...as<React.ComponentProps<typeof SlideToConfirm>>(p)} />,
  },
  {
    ...meta("like-button", "LikeButton"),
    scale: 1.1,
    stageScale: 1.6,
    props: {},
    tweak: {
      config: { count: [128, 0, 9999, 1], particles: [12, 4, 24, 1], spread: [34, 16, 70, 1] },
      toProps: same,
    },
    render: (p) => <LikeButton {...as<React.ComponentProps<typeof LikeButton>>(p)} />,
  },
  {
    ...meta("otp-input", "OtpInput"),
    scale: 0.85,
    stageScale: 1.3,
    props: {},
    tweak: {
      config: { length: [6, 4, 7, 1] },
      toProps: same,
    },
    render: (p) => <OtpInput {...as<React.ComponentProps<typeof OtpInput>>(p)} />,
  },
  {
    ...meta("elastic-slider", "ElasticSlider"),
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { label: "Volume", stretch: [28, 0, 60, 1], step: [1, 1, 25, 1] },
      toProps: same,
    },
    render: (p) => <ElasticSlider {...as<React.ComponentProps<typeof ElasticSlider>>(p)} />,
  },
  {
    ...meta("reorder-list", "ReorderList"),
    scale: 0.9,
    stageScale: 1.2,
    props: {},
    render: (p) => <ReorderList {...as<React.ComponentProps<typeof ReorderList>>(p)} />,
  },
  {
    ...meta("dock", "Dock"),
    scale: 0.9,
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { size: [44, 32, 60, 1], magnify: [1.6, 1, 2.2, 0.05], reach: [120, 40, 240, 5] },
      toProps: same,
    },
    render: (p) => <Dock {...as<React.ComponentProps<typeof Dock>>(p)} />,
  },
  {
    ...meta("morph-menu", "MorphMenu"),
    stageScale: 1.25,
    props: {},
    tweak: {
      config: { label: "Create", width: [224, 180, 300, 2], spring: timed(0.35, 0.18) },
      toProps: (v) => {
        const { spring: s, ...rest } = v;
        return { ...rest, ...springProps(s, { visualDuration: 0.35, bounce: 0.18 }) };
      },
    },
    render: (p) => <div style={{ height: 176 }}><MorphMenu {...as<React.ComponentProps<typeof MorphMenu>>(p)} /></div>,
  },
  {
    ...meta("tooltip-group", "TooltipGroup"),
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { delay: [250, 0, 1000, 25] },
      toProps: same,
    },
    render: (p) => <TooltipGroup {...as<React.ComponentProps<typeof TooltipGroup>>(p)} />,
  },
  {
    ...meta("rolling-price", "RollingPrice"),
    stageScale: 1.35,
    props: {},
    tweak: {
      config: { plan: "Pro", monthly: [24, 1, 200, 1], yearly: [190, 10, 2000, 5], currency: { type: "select", options: ["USD", "EUR", "INR", "JPY"] } },
      toProps: same,
    },
    render: (p) => <RollingPrice {...as<React.ComponentProps<typeof RollingPrice>>(p)} />,
  },
  {
    ...meta("thinking-text", "ThinkingText"),
    stageScale: 1.5,
    props: {},
    tweak: {
      config: { steps: "Reading your files, Comparing options, Writing the answer, Checking the details", interval: [2600, 800, 6000, 100], shimmer: [1.8, 0.5, 5, 0.1], done: false, doneLabel: "Done" },
      toProps: (v) => ({ ...v, steps: list(v.steps) }),
    },
    render: (p) => <ThinkingText {...as<React.ComponentProps<typeof ThinkingText>>(p)} />,
  },
  {
    ...meta("dynamic-island", "DynamicIsland"),
    scale: 0.86,
    stageScale: 1.3,
    props: {},
    tweak: {
      config: { spring: timed(0.45, 0.28) },
      toProps: (v) => {
        const { spring: s, ...rest } = v;
        return { ...rest, ...springProps(s, { visualDuration: 0.45, bounce: 0.28 }) };
      },
    },
    render: (p) => <DynamicIsland {...as<React.ComponentProps<typeof DynamicIsland>>(p)} />,
  },
  {
    ...meta("toast-stack", "ToastStack"),
    scale: 0.86,
    stageScale: 1.15,
    props: {},
    tweak: {
      config: { buttonLabel: "Show toast", duration: [4500, 1500, 10000, 100], visible: [3, 1, 4, 1] },
      toProps: same,
    },
    render: (p) => <ToastStack {...as<React.ComponentProps<typeof ToastStack>>(p)} />,
  },
  {
    ...meta("avatar-group", "AvatarGroup"),
    stageScale: 1.4,
    props: {},
    tweak: {
      config: { max: [5, 2, 7, 1], size: [48, 32, 64, 1], lift: [12, 0, 30, 1] },
      toProps: same,
    },
    render: (p) => <AvatarGroup {...as<React.ComponentProps<typeof AvatarGroup>>(p)} />,
  },
];

export const catalogBySlug = Object.fromEntries(items.map((c) => [c.slug, c])) as Record<
  string,
  CatalogItem
>;

/* Same items, in the order set by `componentMeta`. */
export const catalog: CatalogItem[] = componentSlugs.map((slug) => catalogBySlug[slug]).filter(Boolean);
