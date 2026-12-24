"use client";

import { useEffect, useMemo, useRef } from "react";
import { DialRoot, useDialKit, type DialConfig } from "dialkit";
import "dialkit/styles.css";
import { useTheme } from "../theme";
import type { CatalogItem, Props } from "./catalog";
import { setActiveTweak } from "./tweak-store";

/* ─── Default values straight from a DialKit config ─── */

type Opt = string | { value: string; label: string };

function defaultsOf(config: DialConfig): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, def] of Object.entries(config)) {
    if (key.startsWith("_")) continue;
    if (Array.isArray(def)) out[key] = def[0];
    else if (def === null || typeof def !== "object") out[key] = def;
    else if ("type" in def) {
      const d = def as { type: string; default?: unknown; options?: Opt[] };
      if (d.type === "action") continue;
      if (d.type === "spring" || d.type === "easing") out[key] = def;
      else if (d.type === "select") {
        const first = d.options?.[0];
        out[key] = d.default ?? (typeof first === "object" ? first.value : first);
      } else out[key] = d.default;
    } else out[key] = defaultsOf(def as DialConfig);
  }
  return out;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Props that differ from the panel defaults, layered over the item's base props. */
export function changedProps(item: CatalogItem, values: Record<string, unknown>) {
  if (!item.tweak) return { props: item.props, changed: [] as string[] };
  // DialKit reports the panel's buttons next to its values; they aren't props.
  const isAction = (v: unknown) => !!v && typeof v === "object" && (v as { type?: string }).type === "action";
  const next = item.tweak.toProps(Object.fromEntries(Object.entries(values).filter(([, v]) => !isAction(v))));
  const base = item.tweak.toProps(defaultsOf(item.tweak.config));
  const changed = Object.keys(next).filter((k) => !same(next[k], base[k]));
  const props: Props = { ...item.props };
  for (const k of changed) props[k] = next[k];
  return { props, changed };
}

/* ─── Bridge: registers the panel and streams props back to the preview ─── */

export function TweakBridge({
  id,
  item,
  onProps,
  onReplay,
}: {
  id: string;
  item: CatalogItem;
  onProps: (props: Props, changed: string[]) => void;
  onReplay: () => void;
}) {
  const config = useMemo<DialConfig>(
    () => ({ ...item.tweak!.config, done: { type: "action", label: "Done tweaking" } }),
    [item],
  );
  const actions = useRef({ onReplay });
  useEffect(() => {
    actions.current.onReplay = onReplay;
  }, [onReplay]);

  const values = useDialKit(item.title, config, {
    id: `mk-${id}`,
    onAction: (a) => {
      if (a === "replay") actions.current.onReplay();
      if (a === "done") setActiveTweak(null);
    },
  }) as Record<string, unknown>;

  const json = JSON.stringify(values);
  const emit = useRef(onProps);
  useEffect(() => {
    emit.current = onProps;
  }, [onProps]);
  useEffect(() => {
    const { props, changed } = changedProps(item, JSON.parse(json));
    emit.current(props, changed);
  }, [json, item]);

  return null;
}

/* ─── The floating panel, themed with the site ─── */

export function TweakRoot() {
  const { theme } = useTheme();
  return <DialRoot position="top-right" theme={theme} productionEnabled />;
}
