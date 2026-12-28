"use client";

import { useState } from "react";
import { Image as ImageIcon, PenTool, Terminal } from "lucide-react";
import SegmentedTabs from "../compoents/ui/SegmentedTabs";
import CanvasEditor from "./CanvasEditor";
import ImageModes from "./ImageModes";

type Mode = "canvas" | "vectorizer" | "ascii";

/* Both studios stay mounted so switching modes keeps the drawing and the uploaded image. */
export default function SvgStudio() {
  const [mode, setMode] = useState<Mode>("canvas");
  return (
    <>
      <div className="mk-page-head-row mb-8 mt-0!">
        <SegmentedTabs
          label="Studio mode"
          value={mode}
          onChange={setMode}
          items={[
            { value: "canvas", label: "Canvas editor", icon: <PenTool size={14} className="hidden sm:block" /> },
            { value: "vectorizer", label: "Image to SVG", icon: <ImageIcon size={14} className="hidden sm:block" /> },
            { value: "ascii", label: "ASCII pattern", icon: <Terminal size={14} className="hidden sm:block" /> },
          ]}
        />
      </div>
      <CanvasEditor active={mode === "canvas"} />
      <ImageModes mode={mode === "ascii" ? "ascii" : "vectorizer"} active={mode !== "canvas"} onEdit={() => setMode("canvas")} />
    </>
  );
}
