# Flightly 航线档案

原始票据截图留在本地 assets-src/flight-evidence/，由 .gitignore 排除，不提交到公开仓库；结构化记录只保留已筛选的航线字段、来源说明及哈希，网页只接收派生的公开地图数据。

这里是个人飞行记录的人工数据源。中英文 Travel 页的 Flightly 章节由服务端读取索引，筛选历史航段后只向浏览器传递地点名称、投影坐标、航线几何、年份聚合和目的地 ID；原始档案与证据不放入 public，不作为客户端 props。

`airports.json` 保存 2026-12-01 OurAirports 公共领域坐标快照的下载地址、哈希及机场来源页。旧湛江 CN-0439 与吴川 ZGZJ 按航段 AirportIdentity 分开；不能只按当前 ZHA 定位。

地图从正式 `journeys[].legs` 派生历史航线，以档案最新 updatedOn 为快照日；显式 scheduled 的预订即使日期已过也不自动转为历史。研究候选、无效／退票记录不画线，6 段待出行仍单列。

2026-12-02 补充 `departureYear` 整数年份及来源；缺少具体日期仍保留 null。年份优先取当地起飞日期，其次明确 departureYear 或关联旅行的 date.year；不得把记录整理日期当作飞行年份。深圳—浦东路线回忆已撤销，更正信息留在 corrections。

新增 `route-memories-2026-12-01.json`，通过索引的 `routeMemories` 单独登记 12 条本人确认的路线回忆，不作为具体航段。日期、航班号、航司、时刻和是否直飞保留 null；单向／往返只记在 journeyType 或 groupJourneyType，不推定每条各飞一次。罗马至香港可画城市对示意线，但 2014 回程 legs 仍为 null，不补成 FCO-HKG 直飞。

按用户要求核对主要机场后，本批城市占位点已替换为罗马菲乌米奇诺 FCO、首尔仁川 ICN、新加坡樟宜 SIN、吉隆坡国际 KUL、沈阳桃仙 SHE、贵阳龙洞堡 KWE、杭州萧山 HGH、呼和浩特白塔 HET。仁川由用户明确确认；白塔根据用户确认早于 2026-11-26 转场定位于旧址，不套用盛乐坐标。其他主要机场为按用户指示的城市映射，来源证明名称／代码与坐标，不证明个人某日航班。具体日期、航班号、航司与中转情况仍为空。

`airports.json` 的 cities 历史保留 GeoNames 城市代表点来源，用于未来仍未确认机场的回忆；当前没有城市占位点实际显示，页面也不显示无关的 GeoNames 署名。香港—上海回忆已由本人确认对应已有的 2026-07-29 MU510 HKG-PVG 和 2026-08-02 MU509 PVG-HKG，回忆补充 departureYear=2026 与 relatedLegIds，不另增航段或计数。深圳—浦东回忆已由本人撤销；虹桥回忆年份为 2009，每段方向待确认状态不变。


81 个正式历史航段与 12 条路线回忆合成 57 条地图连线，涉及 51 个机场位置（50 个 IATA 代码，旧／新湛江分开）；8 条连线仅由回忆补入。既有虹桥与香港—浦东记录不重复计数；仅有回忆的新线 count=0，表示具体乘坐次数未知，不进入航段总数。正式记录仍为 87 段，其中历史 81、待出行 6。


机场弹窗按用户要求统一展示不分方向的 Travel history（中文“旅行记录”）：所有地图连线的对端放在同一份 connections 清单，按地点 ID 去重。不分进出港或方向已知／未知，不新增或改写原始航段，也不把这份关联清单当成实际反向乘坐证明；只向客户端提供公开地点 ID。

2017 年补充港龙 KA 的 HKG-TPE、KHH-HKG 两条已乘坐路线回忆，departureYear=2017；时间仅记晚间不确定回忆。班号与确切日期／时刻留空，KA482、KA455、KA457 的参考资料单独放 research.taiwan2017，不当作本人航班。两机场对已有其他年份资料，地图仍为 57 连线／51 落点，正式历史计数仍 81。

## 目录

