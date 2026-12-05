# 日本见学类景点测评：内容与资料

日本见学记录帖的正式页面 ID 为 `japan-kengaku`，本批合入 `main` 发布中英文页面及 Travel 卡片；`japan-tour` 同步保留，供异机继续编辑。人工内容放在本目录，照片放 `public/`，编译派生数据放 `generated/`。

## 文件

| 文件 | 编辑内容 |
|---|---|
| `card.json` | 中英文公开标题与简介、Travel 卡片封面、帖子日期及摘要统计。 |
| `index.json` | 作者原始引言、测评形式、大章节及其中地点的顺序、区域镜头范围。 |
| `places.json` | 地点主数据：日文正式名、来源大纲名称、已访／想去、候选标记、主题、地址、坐标、参观项目、官方链接、来源与核对日期，以及待写的个人测评。 |
| `hangar-articles.json` | 作者见学正文（沿用原文件名）：12 个已访场所、机库共同段落、五组新旧对照及照片位置。 |
| `RESEARCH.md` | 给作者阅读的核对表、官方网址、混淆项及待确认事项；与地点主数据共同维护。 |

## 常用编辑

- 原文引言：`index.json` → `intro`。保留作者用词。
- 公开标题、简介及卡片：`card.json`。页面标题直接复用卡片，不另写一份。`index.json.title` 保留最初大纲名。
- 大章节与排序：`index.json` → `regions`，数组顺序即大章节顺序；各章 `placeIds` 保存地点顺序。地点只归一个正文大章，在章内按 `visitStatus` 自动分为 Visited／To visit，不因排序更改稳定 ID 或地图坐标。
- 区域地图：`regions[].mapBounds` 可补充最小视野范围；`mapIncludes` 可引用其他大章并合入地图范围。首都圈广域用 `mapIncludes: ["tokyo-yokohama"]` 包含核心圈，不复制其正文。后续增加区域只需增加一项并分配地点 ID，所有地点须且仅须出现一次；构建会检查漏项、重复及循环引用。
- 一句短评：某条地点的 `review.shortReview`。
- 长正文：`hangar-articles.json` → `articles[].sections[].blocks`。普通段落只改 `text`，保留 `id`；其中 `【0】` 至 `【4】` 是对照按钮的位置，须与 `comparisons` 的两个 `paragraphId` 对应。浮层直接读取另一段正文，不另存一份摘录。新增其他长评沿用同一结构。
- 总推荐等级：`review.overallRecommendation`。保留作者的夯、顶级、半步顶级、人上人、NPC 及条件式评价；未访问或尚未评价时保留 null，不擅自换算星级。
- 到访记录：`review.visits`，按到访日期、课程 ID、当时的预约经历分条记录；已确认四处实际项目，未知日期保持 null，不覆盖现行官方规则。
- 参观／预约说明：`programs`，一个场所可以有多个项目。`official.bookingGuideUrl` 是作者指定的正文入口，面向海外读者优先英文说明；`official.reservationUrl` 仅在存在经核实的稳定预约入口时填写。
- 从模糊主题选定的 5 个场所用 `selectionStatus: selected`；仍属于想去清单，不代表已写测评。另 6 个旧候选保留在 `archive/`，不加入活动地点或地图。

## 数据边界与精度

`visitStatus` 记录作者经历，不能用来推断当前开放状态；`official.currentSeatAvailability` 保持 null，本文件不提供实时余位。

地图坐标采用兼容 WGS84 的经纬度，**数组顺序为 `[经度, 纬度]`**。每条含来源及精度说明。地址搜索有时只返回街区、宫苑或厂区中心，不能当作精确访客入口。设施级位置也未必等于接待门口；精度、区域图／近景图适用性和入口核对分开记录。保留 GSI 与 OpenStreetMap 来源，使用相关数据时附上对应署名。

`official.reservationUrl: null` 表示没有已核实的稳定直达网址，**不表示不需要预约**。预约方式由具体 `programs[].bookingMode` 决定；没有提前预约的项目也应提供官方参观说明，不造一个预约按钮。

同一地点的当前规则与作者当时体验分开维护，官方规则标 `checkedAt`。更新期限、价格、语言或适用人群时重新核对官方说明，不能把其他分厂或其他课程的规则直接复制过来。

页面入口为 `/travel/japan-kengaku/` 与 `/travel/zh/japan-kengaku/`。`card.json` 通过现有目录发现逻辑注册 Travel 卡片，并沿用 Blog／首页的公共旅行索引。悬浮封面复用 Gallery 的 `img-2933`（Tokyo, Japan · Haneda Airport），日期为 `2025-06-19`，作者指定为首次见学时间。`start` 与 `end` 均取该日期，仅作为索引锚点；正文没有连续行程，卡片使用 `cardFacts` 的已访／想去统计，不显示零距离或轨迹数。地点数量变化时同步更新卡片摘要。资料缓存与核对中间文件留在忽略的 `output/japan-tour/`，不会进入发布资产。2026-12-05 经作者确认纳入 main 发布，japan-tour 同步该版。

