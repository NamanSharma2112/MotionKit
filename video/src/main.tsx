import { memo, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import Keycaps from "../../app/compoents/kit/Keycaps";
import AvatarGroup from "../../app/compoents/kit/AvatarGroup";
import ChromeBlob from "../../app/compoents/kit/ChromeBlob";
import CoinFlip from "../../app/compoents/kit/CoinFlip";
import CoverFlow from "../../app/compoents/kit/CoverFlow";
import CreditCard3D from "../../app/compoents/kit/CreditCard3D";
import DiceRoll from "../../app/compoents/kit/DiceRoll";
import Dock from "../../app/compoents/kit/Dock";
import DotGlobe from "../../app/compoents/kit/DotGlobe";
import DynamicIsland from "../../app/compoents/kit/DynamicIsland";
import ElasticSlider from "../../app/compoents/kit/ElasticSlider";
import HoldButton from "../../app/compoents/kit/HoldButton";
import LayerStack from "../../app/compoents/kit/LayerStack";
import LikeButton from "../../app/compoents/kit/LikeButton";
import OtpInput from "../../app/compoents/kit/OtpInput";
import ReorderList from "../../app/compoents/kit/ReorderList";
import RingGallery from "../../app/compoents/kit/RingGallery";
import RollingPrice from "../../app/compoents/kit/RollingPrice";
import SlideToConfirm from "../../app/compoents/kit/SlideToConfirm";
import SplitFlap from "../../app/compoents/kit/SplitFlap";
import TooltipGroup from "../../app/compoents/kit/TooltipGroup";
import WheelPicker from "../../app/compoents/kit/WheelPicker";
import { arc, back, clamp, fast, inOut, lerp, seg, track } from "./ease";
import { layouts, type Layout } from "./layouts";

/* One timeline for every format. Times are seconds; layouts only move anchors. */
const TOUR = 2.75, STEP = 1;
export const T = {
  meta: 0.66, shift: 0.82, k: 1.0, release: 1.3, wall: 1.06,
  tour: TOUR, focus: TOUR + 8 * STEP,
  click: 11.85, seat: 12.4, again: 12.7, leave: 13.05, land: 13.9, mark: 14.02, word: 14.15,
};

/* The camera walks once around the keycaps. `act` is what each component does
   when it has the frame, in seconds after the camera sets off. */
const tour: { card: number; name: string[]; note: string; act: [number, () => void][] }[] = [
  { card: 8, name: ["Chrome", "blob."], note: "Liquid metal in one shader.", act: [] },
  { card: 7, name: ["Coin", "flip."], note: "A real edge, a real toss.", act: [[0.16, click(".demo-7 button")]] },
  { card: 6, name: ["Dot", "globe."], note: "Live arcs. No three.js.", act: [] },
  { card: 11, name: ["Ring", "gallery."], note: "Drag it, throw it.", act: [] },
  { card: 16, name: ["Credit", "card."], note: "Tilts, shines, flips.", act: [[0.24, click(".demo-16 button")]] },
  { card: 17, name: ["Dynamic", "island."], note: "One shape, every state.", act: [[0.2, click(".demo-17 button")], [0.58, click(".demo-17 button")]] },
  { card: 18, name: ["Layer", "stack."], note: "Hover to explode.", act: [[0.26, hover(".demo-18 button")]] },
  { card: 13, name: ["Dice", "roll."], note: "Six faces, true 3D.", act: [[0.12, click(".demo-13 button")]] },
];
const at = (i: number) => T.tour + i * STEP;

const L: Layout = layouts[new URLSearchParams(location.search).get("layout") ?? "wide"];
const KEY = 72;
const ORANGE = "#ff5a36";

function click(sel: string) {
  return () => document.querySelector<HTMLElement>(sel)?.click();
}
function hover(sel: string) {
  return () => {
    document.querySelector(sel)?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  };
}

/* ── The wall: 24 real components around the keycaps ── */

const wall: ([ReactNode, scale: number, zoom?: number] | null)[] = [
  [<HoldButton key="a" />, 1.1], [<CoverFlow key="b" />, 0.6], [<LikeButton key="c" />, 1.5], [<WheelPicker key="d" />, 0.8], [<AvatarGroup key="e" />, 1.2],
  [<SlideToConfirm key="f" />, 0.95], [<DotGlobe key="g" size={560} speed={12} />, 0.47], [<CoinFlip key="h" size={104} height={66} thickness={11} duration={0.62} spins={3} />, 1, 3], [<ChromeBlob key="i" size={560} speed={1.8} />, 0.5], [<RollingPrice key="j" />, 0.95],
  [<OtpInput key="k" />, 0.85], [<RingGallery key="l" cardWidth={92} cardHeight={128} speed={46} />, 1, 3], null, [<DiceRoll key="m" size={68} visualDuration={0.68} />, 0.98, 3], [<Dock key="r" size={42} />, 0.95],
  [<ElasticSlider key="o" />, 1], [<CreditCard3D key="n" />, 0.88, 3], [<DynamicIsland key="s" />, 0.9, 3], [<LayerStack key="p" size={128} gap={48} />, 0.94, 3], [<SplitFlap key="q" size={26} interval={1500} />, 0.8],
  [<TooltipGroup key="t" />, 1.1], [<ReorderList key="u" />, 0.8], [<CoinFlip key="v" size={90} />, 1], [<DiceRoll key="w" count={1} color="#2563eb" />, 1], [<LikeButton key="x" />, 1.4],
];
const PITCH = [372, 292];

const Demo = memo(function Demo({ i }: { i: number }) {
  const [node, scale, zoom = 1] = wall[i]!;
  return (
    <div className={`demo-${i} relative h-full w-full overflow-hidden rounded-[26px]`}>
      <div className="absolute top-1/2 left-1/2 w-max" style={{ transform: `translate(-50%,-50%) scale(${scale / zoom})` }}>
        <div style={{ zoom }}>{node}</div>
      </div>
    </div>
  );
});

function WallCard({ i, t }: { i: number; t: number }) {
  const c = (i % 5) - 2, r = Math.floor(i / 5) - 2;
  const dist = Math.hypot(c, r * 0.9);
  const start = T.wall + dist * 0.09;
  const p = seg(t, start, start + 0.62, fast);
  const q = seg(t, T.focus + (3 - dist) * 0.03, T.focus + 0.5, (u) => u * u);
  // The card with the frame is lit; the rest step back.
  const near = seg(t, T.tour, T.tour + 0.4);
  const lit = tour.findIndex((x) => x.card === i);
  const mine = lit < 0 ? 0 : seg(t, at(lit), at(lit) + 0.3) * (1 - seg(t, at(lit + 1), at(lit + 1) + 0.3));
  const spread = lerp(0.55, 1, p) + q * 0.9;
  return (
    <div
      className="abs"
      style={{
        width: 348, height: 268, marginLeft: -174, marginTop: -134,
        opacity: clamp(p * 1.6) * (1 - q) * lerp(1, 0.4, near * (1 - mine)),
        transform: `translate3d(${c * PITCH[0] * spread}px,${r * PITCH[1] * spread}px,${lerp(-700, 0, p) + q * 260}px)`,
      }}
    >
      <div className="absolute inset-0 rounded-[26px] bg-white" style={{ boxShadow: "0 0 0 1px rgba(0,0,0,.06), 0 24px 48px -28px rgba(0,0,0,.28)" }} />
      <div className="absolute inset-0"><Demo i={i} /></div>
    </div>
  );
}

/* ── Where the K sits, seen from the middle of the Keycaps component ── */

function kOffset(tilt: number, turn: number, depth: number) {
  const a = (turn * Math.PI) / 180, b = (tilt * Math.PI) / 180;
  const d = KEY * 1.37;
  const py = d * Math.sin(a);
  const y = py * Math.cos(b) - depth * Math.sin(b);
  const z = py * Math.sin(b) + depth * Math.cos(b);
  const f = 1400 / (1400 - z);
  return { x: d * Math.cos(a) * f, y: y * f };
}

/* ── Text ── */

function Headline({ t, from, to, lines, note }: { t: number; from: number; to: number; lines: string[]; note?: string }) {
  if (t < from || t > to + 0.3) return null;
  const { x, y, size } = L.head;
  return (
    <div className="abs" style={{ transform: `translate(${x}px,${y}px)`, width: 900 }}>
      {lines.map((line, i) => {
        const up = seg(t, from + i * 0.07, from + i * 0.07 + 0.5, fast);
        const off = seg(t, to + i * 0.03, to + i * 0.03 + 0.22, (u) => u * u);
        return (
          <div key={line} style={{ overflow: "hidden", height: size * 1.12, marginBottom: -size * 0.1 }}>
            <div
              className="whitespace-nowrap"
              style={{ fontSize: size, lineHeight: 1.04, fontWeight: 620, letterSpacing: "-0.05em", transform: `translateY(${((1 - up) - off) * size * 1.15}px)` }}
            >
              {line}
            </div>
          </div>
        );
      })}
      {note && (
        <div
          style={{ fontSize: L.head.note, marginTop: size * 0.3, letterSpacing: "-0.02em", fontWeight: 450, color: "#66666b", opacity: seg(t, from + 0.1, from + 0.32) * (1 - seg(t, to, to + 0.18)), transform: `translateY(${(1 - seg(t, from + 0.1, from + 0.5, fast)) * 18}px)` }}
        >
          {note}
        </div>
      )}
    </div>
  );
}

/* ── Tuning and copying ── */

const usage = (depth: number) => `<Keycaps depth={${Math.round(depth)}} />`;

function Code({ text, size }: { text: string; size: number }) {
  const m = text.match(/^<(\w+) (\w+)=\{(\d+)\} \/>$/)!;
  return (
    <span className="mono whitespace-nowrap" style={{ fontSize: size, color: "#5c5c63" }}>
      {"<"}<b style={{ color: "#1d5fe0", fontWeight: 550 }}>{m[1]}</b> <span style={{ color: "#a3256b" }}>{m[2]}</span>={"{"}
      <b style={{ color: "#0c0c0e", fontWeight: 600 }}>{m[3]}</b>{"} />"}
    </span>
  );
}

function Editor({ t }: { t: number }) {
  const { x, y, w, h } = L.panel;
  const { font, line, pad, tab } = L.editor;
  const p = seg(t, T.focus + 0.4, T.focus + 0.9, fast);
  const q = seg(t, T.leave - 0.05, T.leave + 0.3, (u) => u * u);
  if (p === 0 || q === 1) return null;
  const nudge = t > T.seat ? 5 * Math.exp(-(t - T.seat) * 16) * Math.cos((t - T.seat) * 45) : 0;
  const lines = ["export default function Page() {", "  return (", "    <main>", "", "    </main>", "  );", "}"];
  return (
    <div className="abs overflow-hidden rounded-[24px] bg-white" style={{ width: w, height: h, boxShadow: "0 0 0 1px rgba(0,0,0,.07), 0 30px 60px -34px rgba(0,0,0,.35)", opacity: clamp(p * 1.5) * (1 - q), transform: `translate(${x + (1 - p) * L.panel.from[0] + q * L.panel.from[0]}px,${y + (1 - p) * L.panel.from[1] + q * L.panel.from[1] + nudge}px)` }}>
      <div className="mono flex items-center" style={{ height: tab, padding: `0 ${pad}px`, fontSize: font * 0.95, color: "#55555b", borderBottom: "1px solid rgba(0,0,0,.07)" }}>app/page.tsx</div>
      <div className="mono relative" style={{ padding: `${L.editor.top}px ${pad}px`, fontSize: font, lineHeight: `${line}px`, color: "#8a8a91", whiteSpace: "pre" }}>
        <div className="absolute inset-x-0" style={{ top: L.editor.top + 3 * line, height: line, background: `rgba(47,107,255,${t < T.seat ? 0 : 0.07 + 0.2 * Math.exp(-(t - T.seat) * 5)})` }} />
        {lines.map((s, i) => <div key={i} className="relative" style={{ height: line }}>{s}</div>)}
      </div>
    </div>
  );
}

function Pointer({ t }: { t: number }) {
  const { bar } = L;
  const cx = bar.x + bar.w - bar.btn / 2 - 14, cy = bar.y + bar.h * 0.56;
  const a = seg(t, T.focus + 0.45, T.click - 0.08, inOut), c = seg(t, T.click + 0.2, T.click + 0.75, inOut);
  const x = lerp(L.enter[0], cx, a) + c * 90, y = lerp(L.enter[1], cy, a) - arc(a) * 50 + c * 160;
  const press = seg(t, T.click - 0.067, T.click) - seg(t, T.click, T.click + 0.11);
  const o = seg(t, T.focus + 0.45, T.focus + 0.6) * (1 - c);
  if (o === 0) return null;
  return (
    <svg className="abs" width={L.cursor} height={L.cursor} viewBox="0 0 24 24" style={{ opacity: o, transformOrigin: "17% 8%", transform: `translate(${x - L.cursor * 0.17}px,${y - L.cursor * 0.08}px) scale(${1 - press * 0.14})`, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.28))" }}>
      <path d="M4 2l15.5 12-6.9.7L9.2 21z" fill="#0c0c0e" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

const DEPTH = 34;

function UsageBar({ t, depth }: { t: number; depth: number }) {
  const { x, y, w, h, btn, font } = L.bar;
  const p = seg(t, T.focus + 0.5, T.focus + 0.95, fast) * (1 - seg(t, T.leave - 0.05, T.leave + 0.15));
  if (p === 0) return null;
  const press = seg(t, T.click - 0.067, T.click) - seg(t, T.click, T.click + 0.22, back);
  const done = t >= T.click;
  // The copied line: leaves the bar, arcs into the open slot in the editor.
  const u = seg(t, T.click + 0.12, T.seat, inOut);
  const e = L.editor;
  const from = [x + 26, y + h / 2], to = [L.panel.x + e.pad + e.font * 0.6 * 6, L.panel.y + e.tab + 1 + e.top + e.line * 3.5];
  const q = 1 - seg(t, T.leave - 0.05, T.leave + 0.3, (v) => v * v);
  const lifted = arc(u);
  const nudge = t > T.seat ? 5 * Math.exp(-(t - T.seat) * 16) * Math.cos((t - T.seat) * 45) : 0;
  return (
    <>
      <div className="abs flex items-center justify-between" style={{ width: w, height: h, opacity: p, transform: `translate(${x}px,${y + (1 - p) * 20}px)`, borderTop: "1px solid rgba(0,0,0,.07)", padding: "0 14px 0 26px" }}>
        <Code text={usage(depth)} size={font} />
        <div className="grid place-items-center text-white" style={{ width: btn, height: h - 28, borderRadius: 14, background: done ? "#0c0c0e" : "#1f6bff", fontSize: font * 0.92, fontWeight: 560, transform: `scale(${1 - press * 0.08})` }}>
          {done ? "Copied" : "Copy"}
        </div>
      </div>
      {t >= T.click + 0.1 && q > 0 && (
        <div className="abs" style={{ transformOrigin: "0 50%", opacity: q, transform: `translate(${lerp(from[0], to[0], u) + (1 - q) * L.panel.from[0]}px,${lerp(from[1], to[1], u) - lifted * L.bar.lift + (1 - q) * L.panel.from[1] + (u === 1 ? nudge : 0)}px) translateY(-50%) scale(${lerp(1, e.font / font, u) * (1 + lifted * 0.18)})` }}>
          <div style={{ padding: "8px 14px", margin: "-8px -14px", borderRadius: 12, background: `rgba(255,255,255,${clamp(lifted * 4)})`, boxShadow: `0 ${22 * lifted}px ${40 * lifted}px -10px rgba(0,0,0,${0.35 * lifted})` }}>
            <Code text={usage(DEPTH)} size={font} />
          </div>
        </div>
      )}
    </>
  );
}

/* ── The mark: exact geometry from BrandMark, drawn in the key's own pose ── */

function Mark({ t, part }: { t: number; part: "stack" | "top" }) {
  if (t < T.leave + 0.2) return null;
  const { x, y, u } = L.mark;
  // The two lower layers give way under the landing, then recover.
  const land = t > T.land ? Math.exp(-(t - T.land) * 13) * Math.sin((t - T.land) * 34) : 0;
  const rise = (at: number) => 1 - seg(t, at, at + 0.42, back);
  const solid = 1 - seg(t, T.mark, T.mark + 0.4);
  const tile = "M12 2L2 7l10 5 10-5-10-5z";
  return (
    <svg className="abs" width={24 * u} height={24 * u} viewBox="0 0 24 24" fill="none" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ overflow: "visible", transform: `translate(${x - 12 * u}px,${y - 12 * u}px)` }}>
      {part === "stack" ? (
        ([[10, rise(T.leave + 0.26), "#dcdcd8", 1.5], [5, rise(T.leave + 0.36), "#fbfbfa", 1]] as const).map(([dy, r, fill, k]) => (
          <g key={dy} transform={`translate(0 ${dy + r * 16 + land * 0.7 * k})`} opacity={clamp((1 - r) * 2)}>
            <path d={tile} fill={fill} stroke={fill} opacity={solid} />
            <path d="M2 7l10 5 10-5" stroke="#0c0c0e" />
          </g>
        ))
      ) : (
        <g transform={`translate(0 ${land})`} opacity={seg(t, T.land - 0.034, T.land + 0.034)}>
          <defs>
            <linearGradient id="g" x1="2" y1="2" x2="22" y2="12" gradientUnits="userSpaceOnUse"><stop stopColor="#5b8cff" /><stop offset="1" stopColor="#a78bfa" /></linearGradient>
            <clipPath id="open"><ellipse cx="12" cy="7" rx={seg(t, T.mark, T.mark + 0.36, inOut) * 24} ry={seg(t, T.mark, T.mark + 0.36, inOut) * 12} /></clipPath>
            <mask id="rest"><rect x="-2" y="-2" width="28" height="28" fill="#fff" /><ellipse cx="12" cy="7" rx={seg(t, T.mark, T.mark + 0.36, inOut) * 24} ry={seg(t, T.mark, T.mark + 0.36, inOut) * 12} fill="#000" /></mask>
          </defs>
          <path d={tile} fill={ORANGE} stroke={ORANGE} mask="url(#rest)" />
          <path d={tile} stroke="url(#g)" fill="url(#g)" fillOpacity="0.16" clipPath="url(#open)" />
        </g>
      )}
    </svg>
  );
}

function Lockup({ t }: { t: number }) {
  if (t < T.word) return null;
  const { y, size, note } = L.word;
  const up = seg(t, T.word, T.word + 0.55, fast);
  const two = seg(t, T.word + 0.28, T.word + 0.75, fast), three = seg(t, T.word + 0.4, T.word + 0.87, fast);
  return (
    <div className="abs text-center" style={{ width: L.w, transform: `translateY(${y}px)` }}>
      <div style={{ overflow: "hidden", height: size * 1.2 }}>
        <div style={{ fontSize: size, lineHeight: 1.1, fontWeight: 640, letterSpacing: "-0.05em", transform: `translateY(${(1 - up) * size * 1.2}px)` }}>MotionKit</div>
      </div>
      <div style={{ fontSize: note, color: "#66666b", letterSpacing: "-0.02em", marginTop: size * 0.1, opacity: two, transform: `translateY(${(1 - two) * 20}px)` }}>43 React components. Free to copy.</div>
      <div style={{ fontSize: note * 1.1, fontWeight: 600, letterSpacing: "-0.02em", color: "#1f6bff", marginTop: note * 0.8, opacity: three, transform: `translateY(${(1 - three) * 20}px)` }}>motionlib.me</div>
    </div>
  );
}

/* ── The film ── */

function Film({ t }: { t: number }) {
  const { hero, wallAt, card, mark } = L;
  const end = seg(t, T.leave, T.land, inOut);
  const tilt = track(t, [[0, 38], [0.6, 52, inOut], [T.leave, 52], [T.land - 0.08, 60, inOut]]);
  const turn = track(t, [[0, -58], [0.62, -25, inOut], [1, -24], [T.leave, -24], [T.land - 0.06, -45, inOut]]);
  const depth = track(t, [[T.wall, 26], [T.focus, DEPTH], [T.leave, DEPTH], [T.land - 0.04, 5, inOut]]);
  const k = kOffset(tilt, turn, depth);

  // Camera: where the world's focus lands on screen, how close, how tilted.
  const go = seg(t, T.wall - 0.02, T.wall + 0.85, inOut), home = seg(t, T.focus, T.focus + 0.62, inOut);
  const drift = seg(t, T.wall, T.tour + 0.3);
  // The walk: glide from card to card, easing back a little between them.
  const near = seg(t, T.tour, T.tour + 0.5, inOut);
  const spot = (n: 0 | 1) => track(t, [[T.tour, 0], ...tour.map(({ card: c }, i) => [at(i) + 0.44, (n ? Math.floor(c / 5) - 2 : (c % 5) - 2) * PITCH[n], inOut] as [number, number, typeof inOut]).flatMap((x, i) => [x, [at(i + 1), x[1]] as [number, number]]), [T.focus + 0.62, 0, inOut]]);
  const fx = spot(0), fy = spot(1);
  const step = clamp((t - T.tour) / STEP / 8) * 8, hop = step >= 1 && step < 8 ? arc(((step % 1) * STEP) / 0.44) : 0;
  const wallScale = lerp(L.wallScale * lerp(1.04, 0.95, drift), L.near.s * (1 - 0.13 * hop) * (1 + 0.035 * (step % 1)), near);
  const markScale = (22.6 * mark.u) / (KEY * Math.SQRT2);
  const s = t < T.focus ? lerp(track(t, [[0, hero.close], [0.66, hero.s, inOut], [T.wall, hero.s * 0.97]]), wallScale, go) : t < T.leave ? lerp(wallScale, card.s, home) : lerp(card.s, markScale, end);
  const rx = lerp(36, 9, near) * go * (1 - home), rz = lerp(lerp(-20, -13, drift), -3, near) * go * (1 - home);
  // On the K for the macro and for the ending, on the whole board between.
  const onK = t < 2 ? 1 - seg(t, 0.12, 0.7, inOut) : end;
  let sx = lerp(hero.x, wallAt[0], go), sy = lerp(hero.y, wallAt[1], go);
  sx = lerp(sx, L.near.x, near); sy = lerp(sy, L.near.y, near);
  sx = lerp(sx, card.x, home); sy = lerp(sy, card.y, home);
  sx = lerp(sx, mark.x, end); sy = lerp(sy, mark.y - 5.5 * mark.u, end) - arc(end) * L.hop;

  // Chromium rasterises 3D layers at their own size; zoom keeps close-ups crisp.
  const zoom = t < 1.3 ? 5 : t < T.leave + 0.35 ? 2 : 3;
  const chrome = seg(t, T.wall, T.wall + 0.5) * (1 - seg(t, T.leave - 0.02, T.leave + 0.25));
  const cw = lerp(348, card.w / card.s, home), ch = lerp(268, card.h / card.s, home);
  const dy = lerp(0, card.dy / card.s, home);
  const keysGone = 1 - seg(t, T.leave, T.leave + 0.28);
  const showWall = t > T.wall - 0.03 && t < T.focus + 0.56;
  return (
    <div className="relative overflow-hidden" style={{ width: L.w, height: L.h, background: "radial-gradient(120% 90% at 60% 40%, #f8f8f7, #ecece9)" }}>
      <Mark t={t} part="stack" />
      <div className="absolute inset-0" style={{ perspective: 2400, perspectiveOrigin: `${sx}px ${sy}px` }}>
        <div className="abs" style={{ transformStyle: "preserve-3d", transform: `translate(${sx}px,${sy}px) scale(${s}) rotateX(${rx}deg) rotateZ(${rz}deg) translate(${-fx}px,${-fy}px)` }}>
          {showWall && wall.map((w, i) => w && <WallCard key={i} i={i} t={t} />)}
          <div className="abs rounded-[26px] bg-white" style={{ width: cw, height: ch, marginLeft: -cw / 2, marginTop: -ch / 2 + dy, opacity: chrome, borderRadius: lerp(26, 28 / card.s, home), boxShadow: "0 0 0 1px rgba(0,0,0,.06), 0 24px 48px -28px rgba(0,0,0,.3)" }} />
          <div className="abs" style={{ transform: `translate(${-k.x * onK}px,${-k.y * onK}px)`, opacity: 1 - seg(t, T.land, T.land + 0.05) }}>
            <div className="board" style={{ position: "absolute", width: 600, height: 400, left: -300, top: -200, display: "grid", placeItems: "center", zoom, transform: `scale(${1 / zoom})`, transformOrigin: "300px 200px", "--others": keysGone, "--sink": `${(1 - keysGone) * -60}px` } as CSSProperties}>
              <Keycaps size={KEY} tilt={tilt} turn={turn} depth={depth} />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute inset-0" style={{ opacity: go * (1 - near), background: L.scrim }} />
      <div className="absolute inset-0" style={{ opacity: near * (1 - home), background: L.near.scrim }} />
      <Mark t={t} part="top" />
      <Editor t={t} />
      <UsageBar t={t} depth={depth} />
      <Pointer t={t} />
      <Headline t={t} from={-0.12} to={0.98} lines={["Components", "with weight."]} />
      <Headline t={t} from={1.5} to={T.tour - 0.05} lines={["43 React", "components."]} note="In 2D and 3D." />
      {tour.map(({ name, note }, i) => <Headline key={note} t={t} from={at(i) + 0.14} to={at(i + 1) - 0.08} lines={name} note={note} />)}
      <Headline t={t} from={T.focus + 0.3} to={T.leave} lines={["Copy it.", "It’s yours."]} />
      <Lockup t={t} />
    </div>
  );
}

/* ── Things that happen once, sent to the components as real input ── */

const key = (type: string, k: string) => () => window.dispatchEvent(new KeyboardEvent(type, { key: k }));
const events: [number, () => void][] = [
  [T.meta, key("keydown", "Meta")], [T.shift, key("keydown", "Shift")], [T.k, key("keydown", "k")], [T.release, key("keyup", "Meta")],
  [1.35, click(".demo-7 button")], [1.55, click(".demo-13 button")], [1.7, click(".demo-2 button")], [1.85, click(".demo-23 button")], [1.95, click(".demo-17 button")], [2.1, click(".demo-16 button")],
  ...tour.flatMap(({ act }, i) => act.map(([d, f]): [number, () => void] => [at(i) + d, f])),
  [T.again, key("keydown", "k")], [T.again + 0.16, key("keyup", "k")],
];

const root = createRoot(document.getElementById("film")!);
Object.assign(window, {
  __draw: (t: number) => {
    flushSync(() => root.render(<Film t={t} />));
    while (events.length && events[0][0] <= t + 1e-6) events.shift()![1]();
  },
  __size: [L.w, L.h],
});
events.sort((a, b) => a[0] - b[0]);
