import type { MetadataRoute } from "next";
import { componentHref, componentSlugs, playgrounds } from "./compoents/site";
import { SITE_URL } from "./lib/registry";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/components",
    ...componentSlugs.map(componentHref),
    "/templates",
    ...playgrounds.map((p) => p.href),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
