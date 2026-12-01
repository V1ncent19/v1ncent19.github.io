"use client";

import { Fragment, memo, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { TravelScene, TripInfo } from "@/lib/travel/types";
import { navigateToChapter } from "@/lib/travel/log/navigation";
import type { LogLang } from "@/lib/travel/log/types";
import TravelNav from "./TravelNav";
import TravelLogFacts from "./log/TravelLogFacts";
import TravelLogScrollCue from "./log/TravelLogScrollCue";

function timeRange(s: TravelScene): string {
  const { startTime, endTime } = s.period ?? s;
  return `${s.approximateTime ? "≈ " : ""}${startTime.slice(11, 16)} – ${endTime.slice(11, 16)}`;
}

function SegmentChip({ segment }: { segment: string }) {
  if (segment === "day" || segment === "title") return null;
  return <span className={`chip chip-${segment}`}>{segment}</span>;
}

const NIGHT_GAP_MS = 6 * 3_600_000; // >6h between scenes = an overnight stay

function periodGroups(items: TravelScene[]) {
  const groups: TravelScene[][] = [];
  for (const scene of items) {
    const previous = groups.at(-1);
    if (scene.period && previous?.[0].period?.id === scene.period.id) previous.push(scene);
    else groups.push([scene]);
  }
  return groups;
}

function StoryPeriod({ id, active, children }: { id?: string; active: boolean; children: ReactNode }) {
  return id ? <div className={`period-block${active ? " active" : ""}`} data-period-block={id}>{children}</div>
    : <>{children}</>;
}

function TravelStory({
  trip,
  scenes,
  ending,
  registerSection,
  activeSceneId,
  lang,
  readTime,
}: {
  trip: TripInfo;
  scenes: TravelScene[];
  ending?: { title: string; body: string };
  registerSection: (id: string, el: HTMLElement | null) => void;
  activeSceneId: string;
  lang: LogLang;
  readTime: () => number;
}) {
  const scopeRef = useRef<HTMLDivElement>(null);
  // A (lit capsule): highlight when any unit of the day is active
  const activeDayNo = useMemo(
    () => scenes.find(scene => scene.id === activeSceneId)?.dayNo ?? -1,
    [scenes, activeSceneId],
  );
  const activePeriod = scenes.find(scene => scene.id === activeSceneId)?.period?.id;

  // Temporary review aid: number each visible narrative section in reading
  // order, skipping the non-rendered day-title anchors.
  const sceneNumbers = useMemo(() => {
    const visible = scenes.filter((scene) => scene.unit !== "title");
    const numbers = new Map<string, number>();
    let number = 0, previous = "";
    for (const scene of visible) {
      const id = scene.period?.id ?? scene.id;
      if (id !== previous) number++;
      numbers.set(scene.id, number);
      previous = id;
    }
    return numbers;
  }, [scenes]);

  // click a capsule to jump to its day, aligned like the nav drawer
  const jumpToDay = (no: number) => {
    const scene = scenes.find(s => s.dayNo === no);
    if (scene) navigateToChapter(scopeRef.current, scene.id, "journal");
  };

  // B (day-progress fill): driven straight off the narrative spring
  // (instance clock supplied by useStoryController) with direct CSS-var
  // writes — the story pane never re-renders on narrative time
  useEffect(() => {
    const ranges = new Map<number, [number, number]>();
    for (const s of scenes) {
      const no = s.dayNo ?? -1;
      if (no < 0) continue;
      const t0 = Date.parse(s.startTime);
      const t1 = Date.parse(s.endTime);
      if (!Number.isFinite(t0) || !Number.isFinite(t1)) continue;
      const r = ranges.get(no);
      if (r) {
        r[0] = Math.min(r[0], t0);
        r[1] = Math.max(r[1], t1);
      } else {
        ranges.set(no, [t0, t1]);
      }
    }
    let raf = 0;
    const step = () => {
      const t = readTime();
      if (typeof t === "number") {
        document.querySelectorAll<HTMLElement>(".day-capsule[data-day-no]").forEach((el) => {
          const r = ranges.get(Number(el.dataset.dayNo));
          if (!r || r[1] <= r[0]) return;
          const f = Math.max(0, Math.min(1, (t - r[0]) / (r[1] - r[0])));
          el.style.setProperty("--fill", (f * 100).toFixed(1) + "%");
          el.classList.toggle("done", f >= 0.999); // read days fade to gray
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [scenes, readTime]);

  // Pinned detection (2026-09-28 user request): the ACTIVE day capsule must
  // only grow/overhang once it is actually stuck at its sticky top — while it
  // still travels mid-viewport it just lights up, so it can never reach into
  // the progress rail's lane. A sticky element is pinned when its rect.top
  // equals its computed sticky `top`. v10 (2026-09-28): the test is an
  // EXACT match (±2px), not "top at or above the threshold" — the old
  // one-sided test kept past capsules "pinned" forever while the next block
  // pushed them out, so a deactivated capsule could never shorten again.
  // With the exact test the capsule only lengthens while truly stuck and
  // shrinks the moment the next day block pushes it off (user: "保持加长
  // 直到被自然顶掉才变短"). Toggling on the .day-block wrapper lets BOTH
  // the capsule and its scene sections react (spine alignment follows).
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const blocks = document.querySelectorAll<HTMLElement>(".day-block");
      let stickyTop = NaN;
      for (const block of Array.from(blocks)) {
        const cap = block.querySelector<HTMLElement>(".day-capsule");
        if (!cap) continue;
        if (Number.isNaN(stickyTop)) {
          stickyTop = parseFloat(getComputedStyle(cap).top) || 0;
        }
        const capTop = cap.getBoundingClientRect().top;
        block.classList.toggle("pinned", Math.abs(capTop - stickyTop) <= 2);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  // scenes grouped per day: the capsule is a sticky header spanning its whole
  // day block — it stays pinned under the trip progress bar until the next
  // day's block pushes it out (sticky's containing block = the day block)
  const dayGroups: { day: string; items: TravelScene[] }[] = [];
  for (const s of scenes) {
    const g = dayGroups[dayGroups.length - 1];
    if (g && g.day === s.day) g.items.push(s);
    else dayGroups.push({ day: s.day, items: [s] });
  }
  let prevEnd: string | null = null;
  let prevUnit: string | null = null;

  // v12 (2026-09-28 user request): night dividers between day groups render
  // at the END of the PREVIOUS group's block — visual order is unchanged
  // (night passes, then the next capsule arrives), but the previous day's
  // sticky capsule now keeps its containing block all through the night and
  // stays pinned until the next day's CAPSULE actually pushes it off. (With
  // the divider between the blocks, the previous block ended at the divider's
  // top and the capsule was pushed off while the night was still scrolling
  // past — "和下一个日期标题之间隔了一个night就被顶走".) nightAfter[i] is the
  // boundary BEFORE group i; a pre-pass mirrors the render pass's gap rules.
  const nightAfter: ({ from: string; to: string } | null)[] = [];
  {
    let pe: string | null = null;
    let pu: string | null = null;
    for (const g of dayGroups) {
      const first = g.items[0];
      const gapMs = pe !== null ? Date.parse(first.startTime) - Date.parse(pe) : 0;
      const isNight =
        pe !== null &&
        pu !== "title" &&
        pu !== "transit" && // the journey itself covers the night
        pu !== "day" && // a full-day chapter does not establish a bedtime
        first.unit !== "day" &&
        (gapMs > NIGHT_GAP_MS || (first.unit && gapMs > 1.5 * 3_600_000));
      nightAfter.push(
        isNight ? { from: pe!.slice(11, 16), to: first.startTime.slice(11, 16) } : null
      );
      for (const s of g.items) {
        pe = s.endTime;
        pu = s.unit ?? null;
      }
    }
  }

  return (
    <div className="story-pane" ref={scopeRef}>
      <TravelNav
        trip={trip}
        scenes={scenes}
        activeSceneId={activeSceneId}
        scopeRef={scopeRef}
        lang={lang}
      />
      {/* ---- trip overview ---- */}
      <section
        className="scene-section intro"
        data-scene-id="__intro__" data-log-section="__intro__"
        ref={(el) => registerSection("__intro__", el)}
      >
        <div className="intro-inner">
          <p className="kicker">Wanderlogue</p>
          <h1>{trip.title}</h1>
          <p className="intro-meta">
            {trip.start} → {trip.end}
          </p>
          <TravelLogFacts items={[
            { label: lang === "zh" ? "行程天数" : "Days", value: trip.days.length.toLocaleString() },
            { label: lang === "zh" ? "总里程" : "Distance", value: `${trip.stats.distanceKm.toLocaleString()} km` },
            { label: lang === "zh" ? "GPS 轨迹点" : "GPS points", value: trip.stats.points.toLocaleString() },
          ]} />
        </div>
        <TravelLogScrollCue lang={lang} />
      </section>

      {/* ---- scenes, one sticky-capsule block per day ---- */}
      {dayGroups.map((g, gi) => {
        const dayNo = g.items[0].dayNo ?? trip.days.findIndex((d) => d.date === g.day) + 1;
        const dayMeta = trip.days.find((d) => d.date === g.day);
        return (
          <Fragment key={g.day}>
            <div className="day-block">
              <div
              className={"day-capsule" + (activeDayNo === dayNo ? " on" : "")}
              data-day-no={dayNo}
              role="button"
              tabIndex={0}
              title="Jump to this day"
              onClick={() => jumpToDay(dayNo)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  jumpToDay(dayNo);
                }
              }}
            >
              <span className="dc-fill" aria-hidden="true" />
              <span className="dc-dot" aria-hidden="true" />
              <span className="dc-label">Day {dayNo}</span>
              <span className="dc-date">{dayMeta?.label ?? g.day}</span>
              {dayMeta && (
                <span className="dc-km">
                  {(dayMeta.flightM ?? 0) > 0 && <span className="dc-plane">✈</span>}
                  {(dayMeta.distanceM / 1000).toFixed(0)} km
                </span>
              )}
            </div>
            {g.items[0].dayTitle && <p className="day-heading">{g.items[0].dayTitle}</p>}
            {periodGroups(g.items).map(group => (
              <StoryPeriod key={group[0].id} id={group[0].period?.id}
                active={Boolean(group[0].period && group[0].period.id === activePeriod)}>
                {group.map(s => {
                  const i = g.items.indexOf(s);
                  // mid-day night divider only (i > 0): a day-boundary night gap
                  // renders at the END of the previous block (v12); prevEnd/
                  // prevUnit carry across day blocks
                  const gapMs = prevEnd !== null ? Date.parse(s.startTime) - Date.parse(prevEnd) : 0;
                  const nightGap =
                    i > 0 &&
                    prevUnit !== "title" &&
                    prevUnit !== "transit" && // the journey itself covers the night
                    gapMs > NIGHT_GAP_MS;
                  const nightFrom = prevEnd ? prevEnd.slice(11, 16) : "";
                  const nightTo = s.startTime.slice(11, 16);
                  prevEnd = s.endTime;
                  prevUnit = s.unit ?? null;
                  const continuation = Boolean(s.period && g.items[i - 1]?.period?.id === s.period.id);
                  const continues = Boolean(s.period && g.items[i + 1]?.period?.id === s.period.id);
                  const active = activeSceneId === s.id || Boolean(s.period && s.period.id === activePeriod);
                  return (
                    <div key={s.id}>
                      {nightGap && (
                        <div className="night-divider" aria-hidden="true">
                          <span className="night-moon">☾</span>
                          <span className="night-text">
                            Night · {nightFrom} → {nightTo} · asleep at the hotel
                          </span>
                        </div>
                      )}
                      <section
                        className={`scene-section${s.unit === "title" ? " unit-title" : s.unit === "transit" ? " unit-transit" : ""}${continuation ? " period-continuation" : ""}${continues ? " period-continues" : ""}${active ? " active" : ""}`}
                        data-scene-id={s.id} data-log-section={s.id}
                        data-period-id={s.period?.id}
                        ref={(el) => registerSection(s.id, el)}
                      >
                        {s.unit !== "title" && !continuation && (
                          <div className="scene-head">
                            <span className="scene-index" aria-hidden="true">
                              {String(sceneNumbers.get(s.id) ?? 0).padStart(2, "0")}
                            </span>
                            <SegmentChip segment={s.segment} />
                            {s.title && <h2>{s.title}</h2>}
                            <div className="scene-meta">
                              {timeRange(s)}
                              {s.gps && <> · {((s.period?.distanceM ?? s.gps.distanceM) / 1000).toFixed(1)} km traced</>}
                              {s.confidence.startsWith("inferred") && <span className="confidence">· time estimated</span>}
                            </div>
                          </div>
                        )}

                        {s.titleBody && (
                          <div className="scene-body day-body">
                            {s.titleBody.split("\n\n").map((p, j) => (
                              <p key={j}>{p}</p>
                            ))}
                          </div>
                        )}
                        {s.body ? (
                          <div className="scene-body">
                            {s.body.split("\n\n").map((p, j) => (
                              <p key={j}>{p}</p>
                            ))}
                          </div>
                        ) : s.unit ? null : s.segment === "transit" ? (
                          <p className="scene-note">Transit — the route is moving; the journal picks up at the next stop.</p>
                        ) : (
                          <p className="scene-note">Continuing the day — the journal entry is shown at the first scene of the day.</p>
                        )}

                        {s.attractions.map((a) => (
                          <article key={a.name} className="attraction">
                            <h3>
                              {a.name}
                              {a.visited === false && <span className="not-visited">planned only</span>}
                            </h3>
                            {a.match === "unresolved" && (
                              <p className="match-warning">place not matched to journal — needs manual mapping</p>
                            )}
                            {a.excerpt && <p className="excerpt">{a.excerpt}</p>}
                          </article>
                        ))}

                        {!s.gps && (
                          <p className="match-warning">no GPS coverage in this time window</p>
                        )}
                      </section>
                    </div>
                  );
                })}
              </StoryPeriod>
            ))}
            {/* v12.1 (2026-09-28 user report — "衔接关系还是没有改好"): the
                boundary divider must live INSIDE the .day-block, not after it.
                The sticky capsule's constraint rectangle is the day-block, so
                a divider placed after the block leaves the previous capsule
                pushed off BEFORE the night even scrolls (exactly the reported
                "隔了一个night就被顶走"). As the block's last child, the
                capsule stays pinned through the whole night and is only
                pushed off when the next day's capsule arrives. Visual order
                is unchanged: last scene → night → next capsule. */}
            {nightAfter[gi + 1] && (
              <div className="night-divider" aria-hidden="true">
                <span className="night-moon">☾</span>
                <span className="night-text">
                  Night · {nightAfter[gi + 1]!.from} → {nightAfter[gi + 1]!.to} · asleep at the hotel
                </span>
              </div>
            )}
            </div>
          </Fragment>
        );
      })}

      {/* v12 (2026-09-28 user request): the "End of the log..." gray footer
          is gone — its stats duplicated the finale line and the divider sat
          awkwardly far above the finale. The data-source note survives as a
          small caption inside the finale block. */}
      {/* scroll room so the band line can reach the final anchor (trip end) */}
      <div className="end-spacer" aria-hidden="true" />
      {/* ---- finale: the camera pulls back to the whole unfaded route ---- */}
      <section
        className={`scene-section finale${activeSceneId === "__finale__" ? " active" : ""}`}
        data-scene-id="__finale__" data-log-section="__finale__"
        ref={(el) => registerSection("__finale__", el)}
      >
        <p className="kicker">Finale</p>
        <h2 className="finale-title">{ending?.title ?? "完结撒花 🎉"}</h2>
        <p className="finale-line">
          {trip.days.length} days · {trip.stats.distanceKm.toLocaleString()} km ·{" "}
          {trip.stats.points.toLocaleString()} GPS points logged. </p>
        {ending ? <div className="scene-body">
          {ending.body.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div> : <p className="finale-hint">感谢阅读 ~ See you on the next trip!</p>}

      </section>

    </div>
  );
}

export default memo(TravelStory);
