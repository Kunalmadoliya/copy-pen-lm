import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

const CITE_PREFIX = "#cite-";

/**
 * Turn bare "[3]" markers into links the renderer can swap for citations.
 * Skips existing links "[3](...)" and reference definitions at the start of a line "[3]: url".
 */
function linkCitations(text: string) {
  return text.replace(
    /(?<!\n)\[(\d{1,3})\](?!\()/g,
    (_match, n: string) => `[${n}](${CITE_PREFIX}${n})`,
  );
}

function buildComponents(
  renderCitation?: (n: number) => ReactNode,
): Components {
  return {
    h1: ({ children }) => (
      <h1 className="mb-3 mt-8 font-heading text-2xl font-bold tracking-[-0.02em] first:mt-0">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2 className="mb-2 mt-7 font-heading text-xl font-bold tracking-[-0.01em] first:mt-0">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mb-1.5 mt-6 font-heading text-lg font-semibold first:mt-0">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="mb-1 mt-5 font-semibold first:mt-0">{children}</h4>
    ),
    p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
    ul: ({ children }) => (
      <ul className="my-3 list-disc pl-6 marker:text-ink first:mt-0 last:mb-0">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-3 list-decimal pl-6 marker:font-semibold marker:text-ink first:mt-0 last:mb-0">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="my-1 pl-1">{children}</li>,
    blockquote: ({ children }) => (
      <blockquote className="my-4 border-l-2 border-margin pl-4 text-pencil">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-6 border-line" />,
    strong: ({ children }) => (
      <strong className="font-semibold text-graphite">{children}</strong>
    ),
    code: ({ children, className }) => (
      <code
        className={cn(
          "rounded bg-wash px-1 py-0.5 font-mono text-[0.88em]",
          className,
        )}
      >
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="my-4 overflow-x-auto rounded-lg border border-line bg-wash p-4 text-sm leading-6 [&_code]:bg-transparent [&_code]:p-0">
        {children}
      </pre>
    ),
    table: ({ children }) => (
      <div className="my-4 overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-left text-sm">{children}</table>
      </div>
    ),
    th: ({ children }) => (
      <th className="border-b-2 border-double border-graphite/30 bg-wash px-3 py-2 font-semibold">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="border-b border-rule px-3 py-2 align-top">{children}</td>
    ),
    a: ({ href, children }) => {
      if (href?.startsWith(CITE_PREFIX) && renderCitation) {
        const n = Number(href.slice(CITE_PREFIX.length));
        const rendered = renderCitation(n);
        if (rendered) return <>{rendered}</>;
        return <>[{n}]</>;
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink"
        >
          {children}
        </a>
      );
    },
  };
}

/**
 * Renders Markdown (with tables, task lists and strikethrough) in the app's type style.
 * Pass `renderCitation` to turn "[1]" markers into interactive citations.
 */
export function Markdown({
  children,
  renderCitation,
  className,
}: {
  children: string;
  renderCitation?: (n: number) => ReactNode;
  className?: string;
}) {
  const source = renderCitation ? linkCitations(children) : children;
  return (
    <div className={cn("text-[0.975rem] leading-8 text-graphite", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={buildComponents(renderCitation)}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
