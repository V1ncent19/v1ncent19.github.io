# FEATURE — 统一地图旅行日志框架

2026-10-24，2026-10-28 增补 terrain 类型，2026-10-29 统一开场组件，2026-10-30 增补 reconstructed 类型。适用 `/travel/ptes-2025/`、`/travel/just-because/`、`/travel/guatemala-2026/`、`/travel/france-2024/`、`/travel/egypt-2026/` 及其 `/travel/zh/<id>/` 镜像。

## 组织边界

旅行日志是 Travel 的详情内容；`card.json` 经 `lib/travel/trips.ts` 自动进入 Travel、Blog 与首页动态，只有一个正式详情 URL，不建立博客跳板。

```
路由 page.tsx
  → lib/travel/log/definitions/<id>.ts（本篇的内容、类型与加载地址）
  → components/travel/log/TravelLogPage.tsx（公共服务端入口）
  → TravelLog / PilgrimageLog / TerrainTravelLog / ReconstructedTravelLog（内容类型适配器）
  → TravelLogShell（公共外壳）
      ├─ 各类型的地图组件（各自的证据、轨迹和镜头）
      ├─ 各类型的正文组件
      └─ ChapterNavigation / MapToolbar / 返回按钮与幕布
```

`TravelLog` 是可复用的 journal 类型适配器，内部不再导入 PTES 数据。新增 journal 不需要修改它。四种类型都由可序列化的 `TravelLogDefinition` 描述，判别字段为 `kind: "journal" | "pilgrimage" | "terrain" | "reconstructed"`。每篇定义单独导入自己的 JSON，避免中央注册表把所有旅行正文打进同一个内容模块。Guatemala 的专属实现与数据边界见 `FEATURE_GUATEMALA_TERRAIN_LOG.md`；法国手稿重建见 `PLAN_FRANCE_2024_LOG.md`。

## 公共部分

| 模块 | 职责 |
|---|---|
| `components/travel/log/TravelLogPage.tsx` | 解析期沉浸/幕布脚本；连接语言与内容类型；生成页面 metadata |
| `TravelLogShell.tsx` | 公共框架、返回、离场动画、幕布就绪/超时/失败处理、加载与错误状态、布局 context |
| `lib/travel/log/map-preparation.ts` | 四种地图共用的首帧就绪检测与状态类型 |
| `lib/travel/log/map-gestures.ts` | 只将 MapLibre 许可的非零修饰键滚轮／真实相机手势交给手动探索；拦截的普通滚轮只提示并保留故事跟随 |
| `ChapterNavigation.tsx` | 一份章节测量、阅读百分比、桌面轨道、移动端拖拽提示、目录与返回顶部逻辑；保留两套正文边栏的视觉 skin |
| `MapToolbar.tsx` | 公共主题控件与定位；地图专属按钮通过 children 接入 |
| `TravelLogFacts.tsx` | 三列开场元数据窗格；每种日志提供自己的 label/value，但不再复制结构和样式 |
| `TravelLogScrollCue.tsx` | 中英文开场阅读提示、双箭头动效与减少动态效果兜底；三种日志共用 |
| `lib/travel/log/layout.tsx` | 1024px 断点、两类默认高度、按旅行 ID 的存储配置 |
| `lib/travel/log/reading-geometry.ts` | 地图遮挡后的正文可见区域、导航阅读线、文档进度与连续拖拽 |
| `lib/travel/log/navigation.ts` | 正文元素查询与 `navigateToChapter()`；支持 journal 阅读线落点和 pilgrimage CSS 落点策略 |
| `lib/travel/log/camera.ts` | `follow / overview / manual` 镜头所有权语义；真实手势进入 manual |
| `lib/travel/log/journal-camera.ts` | journal 固定范围之间的平滑交接；包含／重叠范围只单向缩放，指定段落结束后才开始离场，分离区域才经共同全景过渡 |
| `lib/travel/log/journal-map-views.ts` | 根据 content 中的城镇分组，在服务端合成跨时段／跨天共用的固定范围 |
| `lib/travel/map-split.tsx` | 分隔条手势与尺寸发布；不认识具体旅行的 class 或 CSS 变量 |
| `lib/travel/log/validate.ts` | 两种数据形状的构建期校验 |

