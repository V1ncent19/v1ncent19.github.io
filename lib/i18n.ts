/**
 * UI copy for the two site languages. English is the default interface;
 * Chinese pages live under nested /zh routes. Author content (About bodies,
 * Project markdown) carries its own translations; this module only covers
 * shell / component chrome that the layout renders.
 */
import type { CvSectionId } from "@/content/cv/entries";
import type { BlogCategory } from "@/lib/blog";
import type { ProjectStatus, ProjectType } from "@/lib/content";

import type { Lang } from "@/lib/localized";
/* `Lang` lives in lib/localized.ts together with the `pick()` resolver — the
   interface language and the content fallback rule are the same decision, and
   splitting them is what let the two drift apart. Re-exported here so the
   ~30 existing `import { copy, type Lang } from "@/lib/i18n"` call sites stay
   untouched. */
export type { Lang };

export interface Copy {
  /** Chrome that is not tied to one section. */
  common: {
    /** "Read" CTA on the project cards inside the CV page. */
    read: string;
    /** "PDF" micro-label before the file size. */
    pdf: string;
    /** "SECT" micro-label before a section number. */
    sect: string;
  };
  about: {
    title: string;
    factsTitle: string;
    factsLead: string;
    factsSealed: string;
    factsOpened: string;
    factsDiscovered: string;
    /** Heading of the standalone travel-log § section (TravelSection). */
    travelSectionTitle: string;
    travelVisited: string;
    travelWishlist: string;
    travelEmpty: string;
    timelineEmpty: string;
    /** General Information block (GeneralInfo): section title + row labels. */
    generalTitle: string;
    generalName: string;
    generalLangs: string;
    generalHome: string;
    /** Travel-board compact list expand/collapse ("{n}" = hidden count). */
    travelShowMore: string;
    travelShowLess: string;
  };
  travel: {
    /** Latest-post badge cell beside the tile index on the travel hub. */
    latestBadge: string;
    flightly: {
      mapLabel: string;
      airportUnknown: string;
      travelHistory: string;
      noConnections: string;
      yearFilter: string;
      yearInstructions: string;
      before2019: string;
      unknownYear: string;
      instructions: string;
      zoomIn: string;
      zoomOut: string;
      reset: string;
    };
  };
  cv: {
    title: string;
    lead: string;
    download: string;
    nameHeading: string;
    facts: string;
    pdfFootnote: string;
  };
  cvSection: Record<CvSectionId, string>;
  cvFolio: {
    eyebrow: string;
    profile: string;
    contact: string;
    from: string;
    now: string;
    route: string;
    interests: string;
    interestsLead: string;
    honors: string;
    publications: string;
    artifacts: string;
    edition: string;
  };
  project: {
    title: string;
    lead: string;
    allProjects: string;
    openPdf: string;
    updatedAt: string;
    status: Record<ProjectStatus, string>;
    type: Record<ProjectType, string>;
  };
  blog: {
    eyebrow: string;
    title: string;
    lead: string;
    statPosts: string;
    statCategories: string;
    statLatest: string;
    allLabel: string;
    search: string;
    /** Template with {shown} and {total} placeholders. */
    resultsTemplate: string;
    newest: string;
    oldest: string;
    /** Sort-key chip labels (direction reuses newest/oldest or A→Z/Z→A). */
    sortDate: string;
    sortTitle: string;
    minRead: string;
    /** CTA verb on a card that links to a travel log instead of a post. */
    readTravel: string;
    /** Back-link label from a post page to the blog index. */
    allPosts: string;
    category: Record<BlogCategory, string>;
    lang: { zh: string; en: string; mix: string };
    empty: string;
  };
  gallery: {
    title: string;
    lead: string;
    statLabel: string;
    filterLabel: string;
    byDate: string;
    byPlace: string;
    shuffle: string;
    /** Label for the curated (精选集 / featured) chip in the sort strip. It
     *  PINS featured frames to the front rather than filtering them
     *  (2026-10-25) — the wall still shows every photo. */
    featured: string;
    /** Empty-state note shown when the gallery has no photos at all. */
    featuredEmpty: string;
    /** Label for the column-count control at the right of the sort strip. */
    columns: string;
    /** Accessible label for the sort-direction toggle button. */
    sortDir: string;
    /** Direction labels for the date key (place uses neutral A→Z / Z→A). */
    dirNew: string;
    dirOld: string;
    /** Colophon / storage note at the bottom of the page. */
    note: string;
    /** Lightbox download for the displayed large WebP. */
    downloadImage: string;
    /** Visible + a11y label for closing the lightbox. */
    close: string;
    /** Prev / next photo buttons in the lightbox. */
    prevPhoto: string;
    nextPhoto: string;
  };
  home: {
    roleNote: string;
    intro: string;
    explore: string;
    current: string;
    resume: string;
    email: string;
  };
  /** Mobile FAB navigation chrome (site-header). */
  nav: {
    /** Accessible labels for the floating action button + panel. */
    menuOpen: string;
    menuClose: string;
    menuLabel: string;
  };
  /** Guestbook page (/guestbook, /guestbook/zh) — nav item, no gateway card.
   *  Single giscus stream described as messages & bug reports (2026-09-06). */
  guestbook: {
    eyebrow: string;
    title: string;
    lead: string;
  };
  placeholder: {
    label: string;
    note: string;
  };
}

