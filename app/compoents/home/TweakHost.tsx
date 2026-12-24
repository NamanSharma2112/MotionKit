"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { setActiveTweak, useActiveTweak } from "./tweak-store";

const Panel = dynamic(() => import("./tweak").then((m) => m.TweakRoot), { ssr: false });

/* Put once on any page with tweakable previews. */
export default function TweakHost() {
  const active = useActiveTweak();
  // Leaving the page closes the panel.
  useEffect(() => () => setActiveTweak(null), []);
  return active ? <Panel /> : null;
}