页面共同使用 `[data-travel-log]` 表示框架，`[data-log-map]` 表示地图列，`[data-log-section]` 表示正文章节。`LogChapter` 独立描述目录分组：一条目录项可以指向一天的第一个场景，而不必等同于一个正文小节。

## 独立部分与不变量

- journal：日分组、时段、夜间分隔、景点文字；叙事时间插值、飞行/地面/缺失轨迹及关键帧镜头仍由原组件负责。
- pilgrimage：对比图、插叙与评论；拍摄时间/`routeIdx` 定位、站点镜头、弹窗的 active/open/dismissed 状态仍独立。
- terrain：三维 DEM、等高线、照片标点、章节相机与首尾环绕；公开派生数据和私有 GPS/EXIF 母版的边界仍独立。
- reconstructed：无 GPS 手稿的逐日正文、时刻表与二维地点标点。公开地点坐标和私有手稿/住址分离；核对账本只供构建标点顺序，归档路线形状不导入页面。地图不绘连接线，标点可点击定位正文。
- 文档阅读百分比不等于旅行时间或路线百分比。导航按文档滚动范围计算，地图位置由各类型适配器计算。
- PTES 的光标与镜头继续使用同一条缓动阅读线。正文日期进度通过实例内 `readTime()` 读取，已移除 `window.__ttime` 内部通信；原地图调试接口不参与正文通信。
- journal 的已知 GPS 场景均以固定 bounds 取景，包括普通时段；可通过可选 `TravelScene.mapView` 共用同城范围，不再用实时标点的圆形可见范围强拉镜头。Taiwan 通过 `content/travel/taiwan-2026/map-views.json` 分组，服务端合成范围；同城跨段／跨天的镜头完全一致，未配置的其他游记仍按本段范围。若交通全景已包含目的地，进城只平移后收近，离城只拉远后平移，避免多余的缩放反转。相互分离的区域在较紧镜头下相距较远时，才经能容纳两段路线的共同全景平移；小范围相邻段直接柔和插值。`journal-camera.ts` 的过渡只依赖阅读线与范围，反向阅读可逆。只在没有已知范围的后备场景中保留标点跟随；原 GPS 与时段时间不因此改写。
- 巡礼导航直接消费正文 observer 得出的当前章节，不再自行运行第二套章节评分。
- 手动探索不因后续滚动恢复；显式恢复回到当前阅读位置；巡礼查看全程后保持 overview。
- 入场幕布完整加载时由解析期脚本设置 body 类，Next Link 导航由 `useLayoutEffect` 在绘制前补齐；统一通过 `body::before` 绘制。禁止水合前插入真实 DOM 幕布。动画监听同时检查名称与 `pseudoElement`，卸载须清理类。
- 所有类型在幕布上显示本地化的地图加载提示。数据就绪后，地图适配器完成初始相机、底图及游记图层（如路线、标点或地形）的设置，再调用 `whenInitialTravelMapPaints`。它通过 `render` 事件以及 `isStyleLoaded()`、`areTilesLoaded()` 与相机状态检测绘制后的就绪情况，然后报告 `ready`，兼容会持续更新绘制属性的标点动效。地图初始化失败时报告 `failed`，以便尽快放行；15 秒 CSS 兜底也覆盖脚本未运行或地图无响应的情况。减少动态效果时直接显示页面。
- `lib/travel/log/return-navigation.ts` 将本站入口地址记在本次游记的浏览器历史条目上。首页、博客、旅行页和 Playground 的同标签页入口使用历史返回，沿用浏览器的滚动恢复和 Playground 的花窗选择。新标签页可通过同站来源地址返回，直接访问则返回对应语言的旅行页。
- 旅行页在 Stories & frames 之前通过 `components/travel/playground-intro.tsx` 引用 [Atelier du vitrail](AtelierDuVitrail/README.md)。三维花窗的内容与渲染独立维护。
- 四种日志的开场必须使用同一套 `TravelLogFacts` 与 `TravelLogScrollCue`。元数据内容可以不同：PTES 显示天数/里程/GPS，Anitabi 显示时长/路线点/对比图，Guatemala 显示最高点/爬升/路线点，France 显示天数/文字章节/GPS 缺失。
- 不提供正文自动播放：地图镜头与不同密度的文字、图片、视频没有一套始终舒适的统一速度。开场只提示手动滚动，让现有 observer 按真实阅读位置更新地图；不要另建地图时间轴。

