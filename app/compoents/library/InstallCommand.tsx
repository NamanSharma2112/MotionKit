"use client";

import { useState } from "react";
import SegmentedTabs from "../ui/SegmentedTabs";
import CodeBlock from "./CodeBlock";

const RUNNERS = {
  npm: "npx shadcn@latest add",
  pnpm: "pnpm dlx shadcn@latest add",
  yarn: "yarn dlx shadcn@latest add",
  bun: "bunx --bun shadcn@latest add",
};
type Runner = keyof typeof RUNNERS;

export default function InstallCommand({ url }: { url: string }) {
  const [runner, setRunner] = useState<Runner>("npm");
  return (
    <div className="mk-install">
      <SegmentedTabs<Runner>
        size="sm"
        label="Package manager"
        items={(Object.keys(RUNNERS) as Runner[]).map((r) => ({ value: r, label: r }))}
        value={runner}
        onChange={setRunner}
      />
      <CodeBlock code={`${RUNNERS[runner]} ${url}`} />
    </div>
  );
}
