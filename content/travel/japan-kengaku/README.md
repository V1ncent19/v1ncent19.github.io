# 日本见学类景点测评：内容与资料

当前在 `japan-tour` 分支制作记录帖草稿，已创建中英文页面及 Travel 卡片，正式页面 ID 为 `japan-kengaku`。人工内容放在本目录，照片放 `public/`，编译派生数据放 `generated/`。

## 文件

| 文件 | 编辑内容 |
|---|---|
| `card.json` | 中英文公开标题与简介、Travel 卡片封面、帖子日期及摘要统计。 |
| `index.json` | 作者原始引言、测评形式、大章节及其中地点的顺序、区域镜头范围。 |
| `places.json` | 地点主数据：日文正式名、来源大纲名称、已访／想去、候选标记、主题、地址、坐标、参观项目、官方链接、来源与核对日期，以及待写的个人测评。 |
| `RESEARCH.md` | 给作者阅读的核对表、官方网址、混淆项及待确认事项；与地点主数据共同维护。 |

## 常用编辑

- 原文引言：`index.json` → `intro`。保留作者用词。
- 公开标题、简介及卡片：`card.json`。页面标题直接复用卡片，不另写一份。`index.json.title` 保留最初大纲名。
- 大章节与排序：`index.json` → `regions`，数组顺序即大章节顺序；各章 `placeIds` 保存地点顺序。地点只归一个正文大章，在章内按 `visitStatus` 自动分为 Visited／To visit，不因排序更改稳定 ID 或地图坐标。
- 区域地图：`regions[].mapBounds` 可补充最小视野范围；`mapIncludes` 可引用其他大章并合入地图范围。首都圈广域用 `mapIncludes: ["tokyo-yokohama"]` 包含核心圈，不复制其正文。后续增加区域只需增加一项并分配地点 ID，所有地点须且仅须出现一次；构建会检查漏项、重复及循环引用。
- 一句短评：某条地点的 `review.shortReview`。
- 总推荐等级：`review.overallRecommendation`。未访问或尚未评价时保留 null；档位名称待作者确定。
- 到访记录：`review.visits`，按到访日期、课程 ID、当时的预约经历分条记录；已确认四处实际项目，未知日期保持 null，不覆盖现行官方规则。
- 参观／预约说明：`programs`，一个场所可以有多个项目。`official.bookingGuideUrl` 是作者指定的正文入口，面向海外读者优先英文说明；`official.reservationUrl` 仅在存在经核实的稳定预约入口时填写。
- 从模糊主题选定的 5 个场所用 `selectionStatus: selected`；仍属于想去清单，不代表已写测评。另 6 个旧候选保留在 `archive/`，不加入活动地点或地图。

## 数据边界与精度

`visitStatus` 记录作者经历，不能用来推断当前开放状态；`official.currentSeatAvailability` 保持 null，本文件不提供实时余位。

地图坐标采用兼容 WGS84 的经纬度，**数组顺序为 `[经度, 纬度]`**。每条含来源及精度说明。地址搜索有时只返回街区、宫苑或厂区中心，不能当作精确访客入口。设施级位置也未必等于接待门口；精度、区域图／近景图适用性和入口核对分开记录。保留 GSI 与 OpenStreetMap 来源，使用相关数据时附上对应署名。

`official.reservationUrl: null` 表示没有已核实的稳定直达网址，**不表示不需要预约**。预约方式由具体 `programs[].bookingMode` 决定；没有提前预约的项目也应提供官方参观说明，不造一个预约按钮。

同一地点的当前规则与作者当时体验分开维护，官方规则标 `checkedAt`。更新期限、价格、语言或适用人群时重新核对官方说明，不能把其他分厂或其他课程的规则直接复制过来。

页面草稿入口为 `/travel/japan-kengaku/` 与 `/travel/zh/japan-kengaku/`。`card.json` 通过现有目录发现逻辑注册 Travel 卡片，并沿用 Blog／首页的公共旅行索引。悬浮封面复用 Gallery 的 `img-2933`（Tokyo, Japan · Haneda Airport），日期为 `2025-06-19`，作者指定为首次见学时间。`start` 与 `end` 均取该日期，仅作为索引锚点；正文没有连续行程，卡片使用 `cardFacts` 的已访／想去统计，不显示零距离或轨迹数。地点数量变化时同步更新卡片摘要。资料缓存与核对中间文件留在忽略的 `output/japan-tour/`，不会进入发布资产。当前只推送 japan-tour 草稿分支，尚未合入 main 上线。

## 作者选定的链接与项目

`index.json` 的 `editorial.bookingLinkPreference` 记录海外／英文入口优先规则。`official.displayGuideOnly` 为 true 时只贴指定说明页，不展示备用预约深链。预约页语言和实际导览语言分开记录，不能互相推断。

`articleProgramId` 指向本帖对应的参观项目；已访项目在 `review.visits` 中用 `source: author` 保存，日期未知则为 null。`guidedComponents` 可表示完整版中只有一部分带导览。官方的当前维护／整修提示放在 `official.notices`，作者提供的网络访问提示放 `accessNotes`。

[未选研究归档](archive/unselected-places-2026-12-03.json) 保留历史资料；正式地图仅消费 `places.json` 的活动条目，不递归扫描归档。

## 页面实现

本帖是记录帖，复用 `TravelLogPage`、`TravelLogShell`、`ChapterNavigation`、开屏等待、返回、主题工具栏及移动端分屏。`places` 是不带旅行日期的地点记录类型，不编造日程或 GPS 路线。

- 服务端适配：`lib/travel/log/definitions/japan-kengaku.ts`。仅投影页面必需字段，归档、核对账本、定位诊断不进入浏览器。
- 页面组件：`PlaceRecordLog.tsx`、`PlaceRecordMap.tsx`、`PlaceRecordStory.tsx`；样式 `app/travel-place-records.css`。
- 正文依次为东京—横滨核心圈（18 处）、首都圈广域（12 处）、京阪（2 处），各章内再分 Visited／To visit；空分组不显示。三鹰归核心圈；广域也收纳清单中的白州与御殿场。每个场所一个稳定正文锚点，目录导航按大章组织。
- 地图保留全部 32 个标点，不按区域或已访状态筛除。进入大章时平滑切换到其范围，同一大章内阅读或点选地点不重新缩放；返回引言则显示全体概览。“全部地点”仍可手动展开。
- 地图标点与目录都通过公共跳转定位正文。跨章跳转时临时锁定目标地区，避免正文平滑滚动经过的中间大章触发多次缩放；滚动结束或用户主动操作后恢复阅读跟随。镜头采用直接缓动，不增加中间回拉。
- 去过用实心圆，想去用空心圆；图例与章节保留文字状态。空推荐等级及未写短评不显示，也不替作者补写感受。
- 官方链接使用作者指定的 `bookingGuideUrl`，新标签页打开；原始引言和短评只处理中文与英文／数字间的排版空格。

## 验证

先完成静态构建，再运行 `node scripts/check-japan-kengaku-browser.mjs`。沿用本站浏览器验收方式，通过 `PLAYWRIGHT_MODULE` 指定本机 Playwright 模块、`CHROME_PATH` 指定浏览器；它们不成为网站依赖。回归覆盖桌面／手机、区域范围包含、章内稳定镜头、跨章跳转及标点常驻，截图写入忽略的 `output/japan-kengaku/`。