## 布局与样式

- `<1024px` 上下排列，`≥1024px` 左右排列；桌面地图宽 46%。移动端 journal 默认 40vh、pilgrimage 默认 58vh、reconstructed 默认 48vh。
- 默认值唯一配置在 `LOG_LAYOUTS`；静态首帧的 CSS 默认值通过外壳发布。旧变量只作为现有正文样式的兼容接口。
- 分隔条范围保持 50px 至视口高度的 85%；拖动阈值 6px；存储键为 `travel-log-split:<旅行 id>`，不同旅行互不覆盖。现有两篇定义声明了旧存储键，已有拖拽尺寸继续作为回退读取，新拖动写入新键。
- 公共高度为 `--log-map-height`，公共落点为 `--log-landing` / `--log-band-top`，同时写入地图列与公共祖先。提交手势后发布 `MAP_SPLIT_EVENT`，导航和叙事控制器重新测量。
- `app/travel-log.css`：共享骨架与返回/工具栏；`app/travel-journal.css`：原 PTES 正文/地图样式；`app/travel-navigation.css`：原 journal 导航 skin；巡礼正文及导航 skin 仍在 `globals.css`。
- **`.travel-layout .map-container` 的定位选择器必须比 `.maplibregl-map` 更具体**。样式静态导入后，MapLibre CSS 可能晚到；同权重的 `position: relative` 会把绝对填充容器压成零高，画布仍存在但被裁掉，外层尺寸检查无法发现。验收须检查 canvas 的实际命中与可见性。

## 新增一篇旅行日志

Taiwan 2026 已按同一 journal 模型接入，保留繁體原稿與 Day 0–10，35 個顯示時段包含 42 個定位段。Transit 通常無正文，作者指定的嘉義故宮南院經停為例外：原 24–26 格合成 `day-07-02`，全段共用全景。臺南返高雄的時間空檔另留空 Transit；最後航程從機場抵達錄點 15:16:27 起算。`map-views.json` 可設定封面的 `openingBounds`、各組尺度與 `holdUntilEndScenes`；阿里山採景區尺度，指定參觀段離開時才開始退鏡，不套用到所有城市的交通。`journal-from-gps.ts` 在服務端把人工時間窗轉成小型場景範圍，瀏覽器仍獨立讀取清洗後的大軌跡；原年度 CSV 與手稿只在被忽略的 assets-src。顯式提取命令為 `npm run taiwan:build`，資料檢查為 `npm run check:taiwan`；細節見 [Taiwan 說明](../content/travel/taiwan-2026/README.md)。原有 Egypt 生成與內容不改。

