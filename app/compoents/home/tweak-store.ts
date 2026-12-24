"use client";

import { useSyncExternalStore } from "react";

/* Which preview is being tweaked: one at a time, site-wide. Kept apart from the
   panel itself so DialKit only loads once somebody opens it. */
let active: string | null = null;
const listeners = new Set<() => void>();

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

export function setActiveTweak(id: string | null) {
  active = id;
  listeners.forEach((l) => l());
}

export function useActiveTweak() {
  return useSyncExternalStore(subscribe, () => active, () => null);
}

/** True only for the preview being tweaked, so the others never re-render. */
export function useIsTweaking(id: string) {
  return useSyncExternalStore(subscribe, () => active === id, () => false);
}