## 作者选定的链接与项目

`index.json` 的 `editorial.bookingLinkPreference` 记录海外／英文入口优先规则。`official.displayGuideOnly` 为 true 时只贴指定说明页，不展示备用预约深链。预约页语言和实际导览语言分开记录，不能互相推断。

`articleProgramId` 指向本帖对应的参观项目；已访项目在 `review.visits` 中用 `source: author` 保存，日期未知则为 null。`guidedComponents` 可表示完整版中只有一部分带导览。官方的当前维护／整修提示放在 `official.notices`，作者提供的网络访问提示放 `accessNotes`。

[未选研究归档](archive/unselected-places-2026-12-03.json) 保留历史资料；正式地图仅消费 `places.json` 的活动条目，不递归扫描归档。

## 页面实现

本帖是记录帖，复用 `TravelLogPage`、`TravelLogShell`、`ChapterNavigation`、开屏等待、返回、主题工具栏及移动端分屏。`places` 是不带旅行日期的地点记录类型，不编造日程或 GPS 路线。

- 服务端适配：`lib/travel/log/definitions/japan-kengaku.ts`。仅投影页面必需字段，归档、核对账本、定位诊断不进入浏览器。
- 页面组件：`PlaceRecordLog.tsx`、`PlaceRecordMap.tsx`、`PlaceRecordStory.tsx`；样式 `app/travel-place-records.css`。
- 长正文组件 `PlaceRecordArticle.tsx`：两次 JAL 经历按 2026 升级后／2025 升级前排列。五组对照可悬浮、聚焦或轻触查看，浮层可移入、关闭或明确跳至对应段落；预览不滚动也不触发地图变焦。Tab 可进入浮层按钮，Escape 关闭并还焦。共享介绍、比较与预约段落只存一份，同时高亮两处机库；地点数量和区域镜头不变。
- 正文激活条按独立的当前章节 ID 显示；共享段落可以对应相同的两个地点，却仍各有自己的激活条。阅读到对比／预约时只激活当前正文块，地图继续高亮两处机库。
- 正文依次为东京—横滨核心圈（18 处）、首都圈广域（12 处）、京阪（2 处），各章内再分 Visited／To visit；空分组不显示。三鹰归核心圈；广域也收纳清单中的白州与御殿场。每个场所一个稳定正文锚点，目录导航按大章组织。
- 地图保留全部 32 个标点，不按区域或已访状态筛除。进入大章时平滑切换到其范围，同一大章内阅读或点选地点不重新缩放；返回引言则显示全体概览。“全部地点”仍可手动展开。
- 地图标点与目录都通过公共跳转定位正文。跨章跳转时临时锁定目标地区，避免正文平滑滚动经过的中间大章触发多次缩放；滚动结束或用户主动操作后恢复阅读跟随。镜头采用直接缓动，不增加中间回拉。
- 去过用实心圆，想去用空心圆；图例与章节保留文字状态。空推荐等级及未写短评不显示，也不替作者补写感受。
- 官方链接使用作者指定的 `bookingGuideUrl`，新标签页打开；原始引言和短评只处理中文与英文／数字间的排版空格。

## 验证

先完成静态构建，再运行 `node scripts/check-japan-kengaku-browser.mjs`。沿用本站浏览器验收方式，通过 `PLAYWRIGHT_MODULE` 指定本机 Playwright 模块、`CHROME_PATH` 指定浏览器；它们不成为网站依赖。回归覆盖桌面／手机、区域范围包含、章内稳定镜头、跨章跳转及标点常驻，截图写入忽略的 `output/japan-kengaku/`。

## 2026-12-04 全文修订导入

作者的新稿已覆盖机库措辞并补齐其余已访场所，12 处均有正文；保留原三大区域及 Visited／To visit、32 个地图标点和此前选定的官方预约入口。JAL 五组 2025／2026 双向对照及五张 WebP 沿用，未提供的小厅照片和方括号编辑说明不进入页面。

赤坂离宫与京都迎宾馆合评的原文只保存在 `state-guest-houses` 的段落中；京都条目使用 `reference.paragraphId` 引用。两处均可直接阅读，段落锚点不重复，各章继续聚焦自己的区域及标点，预约链接各自保留。新增引用必须指向实际 paragraph，构建期会校验。