1. 创建 `content/travel/<id>/card.json`；目录名与卡片 `id` 一致。此后各索引自动发现它。旅行日志 `featured` 默认 true，与精选照片按返程日进入同一条时间线；`pinned` 默认 false，是高于精选带的独立最高优先级，当前没有游记使用；`showPinnedBadge` 默认 false，只控制可见图标。三个可选字段均校验为布尔值。
2. 按现有 journal、pilgrimage、terrain 或 reconstructed 模型准备本篇内容。正文保留自己的创作语言；公共界面语言由路由传入。reconstructed 的地点精度单独标记，不从地点顺序自动补出地图轨迹。
3. 创建 `lib/travel/log/definitions/<id>.ts`，直接导入本篇小文件、调用对应校验器并提供 `kind/id/card/wordmark`。journal 另提供 `trip/scenes/attractions/trackUrl`，pilgrimage 提供 `data`。浏览器标题不同于卡片标题时可提供 `pageTitles`。
4. 添加两个薄入口：`app/travel/<id>/page.tsx`、`app/travel/zh/<id>/page.tsx`，只导入定义和 `TravelLogPage`，分别传 `lang="en"` / `"zh"`；metadata 调用 `logMetadata()`。
5. 大轨迹如果需要 URL，在 `scripts/sync-trip-data.mjs` 的 `MIRRORED` 明确声明。现有巡礼不可重建快照继续由 `KEEP` 保护，不改变原始数据归属。
6. 检查数据引用、双语字段、类型、lint 和静态导出；再验证两种语言及断点两侧。新增已有类型不需要修改公共导航、布局、返回与幕布。

新内容类型才需要扩展 `TravelLogDefinition`，提供自己的正文、旅行位置计算和地图组件；接入同一外壳、章节接口与工具栏。Guatemala 已按此方式加入 `terrain`。不要把新类型字段塞进旧类型的可选字段集合。

Egypt 2026 复用 journal。人工 `story.json → days[].sections[].passages[]` 保存原文、定位时间和核对问题 ID；`sections[].unit` 合并相邻同类时段，当前为 30 个显示时段、38 个定位段。服务端生成小型 GPS 范围与 `TravelScene.period` 分组信息，正文每组只显示一次编号、时段胶囊和总时间范围，不自动补充时段标题；组内段落仍各自注册原 ID 和时间，地图跟随不因视觉合并而变粗。跨夜巴士、航班归出发日；`approximateTime` 用 `≈` 区分暂定时刻。journal 可选的 `ending` 由内容定义提供。轨迹提取显式运行 `npm run egypt:build`，CI 只镜像公开快照；改文字和时段无需私有年度 GPS。正文、时间核对与 Playground 接口见 [Egypt 项目说明](../content/travel/egypt-2026/README.md) 和 [时段疑问](../content/travel/egypt-2026/TIMING_REVIEW.md)。

Egypt 运镜也通过本篇 `map-views.json` 接入 `applyJournalMapViews`：31 个非 Transit 定位段加去程航班分成 8 组，开罗—吉萨、阿斯旺、卢克索、亚历山大跨段／跨天共用固定取景；机场接送独立。开头 Evanston／ORD 短段与去程航班共用 `overview: true` 的洲际全景，避免一次多余的近景放大；该标记不使用城市倍率下限。7 个交通段保留全程框。GEM 等指定参观段结束后才退镜，候机段允许提前展开长途航线；`openingBounds` 显示埃及区域，原始全球旅程 bounds 不变。正文、时段与 GPS 不因取景分组而改写。

已确认的 Egypt 三段航班由 `gps.json → airports/flights` 配置，生成器用机场间大圆替换空中的不可靠 GPS；跨夜航段完整归出发日。`lib/travel/geodesic.mjs` 统一生成、球面位置插值和沿弧线前进的飞机朝向；航线不使用地面路径的折角平滑。机场附近记录只确定时间区间，不声称是准确起降时刻。

France 的 reconstructed 页面只绘地点标点。`routes.json` 的 135 段核对账本仅在构建时提供每日地点顺序；路线和地铁几何文件是未导入页面的归档候选。景点为无编号蓝色圆点，餐饮为陶土色方点，交通为中性点；餐馆评论从既有博客原文构建，按到访顺序嵌入每日正文，以陶土色激活条与景点区分，原博客链接集中在文末。正文按同一地点或事件合章，中法双语原题进入章节标题；来源 ID 留在数据中供追溯，不显示于正文。详见 `content/travel/france-2024/README.md`。

首页/导航卡片的确认图形、返回规则和辅助标签参数另见 `FEATURE_HOME_NAVIGATION.md`；Travel hub 的优先级是 `pinned` → `featured` → 当前日期/地点/随机排序。

