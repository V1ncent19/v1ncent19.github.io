"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import type { PlaceRecord, PlaceRecordArticle, PlaceRecordData } from "@/lib/travel/place-records";
import type { LogChapter, LogLang } from "@/lib/travel/log/types";
import { chapterElement, navigateToChapter } from "@/lib/travel/log/navigation";
import { readingLine } from "@/lib/travel/log/reading-geometry";
import { MAP_SPLIT_EVENT } from "@/lib/travel/map-split";
import { pick } from "@/lib/localized";
import ChapterNavigation from "./log/ChapterNavigation";
import TravelLogFacts from "./log/TravelLogFacts";
import TravelLogScrollCue from "./log/TravelLogScrollCue";
import PlaceRecordArticleView, { mixedSpacing } from "./PlaceRecordArticle";

function PlaceChapter({ place, lang, active, article, data, onNavigate }: {
  place: PlaceRecord; lang: LogLang; active: boolean; article?: PlaceRecordArticle;
  data: PlaceRecordData; onNavigate: (id: string) => void;
}) {
  const visited = place.status === "visited";
  return <article id={place.id} data-log-section={place.id} data-place-record={place.id} data-reading-places={place.id} data-reading-section={place.id}
    className={`place-record-chapter ${place.status}${active ? " is-active" : ""}`}>
    <div className="place-record-meta">
      <span className="place-record-status"><i className={`place-record-dot ${place.status}`} aria-hidden="true" />{visited ? lang === "zh" ? "去过" : "Visited" : lang === "zh" ? "想去" : "Want to visit"}</span>
      <span>{place.region}</span>
      {visited && place.recommendation && <strong className="place-record-recommendation">{place.recommendation}</strong>}
    </div>
    <h4>{place.name}</h4>
    {place.program && <p className="place-record-program">{place.program}{place.language === "en" && <span> · {lang === "zh" ? "英文导览" : "English tour"}</span>}</p>}
    {place.review && <div className="place-record-prose">{place.review.split(/\n\s*\n/).filter(Boolean).map((paragraph, i) => <p key={i}>{mixedSpacing(paragraph)}</p>)}</div>}
    {article && <PlaceRecordArticleView article={article} content={data.content} lang={lang} onNavigate={onNavigate} />}
    {place.accessNotes.map((note, i) => <p key={i} className="place-record-access">{mixedSpacing(note)}</p>)}
    <a className="place-record-official" href={place.officialUrl} target="_blank" rel="noopener noreferrer">
      {lang === "zh" ? "官方参观与预约" : "Official visit & booking"}<ArrowUpRight size={14} aria-hidden="true" />
    </a>
  </article>;
}