已填 10 处作者给定的推荐等级；小津和纸、东京证交所未评级，保持 null。证交所实际到访语言按新稿记录为日语。只修明确笔误与混排空格，保留苯人、霓虹、吸走等个人表达；“内务省”依官方资料更正为“内阁府”（[官方机构说明](https://www8.cao.go.jp/hyouka/yuushikisha-44/hosoku2.pdf)）。各段预约时间保留为作者经验，现行安排继续查官方入口。

五种源云明体子集重新编译。`python scripts/check-japan-kengaku-fonts.py` 检查正文及场所名的实际中日文字符（含假名）在全部字重的 cmap 覆盖；不以全库安全字符集中的未使用字符作为正文缺字。浏览器回归另检查自托管字体实际使用、12 处正文、10 处等级及迎宾馆跨区域引用。

## 机库 Word 导入与照片（2026-12-03）

作者 `site.docx` 的机库内容已接入；不公开原文件、编辑说明或未填图片占位。只更正明确笔误与中英混排空格，将长段按原有句界拆开，不代写短评或推荐档位。ANA 多次经历合写，未知次数／日期不推断；JAL 只记录 2025／2026 夏季，精确日期保持 null。“讲解册”对照保留作者对导览员差异的不确定性。

正文中预约时间与参观流程作为作者经历保留；稳定官方链接用于查现行安排。ANA `schedule_2601.pdf` 明确标为 **2026 年 1 月历史示例**，不能作为实时放票表。JAL 使用 Word 所附的官方英文参观说明。官网当下的入场时间可能不同于作者经历，不覆盖历史叙述。

照片只发布长边最多 1920 px、质量 82 的 WebP，方向已校正、EXIF／XMP 已移除；五张合计约 1.6 MB（原片约 17.1 MB）。正文按完整比例显示，点击可单独查看同一压缩图。原片不复制进 `public/` 或版本库。

| 来源文件名 | 发布文件名 | 正文位置 |
|---|---|---|
| IMG_4015.jpeg | hangar-badges.webp | 共同介绍后的胸牌照片 |
| IMG_2620.jpeg | jal-apu.webp | JAL 组件讲解后的 APU |
| IMG_1404.jpeg | jal-takeoff.webp | JAL 机库大门看起降 |
| IMG_1351.jpeg | ana-hangar.webp | ANA 机库维修现场 |
| IMG_9936.jpeg | ana-engines.webp | ANA 拆卸发动机近景 |

文件位于 `public/assets/photos/travel/japan-kengaku/`。作者此次未提供候场小厅内景，暂不显示该占位。正文／小节／段落 ID 与地点 ID 分开；`placement` 控制插入位置，`placeIds` 控制阅读时高亮的地点。`lib/travel/place-articles.ts` 在构建时检查唯一锚点、地点归属、HTTPS 链接及对照配对，照片路径由公共引用检查覆盖。

验证（2026-12-04）：83 页静态构建及类型、资源引用、双语、目标 lint 通过；Edge 1440 中文／390 中文／1440 英文减少动态效果通过，12 处正文、10 处等级、5 组双向对照、共享激活条、区域跳转、迎宾馆引用与自托管字体均通过，无页面异常。五种字重完整覆盖实际 1,091 个中日文字符（含 61 个假名）。结果在忽略的 `output/japan-kengaku/`。


## 2026-12-05 地图标点激活

日本见学地图沿用 TravelGlobe 的两种标记语言：去过是蓝色实心点与柔和扩散光晕，想去是橙色空心虚线环与外扩的虚线波纹。橙色中心 `fill: none`，透出实际底图，静态光晕也只画环而非填色。两者均以较大的外圈在约 240 ms 内收拢、离开时约 200 ms 退回；波纹周期 2.6 秒，各点错开相位。当前阅读、悬浮与键盘焦点共用该激活效果，未激活点不持续脉冲。

实现为 PlaceRecordMap 内的装饰 SVG 和 travel-place-records.css；只对内部圆环做 opacity／transform 动画，不触碰 MapLibre 负责的标点定位 transform，不增加逐帧 React 更新。减少动态效果时取消波纹，保留静态激活圈。标签、ARIA 状态、标点常显、点击跳转与区域镜头逻辑沿用。

验证（2026-12-05）：83 页构建／类型／引用／双语和目标 lint 通过。Edge 1440 中文、390 中文、1440 英文减少动态模式全通过：蓝色实心光晕、橙色透明空心虚线、激活圈收拢与旧点退场、静态减动、区域镜头／标点点击／双向对照均正常，无页面异常。报告 output/japan-kengaku/region-check.json，截图 marker-visited-* / marker-wishlist-*。本轮未提交或发布。

## 2026-12-05 发布边界

作者已授权日本见学全文、照片、推荐等级、新旧对照与标点效果上线，并同时发布普通地图滚轮不应取消跟随的修复。Playground 新开屏／烧纸实验仍保留在独立 `codex/playground-burn` 工作树，未提交、未合并。Playground 沿用已在线的 `9a650df`，不回退其既有加载优化。前文的“草稿／未发布”描述为当时阶段记录，本节为当前发布安排。