export const copy: Record<Lang, Copy> = {
  en: {
    common: {
      read: "Read",
      pdf: "PDF",
      sect: "SECT",
    },
    about: {
      title: "About",
      factsTitle: "More random things",
      factsLead: "Sealed by default — break a stamp to unfold a whole category at once.",
      factsSealed: "Sealed — click to break",
      factsOpened: "Unsealed",
      factsDiscovered: "Discovered",
      travelSectionTitle: "Travel log",
      travelVisited: "Stops visited",
      travelWishlist: "On the wishlist",
      travelEmpty: "Checklist in progress — stops being unlocked one by one.",
      timelineEmpty: "Timeline in progress.",
      generalTitle: "General Information",
      generalName: "Full Name",
      generalLangs: "Languages",
      generalHome: "Hometown",
      travelShowMore: "Show more ({n})",
      travelShowLess: "Show less",
    },
    travel: {
      latestBadge: "Latest",
      flightly: {
        mapLabel: "My flight routes",
        airportUnknown: "Airport to confirm",
        travelHistory: "Travel history",
        noConnections: "No connected places recorded yet.",
        yearFilter: "Filter by year",
        yearInstructions: "All years are selected initially. Click a year or drag across a continuous range. On touchscreens, long-press before dragging; ordinary swipes scroll the choices. Use Shift with arrow keys, Home or End to extend a range, or Escape to select all years again.",
        before2019: "Pre-19",
        unknownYear: "Unknown",
        instructions: "Hover an airport or nearby airport group to see each airport's own travel history; click or press Enter to keep the panel open. Each column scrolls independently; on a narrow screen, swipe sideways between airport columns. Drag the map horizontally to circle the world; hold Ctrl and scroll to zoom at the pointer. With the map focused, use + or − to zoom, arrow keys to move, and 0 to reset. Tab to the routes, then use arrow keys to explore airports and routes, Enter to select, and Escape to clear.",
        zoomIn: "Zoom in",
        zoomOut: "Zoom out",
        reset: "Reset map",
      },
    },
    cv: {
      title: "Curriculum Vitæ",
      lead: "A web version of my academic record. Please refer to the downloadable PDF for the formal, most up-to-date CV.",
      download: "Download CV (PDF)",
      nameHeading: "At a glance",
      facts: "Education",
      pdfFootnote: "The PDF includes full publication/reference lists not repeated on this page.",
    },
    cvSection: {
      education: "Education",
      research: "Research Experience",
      activities: "Activities & Awards",
    },
    cvFolio: {
      eyebrow: "Academic record",
      profile: "Profile",
      contact: "Contact",
      from: "From",
      now: "Now",
      route: "Route",
      interests: "Interests",
      interestsLead:
        "Statistical theory under heavy tails and shape constraints — robust, minimax, and distribution-free methods in high dimensions.",
      honors: "Honors & awards",
      publications: "Publications",
      artifacts: "Notes & works",
      edition:
        "Web edition of the academic record — the formal, most current version is the downloadable PDF.",
    },
    project: {
      title: "Project",
      lead: "Long-running notes and projects.",
      allProjects: "All projects",
      openPdf: "Open PDF",
      updatedAt: "Updated",
      status: {
        active: "In progress",
        completed: "Completed",
        paused: "On hold",
        archived: "Archived",
      },
      type: {
        note: "Note",
        tool: "Tool",
        paper: "Paper",
        demo: "Work",
      },
    },
    blog: {
      eyebrow: "Essays · notes · recipes",
      title: "Blog",
      lead: "Study notes and half-formed ideas alongside recipes and the occasional Wanderlogue. Posts are indexed here in the language they were written in.",
      statPosts: "Posts",
      statCategories: "Categories",
      statLatest: "Latest",
      allLabel: "All",
      search: "Search posts — statistics, travel, recipes…",
      resultsTemplate: "Showing {shown} of {total} posts",
      newest: "Newest first",
      oldest: "Oldest first",
      sortDate: "By date",
      sortTitle: "By title",
      minRead: "min read",
      readTravel: "Read the Wanderlogue",
      allPosts: "All posts",
      category: {
        knowledge: "Mathematics & Statistics",
        cuisine: "Cuisine",
        documentation: "Documentation",
        travel: "Wanderlogues",
      },
      lang: { zh: "中文", en: "English", mix: "中文 / English" },
      empty: "Nothing matches that search — try another keyword or clear the filters.",
    },
    gallery: {
      title: "Gallery",
      lead: "Photographs taken on trips and in the field. Click on the images to view details; use the `Featured` filter to see curated picks. ",
      statLabel: "Photographs",
      filterLabel: "Sort",
      byDate: "By date",
      byPlace: "By place",
      shuffle: "Shuffle",
      featured: "Featured",
      featuredEmpty: "No photos here yet — drop originals in and run npm run gallery:gen.",
      columns: "Columns",
      sortDir: "Toggle sort direction",
      dirNew: "Newest first",
      dirOld: "Oldest first",
      note: "The images here are compressed WebP generated from full-resolution originals that stay off GitHub. Open a photo to download the larger image shown in the lightbox.",
      downloadImage: "Download image",
      close: "Close",
      prevPhoto: "Previous photo",
      nextPhoto: "Next photo",
    },
    home: {
      roleNote: "",
      intro: "I am a Ph.D. student in Statistics at Northwestern University, and previously did my B.S. in Mathematics and Physics at Tsinghua University (minor in Statistics). My taste runs toward the theory of statistics and machine learning. This site holds a mix of formats — a personal blog, long-running study notes, and occasional photographs — depending on how much of each idea survives contact with reality.",
      explore: "Explore the site",
      current: "Currently",
      resume: "See CV",
      email: "Email",
    },
    nav: {
      menuOpen: "Open navigation",
      menuClose: "Close navigation",
      menuLabel: "Site sections",
    },
    guestbook: {
      eyebrow: "Messages & bug reports",
      title: "Guestbook",
      lead: "Shared board for everything - Come say hi / ask questions / report bugs / express anything!",
    },
    placeholder: {
      label: "Under construction",
      note: "This section is being migrated as part of the site rebuild; content lands in a later phase.",
    },
  },

  zh: {
    common: {
      read: "阅读",
      pdf: "PDF",
      sect: "SECT",
    },
    about: {
      title: "关于",
      factsTitle: "不正经爱好 & more random things",
      factsLead: "点击信封拆封",
      factsSealed: "已封存——点击拆封",
      factsOpened: "已拆封",
      factsDiscovered: "已拆开",
      travelSectionTitle: "旅行足迹",
      travelVisited: "已解锁地点",
      travelWishlist: "待解锁心愿",
      travelEmpty: "清单整理中——目的地正在逐个解锁。",
      timelineEmpty: "时间轴整理中。",
      generalTitle: "基本信息",
      generalName: "姓名",
      generalLangs: "语言",
      generalHome: "家乡",
      travelShowMore: "展示更多（{n}）",
      travelShowLess: "收起",
    },
    travel: {
      latestBadge: "最新",
      flightly: {
        mapLabel: "我的飞行航线",
        airportUnknown: "机场待确认",
        travelHistory: "旅行记录",
        noConnections: "暂无已记录的关联地点。",
        yearFilter: "年份筛选",
        yearInstructions: "默认选中全部年份。点击年份单选，按住拖动选择连续区间；手机长按后拖选，普通横滑滚动选项。按 Shift 加左右方向键、Home 或 End 可扩展范围，Escape 恢复全选；也可拖选覆盖整条年份来恢复全部。",
        before2019: "19 前",
        unknownYear: "年份未知",
        instructions: "悬停机场或相邻机场组，分栏查看各机场独立的旅行记录；点击或按 Enter 固定弹窗。每栏可独立上下滚动，窄屏可左右滑动查看机场栏。水平拖动地图可循环浏览世界；按住 Ctrl 滚动滚轮，围绕鼠标位置缩放。地图获得焦点时，按 + 或 − 缩放、方向键移动、0 复位。Tab 进入航线后，可用方向键浏览机场和航线、Enter 选择、Escape 清除。",
        zoomIn: "放大",
        zoomOut: "缩小",
        reset: "地图复位",
      },
    },
    cv: {
      title: "经历",
      lead: "学术履历的网页版。正式且最新的 CV 请以 PDF 为准。",
      download: "下载 CV（PDF）",
      nameHeading: "概况",
      facts: "教育经历",
      pdfFootnote: "PDF 中包含本页未重复列出的完整论文/引用列表。",
    },
    cvSection: {
      education: "教育",
      research: "研究经历",
      activities: "活动与获奖",
    },
    cvFolio: {
      eyebrow: "学术履历",
      profile: "资料",
      contact: "联系",
      from: "来自",
      now: "现在",
      route: "路线",
      interests: "研究兴趣",
      interestsLead: "重尾与形状约束下的统计理论——高维中的稳健、极小极大与无分布方法。",
      honors: "获奖与荣誉",
      publications: "发表论文",
      artifacts: "笔记与作品",
      edition: "学术履历网页版——正式且最新的完整记录以 PDF 为准。",
    },
    project: {
      title: "项目",
      lead: "长期笔记与项目。",
      allProjects: "全部项目",
      openPdf: "打开 PDF",
      updatedAt: "更新于",
      status: {
        active: "进行中",
        completed: "已完成",
        paused: "暂缓",
        archived: "归档",
      },
      type: {
        note: "笔记",
        tool: "工具",
        paper: "论文",
        demo: "作品",
      },
    },
    blog: {
      eyebrow: "随笔 · 笔记 · 菜谱",
      title: "博客",
      lead: "读书笔记与尚未成型的小想法，也有菜谱和零星游记。帖子按写作时的语言收录在此。",
      statPosts: "篇笔记",
      statCategories: "类主题",
      statLatest: "最近更新",
      allLabel: "全部",
      search: "搜索笔记——统计、物理、美食……",
      resultsTemplate: "显示 {shown} 篇，共 {total} 篇",
      newest: "最新优先",
      oldest: "最早优先",
      sortDate: "按时间",
      sortTitle: "按标题",
      minRead: "分钟",
      readTravel: "阅读碎碎念",
      allPosts: "全部文章",
      category: {
        knowledge: "数学与统计",
        cuisine: "料理",
        documentation: "文档·资料",
        travel: "旅行志",
      },
      lang: { zh: "中文", en: "英文", mix: "中英" },
      empty: "没有匹配的笔记——换个关键词或清除筛选试试。",
    },
    gallery: {
      title: "影集",
      lead: "hint：点击图片可查看细节，点选“精选集”可改变 filter",
      statLabel: "照片",
      filterLabel: "排序",
      byDate: "按时间",
      byPlace: "按地点",
      shuffle: "随机",
      featured: "精选集",
      featuredEmpty: "这里还没有照片——把原图放进来并运行 npm run gallery:gen 即可。",
      columns: "列数",
      sortDir: "切换正逆序",
      dirNew: "从新到旧",
      dirOld: "从旧到新",
      note: "网页上的图片是由全分辨率原图生成的压缩 WebP，原图不存入 GitHub。点开照片后可下载灯箱中展示的较清晰版本。",
      downloadImage: "下载图片",
      close: "关闭",
      prevPhoto: "上一张",
      nextPhoto: "下一张",
    },
    home: {
      roleNote: "",
      intro: "我是美国西北大学统计学博士生，本科毕业于清华大学物理系（数学与物理专业，辅修统计学）。兴趣偏向统计与机器学习的理论。这个站点按内容的“存活状态”分成几种形式——个人博客、长期更新的学习笔记、以及偶尔的照片。",
      explore: "浏览站点",
      current: "目前",
      resume: "查看简历",
      email: "邮件",
    },
    nav: {
      menuOpen: "打开导航菜单",
      menuClose: "关闭导航菜单",
      menuLabel: "站点板块",
    },
    guestbook: {
      eyebrow: "留言 & Bug 反馈",
      title: "留言板",
      lead: "一块共享的留言板——问候、闲谈、bug 反馈都写在这里。评论由 giscus 提供，数据存在 GitHub Discussions 上，用 GitHub 账号登录即可发言。发现了哪里坏掉了？写上页面和你的预期即可，不用讲究格式。",
    },
    placeholder: {
      label: "建设中",
      note: "本栏目随站点重建逐步迁移，内容将在后续阶段上线。",
    },
  },
};

/** "2024-09-20" → "Sep 2024" (en) / "2024 年 9 月" (zh). Graceful for odd input. */
export function formatMonth(date: string, lang: Lang): string {
  const parts = date.split("-").map(Number);
  if (parts.length < 2 || !parts[0] || !parts[1]) return date;
  if (lang === "zh") return `${parts[0]} 年 ${parts[1]} 月`;
  const label = new Date(parts[0], parts[1] - 1, 1).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "short" },
  );
  return label;
}
