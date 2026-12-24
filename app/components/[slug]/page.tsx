import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import CodeBlock from "../../compoents/library/CodeBlock";
import ComponentDemo from "../../compoents/library/ComponentDemo";
import InstallCommand from "../../compoents/library/InstallCommand";
import LibraryNav from "../../compoents/library/LibraryNav";
import TweakHost from "../../compoents/home/TweakHost";
import { categories, componentHref, componentMeta, componentSlugs } from "../../compoents/site";
import { highlight } from "../../lib/highlight";
import { extractProps } from "../../lib/props";
import { getEntry, SITE_URL } from "../../lib/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return componentSlugs.map((slug) => ({ slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const meta = componentMeta[slug];
  if (!meta) return {};
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: componentHref(slug) },
  };
}

export default async function ComponentPage({ params }: Params) {
  const { slug } = await params;
  const entry = await getEntry(slug);
  if (!entry || !componentMeta[slug]) notFound();

  const meta = componentMeta[slug];
  const code = entry.files[0].content;
  const props = extractProps(code);
  const componentName = /export default function (\w+)/.exec(code)?.[1] ?? /export default (\w+)/.exec(code)?.[1] ?? "Component";
  const children = props.some((p) => p.name === "children");
  const usage = [
    `import ${componentName} from "@/components/motion/${slug}";`,
    "",
    "export default function Example() {",
    children
      ? `  return <${componentName}>Your content</${componentName}>;`
      : `  return <${componentName} />;`,
    "}",
  ].join("\n");

  const at = componentSlugs.indexOf(slug);
  const prev = componentSlugs[at - 1];
  const next = componentSlugs[at + 1];

  return (
    <div className="mk-docs">
      <LibraryNav />
      <main className="mk-doc">
        <nav className="mk-crumbs" aria-label="Breadcrumb">
          <Link href="/components">Components</Link>
          <span aria-hidden>/</span>
          <span>{categories.find((c) => c.id === meta.category)?.label}</span>
        </nav>
        <h1 className="mk-doc-title">{meta.title}</h1>
        <p className="mk-doc-lead">{meta.description}</p>

        <ComponentDemo key={slug} slug={slug} code={code} html={highlight(code)} />

        <section className="mk-doc-section">
          <h2>Install</h2>
          <p>
            Adds one file to <code>components/motion</code>
            {entry.dependencies.length > 0 && (
              <>
                {" "}and installs{" "}
                {entry.dependencies.map((d, i) => (
                  <span key={d}>
                    {i > 0 && (i === entry.dependencies.length - 1 ? " and " : ", ")}
                    <code>{d}</code>
                  </span>
                ))}
              </>
            )}
            . You can also copy the code above and paste it in yourself.
          </p>
          <InstallCommand url={`${SITE_URL}/r/${slug}.json`} />
        </section>

        <section className="mk-doc-section">
          <h2>Usage</h2>
          <CodeBlock code={usage} html={highlight(usage)} />
        </section>

        {props.length > 0 && (
          <section className="mk-doc-section">
            <h2>Props</h2>
            <div className="mk-table-wrap" tabIndex={0} role="region" aria-label="Props">
              <table className="mk-table">
                <thead>
                  <tr>
                    <th scope="col">Prop</th>
                    <th scope="col">Type</th>
                    <th scope="col">Default</th>
                  </tr>
                </thead>
                <tbody>
                  {props.map((p) => (
                    <tr key={p.name}>
                      <th scope="row">
                        <code>{p.name}</code>
                        {p.description && <span>{p.description}</span>}
                      </th>
                      <td>
                        <code>{p.type}</code>
                      </td>
                      <td>
                        {p.defaultValue ? (
                          <code>{p.defaultValue.length > 60 ? `${p.defaultValue.slice(0, 57)}…` : p.defaultValue}</code>
                        ) : (
                          <span>{p.required ? "Required" : "None"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <nav className="mk-pager" aria-label="More components">
          {prev ? (
            <Link href={componentHref(prev)}>
              <ArrowLeft size={15} /> {componentMeta[prev].title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={componentHref(next)}>
              {componentMeta[next].title} <ArrowRight size={15} />
            </Link>
          )}
        </nav>
      </main>
      <TweakHost />
    </div>
  );
}
