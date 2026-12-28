"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyText } from "../../lib/playground/download";

export type CopyState = "idle" | "copied" | "failed";

export function useCopy(timeout = 1600) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback(
    async (text: string) => {
      const ok = await copyText(text);
      setState(ok ? "copied" : "failed");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), ok ? timeout : timeout * 2);
      return ok;
    },
    [timeout],
  );
  return { state, copied: state === "copied", copy };
}
