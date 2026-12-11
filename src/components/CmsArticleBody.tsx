import { Fragment, type ReactNode } from "react";
import type { CmsBlock, CmsInline } from "@/lib/central-cms/cms-client";

/**
 * The body of a Central CMS article, rendered from plain data with React elements: the CMS's HTML is
 * never put into the page as HTML. Sits inside the article page's `prose-gsr` wrapper, which styles
 * paragraphs and h2; the other elements get matching utility classes here.
 */
export default function CmsArticleBody({ blocks, dropCap }: { blocks: CmsBlock[]; dropCap?: string }) {
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "p":
            return (
              <p key={i} className={i === 0 ? dropCap : undefined}>
                <Inlines inlines={block.inlines} />
              </p>
            );
          case "h2":
            return (
              <h2 key={i}>
                <Inlines inlines={block.inlines} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="mt-[1.6em] mb-[0.5em] font-display text-[1.35rem] font-bold leading-[1.15] tracking-[-0.025em]">
                <Inlines inlines={block.inlines} />
              </h3>
            );
          case "quote":
            return (
              <blockquote key={i} className="my-[1.4em] border-l-4 border-terracotta pl-5">
                <p className="italic">
                  <Inlines inlines={block.inlines} />
                </p>
              </blockquote>
            );
          case "ul":
          case "ol": {
            const List = block.type;
            return (
              <List
                key={i}
                className={`my-[1.2em] space-y-2 pl-6 text-[1.15rem] leading-[1.78] text-[#2E2620] marker:text-terracotta ${
                  block.type === "ol" ? "list-decimal" : "list-disc"
                }`}
              >
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inlines inlines={item} />
                  </li>
                ))}
              </List>
            );
          }
        }
      })}
    </>
  );
}

function Inlines({ inlines }: { inlines: CmsInline[] }) {
  return (
    <>
      {inlines.map((inline, i) => {
        let node: ReactNode = inline.text;
        if (inline.italic) node = <em>{node}</em>;
        if (inline.bold) node = <strong>{node}</strong>;
        if (inline.href) {
          node = (
            <a href={inline.href} target="_blank" rel="nofollow noopener noreferrer" className="link">
              {node}
            </a>
          );
        }
        return <Fragment key={i}>{node}</Fragment>;
      })}
    </>
  );
}