```text
content/travel/flights/
  index.json               旅行文件及路线回忆索引
  airports.json            机场与城市代表坐标、来源
  route-memories-2026-12-01.json  无具体航班细节的路线回忆
  2014-europe.json          2014 年欧洲家庭自由行
  2023-eva-hong-kong-taipei-chicago.json  长荣 HKG-TPE-ORD 去程两段
  2023-southwest-chicago-new-york.json  西南航空 MDW-LGA 往返两段
  2024-chicago-boston.json  行程单中的 ORD-BOS 往返两段
  2024-chicago-paris.json   行程表中的 ORD-CDG 往返两段（DL 航班号）
  2026-copa-chicago-rio.json  2026 年 12 月 ORD-PTY-GIG 往返四段（待出行）
  2026-cairo-aswan.json     2026-11-20 SM135 CAI-ASW 一段
  2026-gol-brazil-domestic.json  2026 年 12 月 GIG-IGU、IGU-CGH 两段（待出行）
  2025-frontier-new-york-chicago.json  Frontier 邮件中的 JFK-ORD 一段
  united-activity-2025-2026.json  United CSV 导入的 12 个航段
  alaska-activity-2025-2026.json  Alaska 活动摘录中的 3 个航段
  umetrip-history-2017-2026.json  航旅纵横截图中的 37 个去重航段
  document-itineraries-2025-2026.json  10 份 PDF 与 AA 邮件导入的 17 个新航段
  README.md                录入与读取说明
```

一趟旅行一个 JSON 文件，在 `index.json` 的 `trips` 数组登记唯一 `id` 和相对此目录的 `file`。文件名使用小写英文与连字符，如 `2014-europe.json`。只知道大致年代时也保留原始记忆，不为了文件名补造日期。索引顺序是录入顺序，不代表精确飞行日期顺序。

跨旅行的活动导出可作为 `kind: "activity_import"` 批次登记在同一个索引中。尚未核实旅行归属时，每个航段单独保存为 `kind: "ungrouped_flight"` 的 journey；导入批次不是一趟旅行，不能用于旅行次数统计。

航旅纵横等跨旅行历史列表使用 `kind: "history_import"`，每个不同日期、航班号和起终机场的航段单独保存；滚动截图重叠只追加来源，不重复计数。

跨旅行票据批次使用 `kind: "itinerary_import"`。已有航段保留原 ID 和归档文件，新票据作为额外来源附在原航段；批次 `research.mergedExistingLegs` 定位这些航段，不在 `journeys[].legs` 复制。导入批次不能直接作为旅行次数。

## 记录规则

