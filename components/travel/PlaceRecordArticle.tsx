"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { PlaceRecordArticle, PlaceRecordArticles, PlaceRecordComparison, PlaceRecordParagraph } from "@/lib/travel/place-records";
import type { LogLang } from "@/lib/travel/log/types";
import { readingPanel } from "@/lib/travel/log/reading-geometry";

export function mixedSpacing(value: string) {
  return value.replace(/([\p{Script=Han}])([A-Za-z0-9])/gu, "$1 $2")
    .replace(/([A-Za-z0-9])([\p{Script=Han}])/gu, "$1 $2");
}

function ComparisonNote({ comparison, paragraphId, paragraphs, lang, onNavigate }: {
  comparison: PlaceRecordComparison; paragraphId: string; paragraphs: Map<string, PlaceRecordParagraph>;
  lang: LogLang; onNavigate: (id: string) => void;
}) {
  const counterpart = comparison.earlier.paragraphId === paragraphId ? comparison.later : comparison.earlier;
  const text = paragraphs.get(counterpart.paragraphId)!.text.replace(/【\d+】/g, "");
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0, width: 0, maxHeight: 0 });
  const popupId = useId();
  const keep = () => clearTimeout(timer.current);
  const show = () => { keep(); setOpen(true); };
  const scheduleClose = () => {
    keep();
    timer.current = setTimeout(() => {
      if (button.current?.matches(":hover, :focus") || panel.current?.matches(":hover, :focus-within")) return;
      setOpen(false);
    }, 180);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open || !button.current) return;
    const trigger = button.current.getBoundingClientRect();
    const column = button.current.closest(".place-record-story")!.getBoundingClientRect();
    const frame = readingPanel(button.current);
    const left = Math.max(12, column.left + 12);
    const right = Math.min(innerWidth - 12, column.right - 12);
    const width = Math.min(390, right - left);
    const maxHeight = Math.min(410, frame.height - 24);
    const height = Math.min(panel.current?.getBoundingClientRect().height || maxHeight, maxHeight);
    const below = trigger.bottom + 9;
    const top = below + height <= frame.bottom - 12 ? below
      : Math.max(frame.top + 12, Math.min(trigger.top - height - 9, frame.bottom - height - 12));
    setPosition({ left: Math.min(right - width, Math.max(left, trigger.left)), top, width, maxHeight });
  // Measure again once the story-column width is applied: mobile text wraps
  // differently from the initial unconstrained portal, changing its height.
  }, [open, position.width]);
  useEffect(() => {
    if (!open) return;
    const openedAt = { x: window.scrollX, y: window.scrollY };
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node) && !button.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      button.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    const move = (event: Event) => {
      if (event.target instanceof Node && panel.current?.contains(event.target)) return;
      // A focus/jump can deliver its scroll event after the preview opens.
      // Dismiss only if the document has actually moved since opening.
      if (event.type === "scroll" && window.scrollX === openedAt.x && window.scrollY === openedAt.y) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", move, true);
    window.addEventListener("resize", move);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", move, true);
      window.removeEventListener("resize", move);
    };
  }, [open]);

  return <>
    <button ref={button} type="button" className="place-comparison-trigger" data-comparison={comparison.id}
      data-counterpart={counterpart.paragraphId} aria-label={`${lang === "zh" ? "对照" : "Compare"} ${counterpart.label} · ${comparison.title}`}
      aria-expanded={open} aria-controls={open ? popupId : undefined} aria-haspopup="dialog"
      onPointerEnter={event => { if (event.pointerType === "mouse") show(); }} onPointerLeave={scheduleClose}
      onFocus={event => { if (!panel.current?.contains(event.relatedTarget)) show(); }} onBlur={scheduleClose} onClick={show}
      onKeyDown={event => {
        if (open && (event.key === "ArrowDown" || (event.key === "Tab" && !event.shiftKey))) {
          event.preventDefault();
          panel.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
        }
      }}>
      <span aria-hidden="true">↔ </span>{counterpart.label}
    </button>
    {open && createPortal(<div ref={panel} id={popupId} role="dialog" aria-label={`${counterpart.label} · ${comparison.title}`}
      className="place-comparison-popover" style={{ ...position, visibility: position.width ? "visible" : "hidden" }}
      onPointerEnter={keep} onPointerLeave={scheduleClose} onFocus={keep} onBlur={scheduleClose}
      onKeyDown={event => {
        if (event.key !== "Tab") return;
        const controls = panel.current?.querySelectorAll<HTMLButtonElement>("button");
        if (!controls) return;
        if (event.shiftKey && event.target === controls[0]) {
          event.preventDefault(); button.current?.focus({ preventScroll: true });
        } else if (!event.shiftKey && event.target === controls[controls.length - 1]) {
          // Resume the document's tab order from the inline trigger.
          button.current?.focus({ preventScroll: true }); setOpen(false);
        }
      }}>
      <header><strong>{counterpart.label} · {comparison.title}</strong><button type="button" aria-label={lang === "zh" ? "关闭对照" : "Close comparison"} onClick={() => { button.current?.focus({ preventScroll: true }); setOpen(false); }}><X size={16} /></button></header>
      <div className="place-comparison-excerpt"><p>{mixedSpacing(text)}</p></div>
      <button type="button" className="place-comparison-jump" onClick={() => { setOpen(false); onNavigate(counterpart.paragraphId); }}>{lang === "zh" ? "查看对应段落" : "Go to this passage"}</button>
    </div>, document.body)}
  </>;
}

