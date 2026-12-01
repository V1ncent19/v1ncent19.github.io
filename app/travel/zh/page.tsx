import type { Metadata } from "next";
import { SectionMark } from "@/components/layout/section-mark";
import { HubHoverLink } from "@/components/travel/hub-hover-link";
import { PlaygroundIntro } from "@/components/travel/playground-intro";
import { GalleryView, type GalleryStoryTile } from "@/components/gallery/gallery-view";
import { getGalleryItems, getTravel } from "@/lib/content";
import { blogPostPath, getBlogPosts } from "@/lib/blog";
import { getTripCards, tripFacts, tripPostedAt } from "@/lib/travel/trips";
import { TranslationNotice } from "@/components/translation-notice";
import { copy } from "@/lib/i18n";
import { pick } from "@/lib/localized";

export const metadata: Metadata = {
  title: "旅行志",
  description:
    "可拖拽的足迹地球就在标题旁——其下是混排瀑布流：精选互动游记与精选照片按同一套日期规则排列。",
};

/* The Paris cuisine blog post surfaced as a story tile (image-less, so no
   cover needed — the tile is typographic). */
const PARIS_SLUG = "fr2024-cuisine";

/**
 * /travel/zh — 中文版 hub（2026-09-25 v3，与 EN 页同构）：地球放在页头标题
 * 右侧（不单开 § 足迹小节——打开即见地球与瀑布流两个主元素），清单以折叠
 * 图例行收在页头下方（TravelBoard hideGlobe 模式）；纯排版游记文字卡与
 * 照片墙共用精选/日期排序及 /gallery/zh 的交互。Trip 正文目前是
 * 双语混合原始数据，中文卡链到 /travel/zh/<id>（同一 TravelLog）。
 */
export default function TravelZhPage() {
  const galleryItems = getGalleryItems();
  const travel = getTravel();

  const storyTiles: GalleryStoryTile[] = getTripCards().map((trip) => ({
    id: `story-trip-${trip.id}`,
    href: `/travel/zh/${trip.id}`,
    travelLog: true,
    /* 发布日期 = 返程日（2026-10-25）：游记要等行程完整结束才会写，
       所以 tile 按返程日参与时间序编号与排序（见下方排序）。 */
    date: tripPostedAt(trip),
    title: trip.title.zh,
    /* v2（2026-09-26）：只保留基本 metainfo——摘要小字删除（用户要求）；
       hover 圆形 reveal 封面对齐首页 gateway 卡。
       描述和统计按巡礼、徒步或多日行程分别配置，阅读 CTA 共用。 */
    meta: pick(trip.cardMeta, "zh") || "互动地图游记",
    tags: trip.stops?.zh,
    /* 与 Blog 索引卡共用同一份统计行（lib/travel/trips，2026-10-17）。 */
    facts: tripFacts(trip, "zh"),
    cta: copy.zh.blog.readTravel,
    badge: trip.beta ? "Beta" : undefined,
    cover: trip.cover,
    coverPos: trip.coverPos,
    /* 真正的 pinned 高于精选带；当前游记均只使用 featured。 */
    pinned: trip.pinned ?? false,
    /* 旅行日志与 featured 照片进入同一条按日期排序的精选带。 */
    featured: trip.featured ?? true,
    showPinnedBadge: trip.showPinnedBadge ?? false,
  }));

  const paris = getBlogPosts().find((p) => p.slug === PARIS_SLUG);
  if (paris) {
    storyTiles.push({
      id: "story-paris-cuisine",
      href: blogPostPath(paris),
      title: paris.title,
      meta: "博客",
      tags: ["巴黎", "美食"],
      /* 显示用餐日期（用户指定的锚点），非发文日期——卡片在下方时间线里
         就落在 2024-03-20 处。卢浮宫日落缩略图作 hover 封面（2026-09-26）。 */
      facts: ["2024.03.20"],
      /* 三张故事卡统一 CTA 文案（2026-10-17 用户要求）。 */
      cta: copy.zh.blog.readTravel,
      cover: "/assets/photos/gallery/thumb/img-0462.webp",
      /* 非精选：按日期并入普通照片时间线。 */
      date: "2024-03-20",
    });
  }

  /* 编号按时间序跨全部游记 tile 统一分配（2026-09-26 用户要求）：按锚点
     日期排序后发 01、02……——巴黎食记（2024-03）为 01，伊比利亚志
     （2025-12）为 02。 */
  const numbered = storyTiles
    .slice()
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  numbered.forEach((t, i) => {
    t.index = String(i + 1).padStart(2, "0");
  });
  /* 最新一篇游记在编号旁挂标签 cell（2026-09-26 用户要求）。 */
  const latestTile = numbered[numbered.length - 1];
  if (latestTile) latestTile.latest = copy.zh.travel.latestBadge;

  return (
    <>
      {/* 机翻草稿声明（人工重写本页后删除这一行 + 上面的 import） */}
      <TranslationNotice href="/travel" />
      <section className="shell pb-24">
      <div className="mx-auto max-w-5xl">
        {/* ---- 页头：标题与导语在左，可拖拽地球在右（打开即见两个主元素）。
            移动端：地球落到标题下方居中。 ---- */}
        <header className="pb-10 pt-2 sm:pt-4">
          {/* v12.1（2026-09-28）：网格 + 地球 + 清单整体移入 HubHoverLink
              （client），地球与清单行共享同一 hover 状态——恢复双向联动。
              仅标题与导语保留在服务端渲染。items-start（2026-09-26）：地球
              顶部与 h1 对齐锚定——展开下方清单时地球垂直位置不动（用户要求
              绝对位置）；pb-10 与全站 PageHeader 节奏一致。 */}
          <HubHoverLink lang="zh" travel={travel}>
            <h1 className="flex items-center gap-3 text-balance text-4xl tracking-tight sm:text-5xl">
              <SectionMark id="travel" size="1.5rem" />
              <span>旅行志</span>
            </h1>
            {/* 宽度锚点：以导语字号（1.05rem）下的 62ch 定宽，标题下的小字
                与两列足迹清单共用同一宽度，整体右侧放地球（2026-09-26）。 */}
            <div className="mt-4 max-w-[62ch] text-[1.05rem]">
              <p className="leading-relaxed text-muted">
                去过的地方的地图，还有路上的故事：可以跟着滚动生长的 GPS
                互动游记、偶尔写写的食记，以及精选照片墙。
              </p>
            </div>
          </HubHoverLink>
        </header>

        <PlaygroundIntro lang="zh" />

        {/* ---- 游记与照片：文字卡与照片共用精选/日期排序和画廊交互。 ---- */}
        <section className="mt-12" aria-label="游记与照片">
          <div className="mb-6 border-b border-line pb-3">
            <h2 className="flex scroll-mt-28 items-center gap-3.5 text-2xl font-semibold tracking-tight">
              <SectionMark id="stories-and-frames" />
              游记与照片
            </h2>
            <p className="mt-3 max-w-[62ch] leading-relaxed text-muted">
              精选旅行志与精选照片按同一套日期规则排列；食记也按日期落进照片流。每一张照片都能点开背后的故事、坐标与原图下载。
            </p>
          </div>
          <GalleryView
            lang="zh"
            items={galleryItems}
            storyTiles={storyTiles}
            embedded
          />
        </section>

        {/* 「更多旅行内容」入口已删（2026-09-28 用户）：完整影集体验已在
            上方「游记与照片」流内，独立 /gallery 页面一并移除。 */}
      </div>
    </section>
    </>
  );
}