1. 先保存本人回忆；具体日期、机场或航班号未知时填 `null`，可另存年份或大致时间段。
2. `journeys` 表示去程、回程等行程，`journeys[].legs` 才是实际飞行航段。一次中转拆成两段；往返分别记录；同一路线飞过多次也保留每一次。
3. `self_reported` 表示本人提供的信息；`accepted_reconstruction` 表示本人认可的重建。证据等级按字段保存，不将推定展示为票据核实。
4. 网络查到的候选与参考班表放入 `research`，每条依据通过 `sourceIds` 指向 `sources`。只有候选时不生成正式航段。
5. 本人要求先留空的行程，保留 `status: "unresolved"`、`legs: null`，并用 `recoveryDisposition.status: "deferred_by_user"` 记录暂缓；已有研究保留，后续按用户意愿再继续。
6. 原始记忆与更正都保留；来源日期不能用作本人乘坐日期。共享代码不能重复计算为另一次飞行。
7. 页面可用的显示文字采用 `{ "en": ..., "zh": ... }`；原始记忆、研究笔记与引用保留原语言。未知字段不生成虚假的时间、机型、注册号或坐标。
8. 文件中的明确航班活动使用 `documented_activity`，按字段记录来源；日期列只有 `Transaction Date` 时需确认含义。本人确认后可用 `user_confirmed_source_date` 写入 `localDepartureDate`，并保留原列名、值、行号和文件 SHA-256。
9. `flightCarrierIata` 表示来源航班号的航司前缀，不自动等于实际执飞航司；没有承运信息时 `operatingCarrierIata` 留空。积分和奖励里程不是实际距离，PQF 为零也不能作为删除航段的依据。
10. 行程单截图使用 `documented_itinerary`，计划时刻写入 `scheduledDepartureLocal` 与 `scheduledArrivalLocal`，实际时刻仍留空。时刻使用机场当地时间，并记录 IANA 时区；行程单本身不证明实际乘坐、最终运行状态或是否改签。截图证据放在 `assets-src/flight-evidence/`，不会作为公开 URL 自动发布。
11. 历史列表截图使用 `documented_history`；来源没有区分计划／实际时刻时，只写 `displayedDepartureLocal`、`displayedArrivalLocal`，计划和实际时刻留空。分组日期继承、到达次日标记分别记录字段依据。应用的“已结束”状态不自动等于独立核实已登机。
12. “无效／已退票／已换开”条目只存 `research.excludedRecords`，不生成正式航段，也不继承相邻有效记录的日期。保留机场当时名称与航站楼；机场搬迁时用物理机场标识区分，不能只凭 IATA 代码套用现址坐标。
13. `completionStatus: "user_confirmed_flown"` 单独记录本人确认已乘坐，不改变原证据类型，也不把计划时刻升级为实际时刻。确认范围由来源限定，不推广到用户未确认的其他航段。
14. PDF 来源保留原路径、SHA-256、相关页码；包含其他乘客时只采用本人行程。票面省略年份时逐字段标明年份解释依据。明确但尚未映射代码的执飞方写入 `operatingCarrierNameAtBooking`，`operatingCarrierIata` 仍可为空；票面机型写入 `scheduledAircraftType`，不当作实际机型。
15. 未来预订保存 `completionStatus: "scheduled"` 和判断日期 `completionStatusAsOf`，不沿用其他批次的已乘坐确认。计划机型仅给代码时使用 `scheduledAircraftCode` 保留原值；航班日期过去后也不能自动改为已乘坐。

读取网页数据时，从 `index.json` 加载各旅行文件，再只提取正式 `journeys[].legs`。`completionStatus: "scheduled"` 的未来预订在待出行中单列，不进入“飞过的航线”地图或已乘坐统计。回程仅有起终点时不能画成一个直飞航段；参考班表也不能用于实际飞行时长和延误统计。

## 当前记录

2014 年欧洲旅行保留本人认可的去程 SU213（HKG → SVO）接 SU2460（SVO → CDG），日期未知。罗马至香港的回程按本人要求暂缓恢复，正式航段留空。

United 活动导出已导入 12 个有文件来源的航段，日期范围为 2025-04-01 至 2026-11-27。本人已比对确认日期列为飞行日期，起降时间、机型及实际执飞航司仍未知。

2024 年芝加哥—波士顿往返从行程单截图录入两段，保留日期、计划时刻与显示时长。另有 Frontier 邮件中的 2025-11-04 JFK-ORD 一段，用户已确认美式日期含义，计划时刻为 11:00-12:45，显示时长 2h45m。

9 张航旅纵横截图已录入 37 个不同航段，覆盖 2017-08-14 至 2026-08-02。42 次有效卡片观察中有 5 次重叠；另保留 3 条无效项供追溯，不计入航段。原图无修改保存在 `assets-src/flight-evidence/umetrip-history-01.png` 至 `09.png`，每份来源附 SHA-256。

2024 年 3 月芝加哥—巴黎往返从用户行程表录入：3 月 13 日 DL8417 ORD-CDG，计划当地 18:30 出发、14 日 08:25 到达；3 月 25 日 DL8494 CDG-ORD，计划当地 13:10-16:20。保留原航班号星号及 Economy Light (E)，实际执飞信息未提供，不补造或重复计数。

Alaska 活动摘录已录入 3 段：2026-06-24 AS823 SEA-NRT、同日 AS587 ORD-SEA，以及 2025-03-24 AS123 ORD-ANC。用户已确认来源日期为当地起飞日期；保留 Q/S/X 后缀及无列名数值原文，未将数字视为实际距离。AS123 后续日历来源补充计划 09:00 起飞（用户确认芝加哥当地时间）、显示时长 6h55m；据此推算安克雷奇同日 12:55 到达，日期和到达时刻明确标为推算。日本行程 PDF 又补充 AS587 当地 08:02-10:40、AS823 当地 13:30 至次日 16:00，明确前两段为同一预订、西雅图计划中转 2h50m；仍保留原航段，不复制。所有实际起降时刻未知。