export default function PlaceRecordArticleView({ article, content, lang, onNavigate, active = false }: {
  article: PlaceRecordArticle; content: PlaceRecordArticles; lang: LogLang; onNavigate: (id: string) => void; active?: boolean;
}) {
  const paragraphs = useMemo(() => new Map(content.articles.flatMap(article => article.sections.flatMap(section => section.blocks
    .filter((block): block is PlaceRecordParagraph => block.type === "paragraph").map(block => [block.id, block] as const)))), [content]);
  function inline(block: PlaceRecordParagraph) {
    // Parse only explicit authoring tokens. All prose remains plain React text.
    const matches: { start: number; end: number; node: ReactNode }[] = [];
    for (const comparison of content.comparisons) {
      if (![comparison.earlier.paragraphId, comparison.later.paragraphId].includes(block.id)) continue;
      const start = block.text.indexOf(comparison.marker);
      matches.push({ start, end: start + comparison.marker.length, node: <ComparisonNote key={comparison.id} comparison={comparison} paragraphId={block.id} paragraphs={paragraphs} lang={lang} onNavigate={onNavigate} /> });
    }
    for (const link of block.links ?? []) {
      const start = block.text.indexOf(link.text);
      matches.push({ start, end: start + link.text.length, node: <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{mixedSpacing(link.text)}</a> });
    }
    const nodes: ReactNode[] = [];
    let offset = 0;
    for (const match of matches.sort((a, b) => a.start - b.start)) {
      nodes.push(mixedSpacing(block.text.slice(offset, match.start)), match.node);
      offset = match.end;
    }
    nodes.push(mixedSpacing(block.text.slice(offset)));
    return nodes;
  }
  const shared = article.placement.kind !== "place";
  return <div id={article.id} data-log-section={article.id} data-reading-places={article.placeIds.join(" ")}
    data-reading-section={shared ? article.id : article.placement.placeId}
    className={`place-record-article${shared ? " place-record-shared" : ""}${shared && active ? " is-active" : ""}`}>
    {article.title && <h4>{article.title}</h4>}
    {article.sections.filter(section => section.title).length > 1 && article.placement.kind === "place" &&
      <nav className="place-article-navigation" aria-label={lang === "zh" ? "本节内容" : "In this entry"}>
        {article.sections.filter(section => section.title).map(section => <button type="button" key={section.id} onClick={() => onNavigate(section.id)}>{section.title}</button>)}
      </nav>}
    {article.sections.map(section => <section key={section.id} id={section.id} data-log-section={section.id}>
      {section.title && <h5>{section.title}</h5>}
      {section.blocks.map((block, i) => block.type === "paragraph" ? <p key={block.id} id={block.id} data-log-section={block.id}>{inline(block)}</p>
        : block.type === "reference" ? <p key={i} data-paragraph-reference={block.paragraphId}>{inline(paragraphs.get(block.paragraphId)!)}</p>
        : block.type === "photo" ? <figure key={i} className="place-article-photo">
          <a href={block.src} target="_blank" rel="noopener noreferrer" aria-label={`${lang === "zh" ? "查看大图" : "View photo"}：${block.alt}`}>
            {/* Exported WebP dimensions reserve space; this site has no image server. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={block.src} alt={block.alt} width={block.width} height={block.height} loading="lazy" decoding="async" />
          </a><figcaption>{block.caption}</figcaption>
        </figure>
          : block.type === "note" ? <aside key={i} className="place-article-note">{mixedSpacing(block.text)}</aside>
            : <p key={i} className="place-article-link"><a href={block.href} target="_blank" rel="noopener noreferrer">{block.text}</a></p>)}
    </section>)}
  </div>;
}
