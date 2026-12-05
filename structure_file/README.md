# structure_file — 工程文档索引

这个目录是站点的「工程记忆」。代码回答**它现在是怎么运行的**，这里回答**为什么这么做、改的时候别踩什么**。

> **真相源优先级：代码 > 文档。**
> 文档里写的路径、常量、命令，随时可能被下一轮改动甩在后面 —— 在照着做之前，
> 先 `rg` 一眼确认（尤其是常量值和文件位置）。最后一次全量核对是 **2026-10-17**，
> 2026-10-18 增补了「站点上线 + 相册原图不发布」两条结论。
> **2026-10-25 专项收尾**：已核对旅行日志框架、首页卡片、导航、标签及返回过渡；最终规则见两份 FEATURE 文档，历史试验见交互走查。此日期不代表重新全量审计或部署。
> **2026-10-28 Guatemala 专项**：新增 terrain 类型、私有输入/派生输出边界与异机接续说明，见 `FEATURE_GUATEMALA_TERRAIN_LOG.md`。
> **2026-11-05 文件分层**：四篇游记的人工内容在 `content/`、派生地图数据在 `generated/`；相册印章源 SVG 在 `assets-src/gallery-badges/`，说明见 `GALLERY_BADGES.md`。现状路径见 `handover.md` 与 `content/travel/README.md`。

## 读哪一份

| 我想… | 读这份 |
|---|---|
| 接手 / 看进度 / 判断还差什么 | `handover.md` |
| 知道某个功能长什么样、文件在哪、数据怎么流 | `ARCHITECTURE.md` |
| 知道「该怎么做」、哪些设计已锁死、哪些被推翻过 | `CONVENTIONS.md` |
| 加相册照片 | `GALLERY_ADDING_PHOTOS.md` |
| 改相册印章图形 | `GALLERY_BADGES.md` |
| 改首页卡片 / 总导航 / 标签 / 卡片确认与返回 | `FEATURE_HOME_NAVIGATION.md` |
| 改旅行日志公共框架 / 新增日志 | `FEATURE_TRAVEL_LOG.md` |
| 记录历史飞行航段、恢复缺失航班 | [FEATURE_FLIGHT_RECOVERY.md](FEATURE_FLIGHT_RECOVERY.md) 与 [航线档案录入说明](../content/travel/flights/README.md) |
| Flightly 单张地图、太平洋投影及跨切口大圆算法 | [FEATURE_FLIGHT_MAP.md](FEATURE_FLIGHT_MAP.md) |
| 改 Guatemala 三维地形日志 | `FEATURE_GUATEMALA_TERRAIN_LOG.md` |
| 编辑 Egypt 2026 原文、更新 GPS 或接入花窗 | [Egypt 2026 项目说明](../content/travel/egypt-2026/README.md) |
| 编辑日本见学记录帖、核对官方预约与地图地点 | [Japan Kengaku 资料说明](../content/travel/japan-kengaku/README.md) 与 [核对清单](../content/travel/japan-kengaku/RESEARCH.md)（复用公共游记框架及 Travel 卡片） |
| 2024 春季手写游记数字化、路线重建与交互初版 | `PLAN_FRANCE_2024_LOG.md` |
| 维护 Playground 的浮空日晷、花窗、站内入口及扩展 | [AtelierDuVitrail/README.md](AtelierDuVitrail/README.md) |
| 改巡礼页（`/travel/just-because`） | `FEATURE_PILGRIMAGE.md` |
| 查看全站交互走查与改进建议 | `INTERACTION_AUDIT.md` |
| 核对全站中英混排、引号与数字单位规则 | `TEXT_STYLE_AUDIT.md`（待用户定稿） |
| 想知道 2026-09 的原始设计意图 | `archive/`（**多已过时，只考古**） |

路径速查（都在本目录）：

```
handover.md                  进度与入口
ARCHITECTURE.md              系统现状
CONVENTIONS.md               守则与基线
GALLERY_ADDING_PHOTOS.md     相册 how-to
GALLERY_BADGES.md            相册印章 SVG 源与生成方式
FEATURE_HOME_NAVIGATION.md   首页、总导航、标签与卡片交互
FEATURE_TRAVEL_LOG.md        旅行日志公共框架与新增流程
FEATURE_FLIGHT_RECOVERY.md   航线档案、证据等级与恢复进度
FEATURE_FLIGHT_MAP.md        Flightly 地图范围、投影、大圆拆线与验证
FEATURE_GUATEMALA_TERRAIN_LOG.md  Guatemala 三维地形日志、数据边界与生成流程
FEATURE_PILGRIMAGE.md        巡礼页
AtelierDuVitrail/            花窗场景、素材、交互、扩展与验收
INTERACTION_AUDIT.md         全站交互走查与建议
archive/                     旧规划原稿 + Stitch 导出（8 MB）
```

## 三份主文档的分工（别写串）