## 验收方法

每阶段执行类型、改动文件 lint、静态构建，保留阶段截图；最终浏览器回归脚本为 `scripts/check-travel-log.mjs`。需要可用的 `playwright-core` 和 Chromium，通过 `PLAYWRIGHT_MODULE`（file URL）及 `CHROME_PATH` 指定；测试自行启动仅限 loopback 的静态服务器，读取 `out/`，不访问线上站点。

`node scripts/check-journal-camera.mjs` 使用台湾实际 GPS 与城镇分组，检查同城所有取景数值完全一致、故宫南院入城不再回拉、离城不再反复收近、跨城交接、返程航线、反向阅读及窄视口；跨城平移的整个中段必须同时容纳两段路线。浏览器再以固定捲动速度记录实际相机逐帧位移，覆盖地图手动探索／恢复跟随，避免只验证静态范围而漏掉标点纠偏造成的跳动。

统一开屏等待的专项回归使用 `node scripts/check-travel-log.mjs --loading`（相同环境变量）。四篇日志分别检查英文桌面和中文手机：将地图资源暂停超过 4 秒，验证幕布完整覆盖及本地化提示，再放行资源并等待地图绘制后揭幕。二维底图使用本地 raster 测试瓦片，Guatemala 读取实际 DEM；另验数据失败、脚本无法运行时的 15 秒兜底，以及减少动态效果。

卡片入口的回退/缓存状态另用 `scripts/check-card-launch.mjs`（相同环境变量，先构建 out/）。检查中英文、1440/390px、首页和两篇旅行日志反复进入/返回、浏览器快照恢复、重复点击及遗留计时器取消。StoryTile 还需检查返回后封面不因恢复的 hover/focus 展开，新的鼠标移动和 Tab 聚焦可重新启用。Headless Chrome 不执行部分浏览器快捷键，脚本发送 Alt+Left 建立键盘输入状态后，必要时调用相同的 history.back 操作；不会把 DOMContentLoaded 当作缓存恢复事件。

Travel gallery 的 StoryTile 使用 Next Link/router.push，不再通过 window.location.href 整页跳转。行程卡片数据声明 travelLog: true；确认结束时 lib/travel/log/entry-transition.ts 先加 body.travel-log-launch，以同色全屏伪元素覆盖源页，目标 TravelLogShell 在 useLayoutEffect 先加 boot 再 clearTravelEntry 接管，之后按原逻辑从左向右展开。源页有取消/6s 超时清理，减少动态效果时不启动。沉浸页禁用 .route-fade 的通用 transform 动画并约束横向溢出，避免固定地图短暂错位及水平滚动条。

这条衔接另用 scripts/check-travel-entry.mjs 逐帧验收（同环境变量）：源页复位在全屏蓝幕之下、同一 document、两端幕布颜色一致、有实际展开阶段、全程无横向溢出、返回无残留。--dark 检查暗色；--reduced --smoke 检查手机中英文减少动态效果。GalleryView 在当前标签页内保存离开时的排序、精选开关、随机种子与列数，返回时恢复；use-card-launch 的返回标记保留至真实交互，不能在首次挂载时消费，否则手机瀑布流重分列再挂载会丢失标记。

检查四个语言路由、390/1023/1024/1440px、尺寸拖拽与保存、跨断点恢复、进度拖拽章节提示、目录跳转与 Escape、主题切换、地图手动探索与恢复、全程模式、轨迹失败及减少动态效果。截图需要目视检查地图和正文，并与重构前的正文几何、章节数量及控件位置对照。

本环境基线的 Turbopack 构建在 PostCSS 子进程连接处失败；阶段验收使用 `node node_modules/next/dist/bin/next build --webpack`，未更改项目默认构建命令。数据检查仍单独执行 `sync-trip-data.mjs --check`、`check-refs.mjs`、`check-i18n.mjs`。

## 本次验收记录（2026-10-24）