export default function PlaceRecordStory({ data, lang, activeSectionId, activeRegionId, onReading, onNavigate, focus }: {
  data: PlaceRecordData; lang: LogLang; activeSectionId: string | null; activeRegionId: string | null;
  onReading: (ids: string[], regionId: string | null, sectionId: string | null) => void;
  onNavigate: (id: string) => void;
  focus: { id: string; nonce: number } | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lastReading = useRef<{ key: string; regionId: string | null; sectionId: string | null }>({ key: "", regionId: null, sectionId: null });
  const navigating = useRef(false);
  const readNow = useRef(() => {});
  const regions = useMemo(() => data.regions.map(region => ({
    ...region,
    groups: [
      { id: "visited", title: lang === "zh" ? "去过" : "Visited" },
      { id: "wishlist", title: lang === "zh" ? "想去" : "To visit" },
    ].map(group => ({ ...group, places: data.places.filter(place => place.regionId === region.id && place.status === group.id) })),
  })), [data.regions, data.places, lang]);
  const chapters = useMemo<LogChapter[]>(() => regions.map(region => ({
    id: region.id, sectionId: `region-${region.id}`, label: pick(region.title, lang),
  })), [regions, lang]);

  useLayoutEffect(() => {
    if (!focus) return;
    // A direct jump follows its destination once, skipping regions passed in flight.
    navigating.current = true;
    let finished = false;
    let idleTimer = 0;
    let fallback = 0;
    const cleanUp = () => {
      window.clearTimeout(idleTimer);
      window.clearTimeout(fallback);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", settle);
      window.removeEventListener("wheel", release);
      window.removeEventListener("pointerdown", release);
      window.removeEventListener("keydown", onKey);
    };
    const release = () => {
      if (finished) return;
      finished = true;
      navigating.current = false;
      cleanUp();
      readNow.current();
    };
    const settle = () => {
      const target = chapterElement(rootRef.current, focus.id);
      if (!target) { release(); return; }
      const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const top = Math.min(max, Math.max(0, target.getBoundingClientRect().top + scrollY - readingLine(rootRef.current) + 4));
      // Ignore an older scrollend that arrives as a new jump begins.
      if (Math.abs(scrollY - top) < 3) release();
    };
    const onScroll = () => { window.clearTimeout(idleTimer); idleTimer = window.setTimeout(settle, 180); };
    const onKey = (event: KeyboardEvent) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) release(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", settle);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("pointerdown", release, { passive: true });
    window.addEventListener("keydown", onKey);
    navigateToChapter(rootRef.current, focus.id, "places");
    idleTimer = window.setTimeout(settle, 350);
    fallback = window.setTimeout(settle, 3000);
    return () => {
      cleanUp();
      navigating.current = false;
    };
  }, [focus]);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const root = rootRef.current;
      if (!root || navigating.current) return;
      const line = readingLine(root);
      let region: HTMLElement | null = null;
      for (const section of root.querySelectorAll<HTMLElement>("[data-place-region]")) {
        if (section.getBoundingClientRect().top <= line + 1) region = section;
        else break;
      }
      const regionId = region?.dataset.placeRegion ?? null;
      let key = "";
      let sectionId: string | null = null;
      if (region) {
        for (const chapter of region.querySelectorAll<HTMLElement>("[data-reading-places]")) {
          if (chapter.getBoundingClientRect().top <= line + 1) {
            key = chapter.dataset.readingPlaces ?? "";
            sectionId = chapter.dataset.readingSection ?? null;
          }
          else break;
        }
      }
      if (key !== lastReading.current.key || regionId !== lastReading.current.regionId || sectionId !== lastReading.current.sectionId) {
        lastReading.current = { key, regionId, sectionId };
        onReading(key ? key.split(" ") : [], regionId, sectionId);
      }
    };
    readNow.current = measure;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(schedule);
    if (rootRef.current) observer.observe(rootRef.current);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener(MAP_SPLIT_EVENT, schedule);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener(MAP_SPLIT_EVENT, schedule);
    };
  }, [onReading]);

  return <div ref={rootRef} className="place-record-story">
    <header className="place-record-hero">
      <h1>{pick(data.title, lang)}</h1>
      <p className="place-record-intro">{mixedSpacing(data.intro)}</p>
      <TravelLogFacts items={[
        { label: lang === "zh" ? "去过" : "Visited", value: String(data.places.filter(place => place.status === "visited").length) },
        { label: lang === "zh" ? "想去" : "To visit", value: String(data.places.filter(place => place.status === "wishlist").length) },
        { label: lang === "zh" ? "场所" : "Places", value: String(data.places.length) },
      ]} />
      <TravelLogScrollCue lang={lang} />
    </header>
    <div className="place-record-sections">
      {regions.map(region => <section key={region.id} id={`region-${region.id}`} data-log-section={`region-${region.id}`} data-place-region={region.id} className="place-record-group" aria-labelledby={`heading-${region.id}`}>
        <h2 id={`heading-${region.id}`}>{pick(region.title, lang)}<span>{region.groups.reduce((sum, group) => sum + group.places.length, 0)}</span></h2>
        {region.groups.filter(group => group.places.length > 0).map(group => <section key={group.id} className="place-record-status-group" data-place-status={group.id} aria-labelledby={`heading-${region.id}-${group.id}`}>
          <h3 id={`heading-${region.id}-${group.id}`}><i className={`place-record-dot ${group.id}`} aria-hidden="true" />{group.title}<span>{group.places.length}</span></h3>
          {group.places.map(place => <Fragment key={place.id}>
            {data.content.articles.filter(article => article.placement.placeId === place.id && article.placement.kind === "before").map(article =>
              <PlaceRecordArticleView key={article.id} article={article} content={data.content} lang={lang} onNavigate={onNavigate} active={activeSectionId === article.id} />)}
            <PlaceChapter place={place} lang={lang} active={activeSectionId === place.id} data={data} onNavigate={onNavigate}
              article={data.content.articles.find(article => article.placement.placeId === place.id && article.placement.kind === "place")} />
            {data.content.articles.filter(article => article.placement.placeId === place.id && article.placement.kind === "after").map(article =>
              <PlaceRecordArticleView key={article.id} article={article} content={data.content} lang={lang} onNavigate={onNavigate} active={activeSectionId === article.id} />)}
          </Fragment>)}
        </section>)}
      </section>)}
      <p className="place-record-footnote">{lang === "zh" ? "预约方式与开放安排以各场所官网为准。" : "Check each official website for current booking and opening arrangements."}</p>
    </div>
    <ChapterNavigation chapters={chapters} activeId={activeRegionId} scopeRef={rootRef} kind="places" lang={lang} title={pick(data.title, lang)} onNavigate={onNavigate} />
  </div>;
}
