"use client";

import { useState } from "react";
import { Check, Dices, Link2, Redo2, RotateCcw, TriangleAlert, Undo2, X } from "lucide-react";
import { MAX_SHARE_URL } from "../../lib/playground/share";
import { useCopy } from "./useCopy";
import "./playground.css";

type Props = {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset?: () => void;
  onRandomize?: () => void;
  shareUrl?: () => Promise<string>;
};

/** Undo, redo, randomise, share and reset: the same cluster in every toolbar. */
export default function Actions({ canUndo, canRedo, onUndo, onRedo, onReset, onRandomize, shareUrl }: Props) {
  return (
    <div className="ml-auto flex items-center gap-1">
      <button type="button" className="mk-tool" onClick={onUndo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl/⌘ Z)">
        <Undo2 size={15} />
      </button>
      <button type="button" className="mk-tool" onClick={onRedo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)">
        <Redo2 size={15} />
      </button>
      {onRandomize && (
        <button type="button" className="mk-tool" onClick={onRandomize} aria-label="Randomize" title="Randomize">
          <Dices size={15} />
        </button>
      )}
      {onReset && (
        <button type="button" className="mk-tool" onClick={onReset} aria-label="Reset all" title="Reset all">
          <RotateCcw size={15} />
        </button>
      )}
      {shareUrl && <ShareButton shareUrl={shareUrl} />}
    </div>
  );
}

export function ShareButton({ shareUrl }: { shareUrl: () => Promise<string> }) {
  const { state, copy } = useCopy(2200);
  const [tooBig, setTooBig] = useState(false);
  const share = async () => {
    const url = await shareUrl();
    const big = url.length > MAX_SHARE_URL;
    setTooBig(big);
    if (!big) await copy(url);
    else setTimeout(() => setTooBig(false), 4000);
  };
  const failed = tooBig || state === "failed";
  return (
    <button type="button" className="mk-tool" onClick={share} title="Copy a link to exactly this">
      {state === "copied" ? <Check size={15} className="text-[#22a35a]" /> : failed ? <TriangleAlert size={15} /> : <Link2 size={15} />}
      <span className="max-sm:sr-only" aria-live="polite">
        {tooBig ? "Too large to share" : state === "copied" ? "Link copied" : state === "failed" ? "Copy blocked" : "Share"}
      </span>
    </button>
  );
}

/** Shown once after opening a shared link. */
export function SharedNotice({ show, onUndo, onDismiss }: { show: boolean; onUndo: () => void; onDismiss: () => void }) {
  if (!show) return null;
  return (
    <div className="mk-notice" role="status">
      <Link2 size={14} className="shrink-0" aria-hidden />
      <span>Opened from a shared link.</span>
      <button
        type="button"
        className="mk-notice-action"
        onClick={() => {
          onUndo();
          onDismiss();
        }}
      >
        Go back to my version
      </button>
      <button type="button" className="mk-notice-close" onClick={onDismiss} aria-label="Dismiss">
        <X size={14} />
      </button>
    </div>
  );
}