| | 回答 | 不该出现 |
|---|---|---|
| `handover.md` | 现在做到哪了、下一步做什么 | 长期架构描述（会过期） |
| `ARCHITECTURE.md` | 系统**现在**由什么组成 | 时间线、待办清单 |
| `CONVENTIONS.md` | 规则、基线、决策与作废记录 | 目录树（会有一百行） |

一个功能只需要一处工程手册。首页、总导航与标签当前定稿见 `FEATURE_HOME_NAVIGATION.md`。旅行日志公共框架见 `FEATURE_TRAVEL_LOG.md`，Guatemala 地形日志见 `FEATURE_GUATEMALA_TERRAIN_LOG.md`，巡礼细节见 `FEATURE_PILGRIMAGE.md`；
ptes-2025 的细节散在 `ARCHITECTURE.md` §数据管线 与 `content/travel/README.md`。

## 改完之后，哪份文档要跟着改

| 你改了什么 | 必须同步 |
|---|---|
| 新增/删除路由（`app/**/page.tsx`） | `ARCHITECTURE.md` 路由树；`content/site/navigation.ts`；`CONVENTIONS.md` 导航项 |
| 新增/删除脚本、改 `prebuild` 链 | `ARCHITECTURE.md` 脚本清单；npm 入口或构建链变化时同步 `package.json` |
| 新增 trip（`content/travel/<id>/`） | `ARCHITECTURE.md` 数据管线；`content/travel/README.md`；blog 索引会自动多一条 |
| 改双语字段写法 | `ARCHITECTURE.md` §双语模型 + `CONVENTIONS.md` §四 + `lib/localized.ts` |
| 改 `public/` 目录归属 | `ARCHITECTURE.md` §`public/assets/` 布局（判据两条） |
| 改巡礼页的交互/常量 | `FEATURE_PILGRIMAGE.md`（§5 实现 / §6 不变量）；**常量值以代码为准** |
| 设计基线（配色、容器、缩放） | `CONVENTIONS.md` §二（锁死项，改之前先问用户） |
| 改发布流程 / CI / 部署状态 | `handover.md` §4；`.github/workflows/deploy.yml` |
| 改首页/导航/标签/卡片交互 | `FEATURE_HOME_NAVIGATION.md`；交互验收追加 `INTERACTION_AUDIT.md` |
| 改旅行日志公共骨架/入口幕布 | `FEATURE_TRAVEL_LOG.md` |
| 改 Playground 布局、光影、交互或花窗内容 | [AtelierDuVitrail](AtelierDuVitrail/README.md) |
| 改 Guatemala 地形、镜头、照片弹窗或数据管线 | `FEATURE_GUATEMALA_TERRAIN_LOG.md`；涉及公共骨架时同时更新 `FEATURE_TRAVEL_LOG.md` |
| 本轮做了什么 | `handover.md` 当前状态；最终规则落到对应 FEATURE；试验和验收留在 `INTERACTION_AUDIT.md` |

## 这份索引是怎么核对出来的

2026-10-17 的整理不是重写文档，而是**把每一条断言拿代码对一遍**，删掉重复段落，
把「时间线」和「现状」分开。核对用的命令（下次整理照抄）：

```bash
find app -name page.tsx                 # 路由树
ls scripts/ && node -e "console.log(require('./package.json').scripts)"
ls components/*/ lib/ lib/travel        # 目录职责
find public/assets -maxdepth 2 -type d  # 资产归属
find content -maxdepth 2                # 内容布局
git status --short                      # 未提交规模
```

当次修掉的主要错漏：

- `/gallery` 路由早已删除，但三处文档仍写「保留双语、已退出导航」；
- `CONVENTIONS.md` §5.1 把 `.workbuddy/check-cjk-spacing.mjs` 当成现役 linter，其实脚本已随 `.workbuddy/` 清理消失；
- `bilingualBases` 已改成由 `navItems` 推导，文档还写「手工维护」；
- `ARCHITECTURE.md` 的 `scripts/` 只列了 6 个（实际 14 个），`components/travel/` 漏了三个 `Pilgrimage*`；
- `FEATURE_PILGRIMAGE.md` 的 `FOLLOW_ZOOM_DELTA` 写 5 / 4，代码是 **2 / 2.5**；
- `GALLERY_ADDING_PHOTOS.md` 的路径（`public/assets/gallery/`）与字段名（`place_en`）全是旧版，第一步的 `GalleryPhoto/` 已不存在；
- `handover.md` 的基线 commit（`9281bd9`）过期，实际 HEAD 是 `cb5cfd1`。

## 约定

- **中文写、代码块用英文**；文件名全大写表示「定稿」，`FEATURE_` 前缀表示「单功能深文档」。
- 不写「TODO: 待补充」的空壳小节 —— 没内容就不建标题。
- 提到某个常量/路径时，**带上文件位置**，方便下一个 agent 一 `grep` 就到。
- 归档代替删除：作废的结论写进对应文档的「已作废」表，而不是抹掉 —— 否则下一轮会有人重新犯同一个错。
