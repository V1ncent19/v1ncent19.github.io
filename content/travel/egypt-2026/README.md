# Egypt 2026

行程日期为 2026-11-18 至 2026-11-27。原文按十天、30 个可见时段接入 GPS 地图，保留 38 个较细的文字定位段，照片后续接入。

## 编辑入口

| 文件 | 用途 |
|---|---|
| `card.json` | Travel、Blog 和首页入口的标题、简介、日期、Beta 及精选状态 |
| `story.json` | 逐日标题、时段分组、各定位段的原文／时间范围、结语 |
| `map-views.json` | 城市／景区共用的固定取景、独立开篇范围与指定参观段的离场时机 |
| `gps.json` | 本地 GPS 文件地址、提取范围、精度阈值、机场坐标和三段航班 |
| `TIMING_REVIEW.md` | T01–T07 时段归属疑问、GPS 依据及作者核对备注 |

每日原文位于 `story.json → days[].sections[].passages[].body`，段落用两个换行分隔，不保留重复的整日或整时段正文。日标题位于 `days[].title`；`sections[].unit` 保存时段，相邻相同时段合为一组。每个定位段的 `timing.start/end` 是带时区的时间范围，`basis` 说明依据，`reviewIds` 对应集中核对条目。分组 `id` 沿用首段 ID，每天首段仍为 `day-01` 等，定位段的原有 ID 和时间均保留。

日期与时段沿用 PTES 2025 的公共 journal 外观：每日吸顶胶囊归组，日期按“月日 (星期)”显示并随界面语言本地化；时段以 morning／afternoon／evening／transit 胶囊和整组时间范围显示，不设置或自动补充时段标题。相同组的后续定位段接续正文，不再重复编号、胶囊或时间行；整组一起激活，由时段容器统一绘制一根完整的左侧激活条，内部定位段不重复绘制；地图仍按各段实际阅读位置跟随。`TravelScene.period` 由服务端从分组计算，不手写派生坐标或重复正文。

定义文件在服务端构建／开发预览时读取公开轨迹快照，按每节的时间精确截取坐标范围、插值端点及里程，只把小型场景框架送入首屏。大轨迹仍由浏览器独立 fetch；编辑文字或时段不需要重新导出私有年度 GPS，也不需要手改派生坐标。地图、时间与相机都继续使用公共 journal 的阅读进度逻辑。

正文只整理段落与混排空格，没有改动措辞或叙述顺序；汉字与拉丁字母、数字之间留一个空格，速记连接符也遵循全站排版规范。原稿的日期标题 `11.2223`、`11.2324` 分别归为 11 月 23 日、24 日；候机段现按 GPS 放在 26 日晚，延续到 27 日凌晨，机上返程留在 27 日，日期归属见 T07。原总结进入结语。用户原始文本另存于被忽略的 `assets-src/travel-data/egypt-2026/manuscript-original.txt`，供追溯，后续编辑以 `story.json` 为准。

英语和中文界面分别位于 `/travel/egypt-2026/`、`/travel/zh/egypt-2026/`。正文保持作者的创作语言。整理期间使用 Beta 标记及 `noindex`。

## 地图取景

运镜沿用 Taiwan 的城镇分组方式。`map-views.json → regions[].scenes` 列出定位段 ID，服务端从组内 GPS bounds 合成固定范围，默认每轴至少 6 km、两侧各留 12% 边距。同组切换文字只更新标点与轨迹，不改变中心或缩放；开罗—吉萨、阿斯旺、卢克索东西岸、亚历山大分别共用取景。再次回到开罗，以及亚历山大与卢克索跨天阅读，仍使用相同范围；GEM 馆内的长段落不再单独放大到一个录点。

机场接送分开处理：开罗落地到吉萨、阿斯旺机场进城、开罗市区经购物中心到机场，各有独立全景，不把机场录点并入后续城市参观范围。阿斯旺抵达段至少 14 km、开罗机场接送至少 36 km，后者完整容纳来源城区与机场，避免稀疏录点的车辆先跑出画面，也避免先放得比市区更近再缩回。开头 Evanston／ORD 的短段与 `day-01-flight` 共用去程航线全景，`outbound-journey.overview: true` 允许按洲际范围取景，不套用城市的最小缩放倍率，也不先放大到当地再拉远。7 个跨城／航班 Transit 仍维持整段 GPS 全景，三段大圆与飞机朝向不改。开篇的 `openingBounds` 独立显示埃及区域，完整旅程范围仍包含芝加哥与北大西洋航线。