| 阶段 | 检查与结果 |
|---|---|
| 数据入口 / 外壳 | TypeScript、lint 与 Webpack 静态导出通过；四个语言路由生成成功；截图记录基线与第一阶段几何 |
| 布局 / 工具栏 / 分隔 | TypeScript、lint 与静态导出通过；390px 默认高度及 1440px 正文尺寸保持；960px PTES 按约定改为上下排列 |
| 章节导航 / 跳转 | TypeScript、lint 与静态导出通过；两类日志共用导航实现，日期/站点分组及各自落点策略保留 |
| 完整回归 | 四个语言路由通过分隔拖拽、尺寸保存、1023/1024/1440px 切换、进度拖拽提示、目录跳转、Escape、主题、手动镜头与恢复、返回主站检查 |
| 巡礼专属 | 实际点击地图点→正文定位；弹窗手动关闭在同一章节保持，换章节重新打开；overview 不被滚动抢回 |
| 兜底 / 兼容 | GPS 请求返回 503 时错误可见且幕布释放；减少动态效果时不启动幕布；旧尺寸偏好保留，其他旅行默认值不受影响 |
| 视觉对照 | 桌面 1440px、手机 390px 的正文高度、章节数量、地图列与控件几何和基线一致；目视核对地图、照片、正文及滚动联动截图 |

重构中发现静态 CSS 与 MapLibre 的加载顺序问题，已通过 `.travel-layout .map-container` 的选择器优先级修复，并在回归中增加画布填充检查及真实手势命中验证。最终 lint 无错误，`TravelMap` 原有的两条 effect 依赖警告保留；类型、引用、双语与数据镜像检查通过。没有改动原始内容、照片或轨迹，没有提交或发布。

## 开屏幕布修复（2026-10-24）

- 开屏应从全屏蓝色覆盖开始，再固定右边缘向右收走，使页面由左向右显露；返回则从右向左铺满。旧实现的 5%–8% 窄条已移除。
- 统一使用 `travel-log-entry-open` 与有定义的 `travel-log-entry-fallback`；释放规则放在兜底 shorthand 之后，明确重置延迟。当时动画时长 0.46s，兜底等待 3.5s。现行等待规范见上文。
- `useLayoutEffect` 补齐 Next Link 进入时的启动类。监听仍过滤 `::before` 与动画名；迟到的就绪信号不能重新挂幕布；运行中切换 reduce 时立即清理。
- 验收命令 `node scripts/check-travel-log.mjs --entry`：1440px/390px × 两篇 × 两种语言，采样真实 CSS 动画的起始/中间/结束阶段，检查全屏覆盖、右侧固定原点、覆盖范围单调缩小、返回动画反向、清理后不残留类；另外检查真实 Blog Next Link 同文档导航、阻止应用脚本后的 CSS-only 退场、减少动态效果。
- 此修复补上了上一轮静态截图无法检查的动画过程验证。类型、lint 和 Webpack 静态导出通过。

## 开屏幕布收尾（2026-11-04）

- 蓝幕仍固定右边缘、从左向右揭开。单段缓动的两次尝试分别使末尾窄边停留过久、或让近乎匀速的边缘突然穿过屏幕。现用 0.58s 分段曲线：起步短暂加速，中段移动，进入最后一段前减速；边缘仅越过右缘 1% 后结束。
- 末端颜色由较深的蓝色改为接近开场的浅蓝，减弱窄边的视觉重量；不使用末端透明度淡出。正常进入与无 JS 兜底采用相同曲线；返回幕布保持原方向与时长。逐帧验收允许结尾 `scaleX` 为负值，用于确认边缘已移出视口。

## 地点记录帖（Japan Kengaku）

`kind: places` 复用 journal/reconstructed 的外壳、48vh 移动端默认地图、开屏等待与章节目录，正文和公开数据形状独立，避免伪造日期或日程。`LogBase.card` 仅要求页面 metadata 所用的标题与简介，因此草稿可有页面而不必先注册带行程日期的 hub 卡片。

