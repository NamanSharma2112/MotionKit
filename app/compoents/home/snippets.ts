import type { CatalogItem, Props } from "./catalog";

/* Usage snippets and AI prompts built from a catalog item and its live props. */

const round = (n: number) => Math.round(n * 10000) / 10000;

function literal(v: unknown): string {
  if (typeof v === "number") return String(round(v));
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(literal).join(", ")}]`;
  if (v && typeof v === "object") {
    const parts = Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .map(([k, x]) => `${k}: ${literal(x)}`);
    return `{ ${parts.join(", ")} }`;
  }
  return String(v);
}

function attr(name: string, v: unknown) {
  if (v === true) return name;
  if (typeof v === "string" && !/["{}]/.test(v)) return `${name}="${v}"`;
  return `${name}={${literal(v)}}`;
}

/** `<Component prop={...} />` for the given props. */
export function usageSnippet(item: CatalogItem, props: Props) {
  const attrs = Object.entries(props)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => attr(k, v));
  const children = item.component === "ScrollReveal" ? "\n  {/* your content */}\n" : null;
  const oneLine = `<${item.component}${attrs.length ? " " + attrs.join(" ") : ""}`;
  const open =
    oneLine.length <= 72
      ? oneLine
      : `<${item.component}\n${attrs.map((a) => `  ${a}`).join("\n")}\n`;
  if (children) return `${open}>${children}</${item.component}>`;
  return `${open}${open.endsWith("\n") ? "" : " "}/>`;
}

function dependencies(code: string) {
  const deps: string[] = [];
  if (/from ["']framer-motion["']/.test(code)) deps.push("framer-motion");
  if (/from ["']motion\/react(-client)?["']/.test(code)) deps.push("motion");
  if (/from ["']lucide-react["']/.test(code)) deps.push("lucide-react");
  return deps;
}

/** A prompt someone can paste into an AI assistant to add this component. */
export function aiPrompt(item: CatalogItem, code: string, props: Props, changed: string[]) {
  const deps = dependencies(code);
  const tailwind = /className=/.test(code);
  const file = `components/motion/${item.file}`;
  const lines = [
    `Add the "${item.title}" animation component from MotionKit to my React project.`,
    "",
    `What it does: ${item.description}`,
    "",
    "Steps:",
    deps.length ? `1. Install the dependency: npm install ${deps.join(" ")}` : "1. No extra dependencies are needed beyond React.",
    `2. Create \`${file}\` with the exact source below. Keep the "use client" directive at the top (needed for the Next.js App Router; harmless elsewhere).`,
    "3. Render it where I want it:",
    "",
    "```tsx",
    `import ${item.component} from "@/${file.replace(/\.tsx$/, "")}";`,
    "",
    usageSnippet(item, props),
    "```",
    "",
    "Notes:",
    tailwind
      ? "- It is styled with Tailwind CSS utility classes. If my project doesn't use Tailwind, convert them to equivalent CSS and keep the look the same."
      : "- It is styled with inline styles, so no CSS setup is needed.",
    changed.length
      ? `- ${changed.length === 1 ? "The prop" : "The props"} ${changed.map((c) => `\`${c}\``).join(", ")} ${changed.length === 1 ? "was" : "were"} tuned by hand in MotionKit's live editor. Keep ${changed.length === 1 ? "that value" : "those values"} exactly.`
      : "- The props above are the defaults shown on MotionKit.",
    "- Adjust the import path to match my project's folder structure and path aliases.",
    /useReducedMotion/.test(code)
      ? "- Don't change the animation values or remove the reduced-motion handling."
      : "- Don't change the animation values. If my project has a reduced-motion policy, respect it with `useReducedMotion`.",
    "",
    `Source for \`${file}\`:`,
    "",
    "```tsx",
    code.trimEnd(),
    "```",
  ];
  return lines.join("\n");
}