`holdUntilEndScenes` 指定 GEM 馆藏、卢克索西岸、亚历山大教堂／返酒店、开罗市场段：正文走完才开始下一次离场，避免在仍然参观时提前退镜。机场候机不使用这个延后规则，让跨洲航线在起飞前有时间拉开全景。重叠取景只作单向缩放；真正分离的区域先展开共同全景再平移、收近，反向阅读沿同一路径返回。没有改变原文、30 个显示时段、38 个定位段或任何时间边界。

新增非 Transit 定位段后，要把 ID 加入合适分组；遗漏、重复与不存在的 ID 在建置时会报错。运行 `node scripts/check-journal-camera.mjs egypt-2026` 核对所有同组取景一致、机场抵达不放大过头、全部相邻镜头端点连续、反向阅读，以及手机和宽矮地图视口；原始数据仍用 `node scripts/check-egypt-travel.mjs` 检查。

## GPS 与派生文件

输入为被 Git 忽略的 `assets-src/travel-data/gps/2026.01.01-2026.12.31.csv`。只提取这次旅行时间内的埃及区域与芝加哥 ORD 机场范围，住宅附近及其他年度记录在提取时排除。

`npm run egypt:build` 生成以下文件，并同步浏览器轨迹副本。

- `generated/travel/egypt-2026/track.json` 保存坐标、时间与线段类型。
- `generated/travel/egypt-2026/trip.json` 保存每日范围、索引和统计。
- `generated/travel/egypt-2026/diagnostics.json` 保存采样覆盖与断点，供后续核对。
- `public/data/travel/egypt-2026/track.json` 是被忽略的运行时副本，由 `sync:data` 创建。

派生文件随项目入库，CI 直接读取快照。替换 GPS 后运行生成命令，再核对 `card.json` 的里程与点数。轨迹点数包含采样 GPS 与航线重建点，`diagnostics.json` 分别记录两者数量；里程包含重建航程，采样缺口用断线表示。

已确认三段直飞：11 月 18 日 ORD → CAI（19 日抵达）、20 日 CAI → ASW、27 日 CAI → ORD。`gps.json → airports/flights` 是人工配置；机场位置核对 [OurAirports 公开数据](https://github.com/davidmegginson/ourairports-data/blob/main/airports.csv)。生成器以离港机场当天最后一条附近记录、抵港机场首条附近记录作为时间范围，替换整个范围内的漂移点，按约 20 km 的间距绘制球面大圆。这些时刻只是 GPS 缺失区间的边界，不代表精确起降时刻；线路表示机场间大圆示意，不是实际空管航迹。

跨夜去程的完整航线、里程和落地时刻归入 18 日章节；19 日从开罗机场开始。`lib/travel/geodesic.mjs` 同时服务离线航线采样和地图上的球面插值、机头切线朝向；飞机不再借用机场附近地面行程计算方向。航线不经过地面轨迹的折角平滑处理。

轨迹快照时间统一采用 `Africa/Cairo`；11 月为 UTC+02:00。章节边界结合叙述与 GPS 停留／移动暂定，页面以 `≈` 标记约数；ORD 上午及返程落地时的正文时间使用芝加哥本地偏移，解析后对应同一个时刻。跨夜巴士归出发日且延续到次日实际下车，避免把高速公路上的时间映射到酒店。

运行 `node scripts/check-egypt-travel.mjs` 检查公开快照的时间、区域、每日索引及卡片统计，并核对三段大圆、机场端点、往返切线朝向和跨夜归属；它可在没有私有输入文件的环境运行。

11 月 21 日正文为象岛、菲莱神庙和尼罗河帆船；22 日从阿斯旺包车走沙漠公路到卢克索，23 日晚坐夜巴返开罗。正文与轨迹按实际经历组织，行前计划仅作参考。

## Playground

旅行卡片封面为花窗原始素材 `IMG_3476.jpeg`，WebP 发布版在 `public/assets/photos/travel/egypt-2026/cover.webp`；原图在同主题被忽略的 `original/` 目录。它与 Gallery 精选 `img-3673`（Dusk on the Nile）是两张不同的照片，后者的标题和精选开关维护在 `content/travel/gallery/items.json`。

`content/playground/travelogues.json → travelogues` 已启用本篇，使用 `assetId: "egypt"`、窗位 `ring-1-02`，位于 France 和 Iberia 之间。绘稿为 `assets-src/playground/egypt-nile.png`，保留已确认的帆船构图、分片和蜂蜜金／青绿配色；共用哥特石框、透射与折射材质、分片闪烁、悬浮埋线，以及地面和空气彩光同步。装饰格、图集及后续修改见 [素材规范](../../../structure_file/AtelierDuVitrail/ASSETS.md)。