2023-09-02 长荣 HKG-TPE-ORD 行程单录入两段：BR868（13:40-15:25，1h45m）与 BR56（20:00-20:45，13h45m），均为机场当地计划时间。台北计划中转 4h35m，抵达芝加哥仍为当地 9 月 2 日。两段 Class S，明确 Operated by EVA AIR，实际执飞航司字段按行程单记为 BR；实际运行时刻仍未知。原图及 SHA-256 已保留。

10 份 PDF 与 2026 年芝加哥—波士顿 AA 邮件共提取 24 个航段条目，新增 17 段、为既有 7 段补充来源。新增覆盖柬埔寨回程、国泰 ORD-HKG 往返、日航 CAN-HND-ORD、危地马拉往返、国泰 HND-HKG、台湾开放式往返、泰国往返及 AA ORD-BOS 往返。用户明确确认本批票据均实际乘坐，24 段各自标记 `user_confirmed_flown`；此前其他航段的完成状态未改变。所有票据时刻仍按计划保存。

Copa 巴西往返票据新增 4 个未来预订航段：2026-12-09 CM236 ORD-PTY、CM486 PTY-GIG（10 日到达）；2026-12-20 CM872 GIG-PTY、CM228 PTY-ORD。按记录日 2026-12-01 标为待出行，去回程计划中转 4h48m / 1h29m，票面计划机型代码原样保存，不计入已乘坐统计。

开罗—阿斯旺预订截图新增 2026-11-20 SM135 CAI-ASW，当地计划 18:20-19:40。17:50 是明确标注的最晚登机时间，单列 `scheduledLastBoardingLocal`；不作为起飞时间。原图及 SHA-256 已保存，实际运行时刻与执飞航司未知。

GOL 葡语行程单新增两个待出行航段：2026-12-12 G31866 GIG-IGU，当地 16:10-18:25；2026-12-15 G31279 IGU-CGH，当地 12:35-14:15。订座等级 M / O，计划机型按原文保存。座位栏“未确认”只指座位；圣保罗目的地保留票面 CGH，不替换机场或补造返程。

后续同一 GOL 行程截图已作为两段的额外来源合并，原 PDF 与航段 ID 保留，不重复计数。截图的日期、时刻、时长、等级和计划机型均一致；年份沿用 PDF 明确的 2026 年，截图本身未写年份。原图及哈希留存于证据目录。

2023 年西南航空邮件新增 MDW-LGA 往返：12 月 20 日 WN2124，13:35-16:35，2h；12 月 27 日 WN255（原文 0255），21:25-22:55，2h30m。均为当地计划时刻，Wanna Get Away 产品原文保留。MDW 与 ORD、LGA 与 JFK/EWR 分别保存，机场层面闭环。

用户确认 BUD-NGB-CAN 及上航／东航执飞语境后，已有 FM898 / MU5237 两段追加本人说明和网上班表来源，不新增航段。FM898 日期覆盖的冬季班表为 3 月 23 日 19:55 至 24 日 13:55，MU5237 历史索引为 24 日 16:50-19:10；宁波计划中转 2h55m，全程 16h15m，与预订摘要一致。执飞方 FM / MU 按本人说明结合航班计划对应，计划机型与实际机型分开；MU5237 的历史索引和原页无日期不同版本的限制均保留。

档案当前共 87 个航段：37 个历史列表记录、15 个活动记录、33 个行程单记录与 2 个认可的重建，其中 24 段有本人确认的乘坐状态、6 段为待出行预订；2014 回程不计入。不同证据状态应在统计中区分，不把截图显示时刻用于实际飞行时长或延误统计。

逐次访谈一次只问一个问题。先询问下一趟想记录的飞行，再根据线索逐步补全；不继续追问已暂缓的罗马回程。

数据与来源核对、工程约定见 [飞行记录恢复手册](../../../structure_file/FEATURE_FLIGHT_RECOVERY.md)。目录中不放 `card.json`，因此不会被现有 Wanderlogue 索引识别为游记。