入口为 `/travel/japan-kengaku/` 与 `/travel/zh/japan-kengaku/`；数据编辑与字段说明见 [Japan Kengaku](../content/travel/japan-kengaku/README.md)。大章为东京—横滨核心圈／首都圈广域／京阪，各章再按 Visited／To visit 分组。地点 ID 同时是正文锚点与地图选择 ID；目录跳转大章。实心／空心标点配文字图例，所有活动标点一直保留，不按章节筛选。

`index.json.regions` 保存大章标题、顺序、`placeIds`、可选 `mapBounds` 与 `mapIncludes`。每个地点只归一个正文大章，镜头范围则可以包含其他区域；广域显式合入核心圈。适配器在构建时检查所有地点唯一归属和范围引用，派生公开区域 bounds。阅读跨大章才改变地图范围，同章内只更新高亮；镜头用直接缓动，不沿 flyTo 曲线先回拉。点击标点／目录跨章时锁定目标，跳过滚动途中的中间大章，完成或手动打断后恢复阅读跟随。`ChapterNavigation.onNavigate` 为可选入口，不改变其他游记默认行为。

本帖通过 `card.json` 复用 Travel／Blog／首页的旅行索引，悬浮图为 Gallery 的羽田机场机库照片 `img-2933`。卡片日期 `2025-06-19` 是作者确认的首次见学照片日期，不能解释为全部记录的旅行起止；`cardFacts` 改用已访与想去数量。

法国与地点记录帖共用 `lib/travel/log/basemaps.ts` 的底图样式和偏好读取；两类页面的镜头、图层、标点生命周期仍独立。新增记录帖不应把法国的天数、餐饮或特定城市字段带入公共模型。

地点记录可在独立内容 JSON 中挂接长文章。`PlaceRecordArticle` 按段落、小节、照片及官方链接渲染，正文 ID 保持稳定；`placement` 插入地点前、地点内或地点后。共同介绍／比较／预约只保存一次，`placeIds` 可同时高亮同区域多处地点，不创建额外标点。`articleTargets` 让子段跳转沿用原有跨章保护。Japan Kengaku 的五组对照由两端段落 ID 指向唯一正文；悬浮／聚焦／轻触打开浮层，明确点击才滚动，Tab 和 Escape 支持键盘操作，手机浮层避开地图。构建校验与浏览器回归见内容 README。

正文激活状态用 `activeSectionId`，地图选择用 `activeIds`。两者不能混用：相邻共享章节可能对应完全相同的地点集合，但阅读高亮必须继续切换；共享块与普通地点章节均只在当前块显示一条激活条。

## 2026-12-04 places 长文共享段落

新版作者稿已补齐日本见学 12 处已访正文及 10 处明确推荐等级，沿用 3 个区域、32 个标点、5 组双向对照与原预约链接；小津和纸／证交所等级保持空白。赤坂／京都合评以 paragraph 引用共用一份原文，两处阅读分别保持当前区域、标点与各自官方链接。五种字体子集重编并检查实际中日文字形覆盖。编辑说明与未提供的图片占位不公开；详见 `content/travel/japan-kengaku/README.md`。仅更新 japan-tour 工作树，未提交、未合入 main 或发布。


## 2026-12-05 地图标点激活

日本见学地图沿用 TravelGlobe 的两种标记语言：去过是蓝色实心点与柔和扩散光晕，想去是橙色空心虚线环与外扩的虚线波纹。橙色中心 `fill: none`，透出实际底图，静态光晕也只画环而非填色。两者均以较大的外圈在约 240 ms 内收拢、离开时约 200 ms 退回；波纹周期 2.6 秒，各点错开相位。当前阅读、悬浮与键盘焦点共用该激活效果，未激活点不持续脉冲。

实现为 PlaceRecordMap 内的装饰 SVG 和 travel-place-records.css；只对内部圆环做 opacity／transform 动画，不触碰 MapLibre 负责的标点定位 transform，不增加逐帧 React 更新。减少动态效果时取消波纹，保留静态激活圈。标签、ARIA 状态、标点常显、点击跳转与区域镜头逻辑沿用。
