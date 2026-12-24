import { registryItem, registryNames, SITE_URL } from "../../lib/registry";
import { componentMeta } from "../../compoents/site";

/* A shadcn-compatible registry, written out as static JSON at build time. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return ["registry", ...registryNames].map((name) => ({ name: `${name}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const slug = (await params).name.replace(/\.json$/, "");
  if (slug === "registry") {
    return Response.json({
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "motionkit",
      homepage: SITE_URL,
      items: Object.entries(componentMeta).map(([name, m]) => ({
        name,
        type: "registry:component",
        title: m.title,
        description: m.description,
      })),
    });
  }
  const item = await registryItem(slug);
  return item ? Response.json(item) : new Response("Not found", { status: 404 });
}
