"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { PlaygroundStore } from "../../lib/playground/store";

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && !["range", "checkbox", "color", "button"].includes(t.type)));

/** Subscribe to a playground store and wire ⌘/Ctrl+Z, ⇧⌘Z and Ctrl+Y to it. */
export function usePlayground<T>(store: PlaygroundStore<T>) {
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "z") {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if (key === "y" && !e.shiftKey) {
        e.preventDefault();
        store.redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  return snap;
}
