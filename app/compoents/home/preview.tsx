"use client";

import dynamic from "next/dynamic";
import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Check } from "lucide-react";
import type { CatalogItem, Props } from "./catalog";
import { useIsTweaking } from "./tweak-store";
import { writeClipboard } from "./source";

export const TweakBridge = dynamic(() => import("./tweak").then((m) => m.TweakBridge), { ssr: false });

/* True while the element is on or near the screen. The switch is a transition,
   so mounting a row of demos never blocks scrolling or a click. */
export function useNear(ref: RefObject<Element | null>, margin = "240px 0px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => startTransition(() => setNear(entry.isIntersecting)),
      { rootMargin: margin },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin]);
  return near;
}

/* Copies text and flips a check mark on for a moment. */
export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const copy = useCallback(async (key: string, text: string | Promise<string>) => {
    try {
      await writeClipboard(text);
    } catch {
      return;
    }
    setCopied(key);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1600);
  }, []);
  return { copied, copy };
}

export function SwapIcon({ on, icon }: { on: boolean; icon: ReactNode }) {
  return (
    <span className="mk-swap" data-state={on ? "b" : "a"}>
      <span className="mk-swap-a">{icon}</span>
      <Check size={14} className="mk-swap-b" />
    </span>
  );
}

/* Live props for one preview: base props, or the tweak panel's while tweaking. */
export function useTweakedProps(item: CatalogItem, tweakId: string) {
  const tweaking = useIsTweaking(tweakId);
  const [state, setState] = useState<{ props: Props; changed: string[] } | null>(null);
  const onProps = useCallback((props: Props, changed: string[]) => setState({ props, changed }), []);
  const live = tweaking && state ? state : { props: item.props, changed: [] as string[] };
  return { tweaking, onProps, ...live };
}
