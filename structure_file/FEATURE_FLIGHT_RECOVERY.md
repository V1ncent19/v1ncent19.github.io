# 飞行记录恢复

更新：2026-12-02。资料恢复与 Flightly 地图已接入，未发布本轮改动。

## 数据入口

`content/travel/flights/` 为人工航线档案目录，`index.json` 登记每趟旅行文件；录入说明见同目录 `README.md`。`2014-europe.json` 保存首趟恢复中的旅行。以后按旅行增加同结构 JSON，并登记索引。原始记忆、更正、用户认可与网络来源都保存在同一文件中，可逐字段追溯。研究文本保留原语言；供界面展示的 `label` 使用 `{ en, zh }`。

## 2026-12-02 港龙航空台湾回忆

本人明确 2017 年乘过 HKG-TPE、KHH-HKG，航司为港龙，可能在晚间；月份、日期、时刻及班号未知。作为两条 self_reported 路线回忆加入 route-memories-2026-12-01.json，年份与 KA 航司来自本人；operatingCarrierIata、flightNumber、准确日期／时刻与 nonstop 均不据研究推断。晚间仅记 uncertain_recollection，且不强行解释为起飞或到达时段。

研究候选：KA482 HKG-TPE 的 2017-09-30 旅客记录为 18:35-20:15；KA455 KHH-HKG 的 2017-03-27 旅客记录为 19:20-20:50；主办方 2017 年 9 月 26 日摄影团计划使用 KA457 KHH-HKG 21:25-22:55。2017 夏季旅行社价单列出 KA486／KA482 为台北适用航班，支持当期航班存在但没有提供时间。前两个时刻为搜索索引中的公开个人日志，直页未能访问，时间类型不明；KA457 原始主办方网页已打开核对。不得把他人的日期或班次写成本人记录，也不据有限候选认定穷尽全年晚班。研究来源、参考日期与访问限制保存在 research.taiwan2017 和 sources。

两条路线已有其他年份的机场对，未新增几何、正式航段或计数，只新增 2017 年份覆盖。当前 81 历史航段 + 12 回忆仍为 57 连线／51 落点。

## 2026-12-01 路线回忆补充

用户要求先补地图、航班信息留空：罗马→香港，深圳↔首尔、沈阳、贵阳、上海（两机场），香港→新加坡，吉隆坡→香港，香港↔上海，深圳→杭州、呼和浩特。按物理机场或城市对记录为 11 条 route_memory，存于 route-memories-2026-12-01.json，通过 index.routeMemories 读取，不生成新 journeys[].legs。

日期、航班号、航司、起降时刻、是否直飞与机场未知项留空；单向／往返按原话记录，上海两机场的各段方向尚未知，不能据此生成四个确定航段。罗马回程只新增 mapRouteMemoryId，原 legs:null 与未解决的航班细节保留。未用研究候选自动补机场、中转或航司。

地图对机场未明的地点使用 GeoNames 城市点，并明确提示“机场待确认”；具体机场的坐标规则保持不变，旧／新湛江仍分开。已有 SZX-SHA、HKG-PVG 覆盖两条回忆，路线与计数不重复。新增地图连线 9 条，共 58 条、51 个落点；原 87 个正式航段计数不变。

随后按用户指示核实主要机场，城市占位点更新为 FCO、ICN、SIN、KUL、SHE、KWE、HGH、白塔 HET。仁川由用户本人确认；白塔由本人确认早于 2026-11-26 转场，再结合东航转场公告定位旧址。机场字段标记本人确认或按指示映射，保留原城市映射和来源，不将官网查询当成个人乘坐票据。日期、航司、航班号和中转仍未知。

## 当前结论

- 用户认可去程重建为俄航 SU213：HKG → SVO，接 SU2460：SVO → CDG。
- 年份 2014、暑假、家庭出游来自本人回忆；用户已确认是自由行。具体日期未知，不默认填 7 月、8 月或任何日期。
- 四小时中转是约数。参考时刻组合得到约三小时半，存在差异；参考时刻仅留在 `research.scheduleReferences`，没有写成用户所乘航班时刻。
- 回程为罗马出发、香港晚间到达；用户已更正为不记得是否中转。回程航段、航司、机场细节及航班号未恢复。
- 用户此前要求回程细节先留空，`recoveryDisposition.status` 仍为 `deferred_by_user`，`legs` 为 `null`。现授权由独立 route_memory 画罗马至香港的城市对示意；不据此认定具体机场、直飞、航司或班号，不再主动追问此段。去程两段重建继续保留。
- 用户较倾向回程直飞，但具体画面不清；仅记为不确定线索，不将 `nonstop` 改为 `true`。国泰 CX292 保留为候选，夏季旅客资料为中午出发、次日清晨抵港，仍与晚间抵港冲突。未找到当年其他罗马至香港定期直飞客运航司的证据，不将此写成穷尽性排除。
- 用户提出回程同样经莫斯科乘俄航的假设。已在 `research.returnHypotheses` 保存 SU2403（FCO 12:40 → SVO 18:10）接 SU212（SVO 20:15 → HKG 次日 09:45）的参考组合。两段来自不同夏季日期的行程计划及旅客记录；时间可衔接，但上午抵港与用户记忆冲突，因此没有写入正式回程 `legs`。
- 新增晚间抵港的待核实路线：阿联酋 FCO → DXB → HKG（EK96 接 EK380，香港参考 21:05 抵达）和卡航 FCO → DOH → HKG（罗马前段待核，末段 QR816 参考 20:40-20:50 抵达）。均未确认用户乘坐；资料日期、计划与实际时间的限制详见 JSON。QR816 的 CX9200 仅为共享代码，不能算成国泰罗马直飞。
- 用户问及 ITA Airways，核对 IATA 资料后排除其在 2014 年实际执飞的可能（2021-10-15 才开航）。旧意大利航空 Alitalia 单独列为未查到 2014 罗马至香港直飞证据；不把用户提问当成乘坐记忆，也不以此排除意航参与其他转机行程。

## 后续消费规则

### United 活动 CSV 导入

`content/travel/flights/united-activity-2025-2026.json` 为 `activity_import` 批次，从用户提供的 `United-My Activity.csv` 提取全部 12 条 Airline 活动并登记统一索引，日期覆盖 2025-04-01 至 2026-11-27。原文件保留在用户 Downloads，没有复制积分字段进航线档案；每段保留原描述、日期、CSV 行号和来源文件 SHA-256。

用户先询问日期是否为付款日，随后比对确认“就是飞行日期”。因此以 `user_confirmed_source_date` 写入 `localDepartureDate`，同时保留原始 `Transaction Date`。CSV 没有到达日期或起降时刻，不能补造；来源航班号前缀记为 `flightCarrierIata`，实际执飞航司保持未知。每条活动先单独归为 `ungrouped_flight`，不凭同日或机场衔接自动认定联程。

记录状态为 `documented_activity`，区别于 2014 年的 `accepted_reconstruction`。校验逐行比对 12 个航班号、机场、日期及原始行号，不用 PQF 是否为零过滤，也不将奖励里程作为飞行距离。

### 2024 年芝加哥—波士顿行程单

`content/travel/flights/2024-chicago-boston.json` 从截图逐项转录两段：2024-06-28 UA378 ORD → BOS（13:57-17:32，2h35m）及 2024-07-03 UA357 BOS → ORD（15:17-17:05，2h48m）。日期与时刻按机场当地计划安排保存，两个方向均 Nonstop。芝加哥与波士顿的时区解释与显示时长一致，实际起降时刻、执飞航司和机型未知。状态为 `documented_itinerary`，截图本身不证明实际登机或最终运行状态。

原截图无修改留存在 `assets-src/flight-evidence/2024-chicago-boston-trip-summary.png`，SHA-256 与来源记录相符；没有放入 `public/` 或连接到页面。罗马回程仍暂缓。已完成飞行统计应将未确认乘坐的行程单记录单列。

### 通用规则

Frontier 邮件摘录另存 `content/travel/flights/2025-frontier-new-york-chicago.json`：用户确认 11/04/2025 为 2025-11-04，JFK → ORD，数字航班号 1043，按邮件品牌补前缀为 F91043，计划当地 11:00-12:45，时长 2h45m。前缀为品牌推定、实际执飞航司未知；时区映射后时长一致。未据此认定它与现有 2025-10-31 ORD-EWR 必属同一趟旅行，也未补造返程。

### 航旅纵横历史列表截图

`content/travel/flights/umetrip-history-2017-2026.json` 为 `history_import` 批次，9 张截图共 42 次有效卡片观察，合并 5 次重叠后录入 37 个 `documented_history` 航段，覆盖 2017-08-14 至 2026-08-02。按日期、航班号和起终机场去重，同一航班号不同日期不会合并；每段暂为独立 `ungrouped_flight`，不据同日衔接自动统计为一趟旅行。

五段日期继承同日分组：MU5237（2026-03-24）、MU2452（2021-07-09）、CA8254（2022-09-22）、MU5344（2022-02-16）、MU5336（2023-02-18）。FM898（2026-03-23）与 HU7713（2023-06-25）按明确 `+1` 保存次日到达。截图未区分计划与实际时刻，仅填 `displayedDepartureLocal` / `displayedArrivalLocal`，两类时刻字段均保留 `null`。乌鲁木齐航空时刻按北京时间 `Asia/Shanghai` 解释，不使用新疆民间时区。

截图里的旧“湛江”和“湛江吴川”分别保存 `zhanjiang-old` 与 `zhanjiang-wuchuan` 物理机场标识，保留 IATA 代码 ZHA，不套用同一坐标。暹粒吴哥国际按机场官网映射为 SAI，航站楼原文 `I` 不改成 T1。MU5237 到达广州白云 T3 同样按截图保存。机场核对链接及摘录／原页访问方式写入来源，不作为当日航班运行证明。

截图 2 的 CZ3465（已换开）、CZ3153（已退票）、ZH9106（无效且底部遮挡）仅保存在 `research.excludedRecords`，日期未知，不继承上方 2017 年日期，不进入正式航段。9 张原图保存为 `assets-src/flight-evidence/umetrip-history-01.png` 至 `09.png`，SHA-256 随来源保存；重叠卡片保留多个来源引用，无法识别的顶部裁切碎片不补造记录。

应用“已结束”为来源状态，未另行核实实际登机。不同证据等级、显示时刻与实际时刻必须分开使用。

### 2024 年芝加哥—巴黎行程表

`content/travel/flights/2024-chicago-paris.json` 保存用户提供的两段：2024-03-13 DL8417 ORD → CDG，18:30 至 3 月 14 日 08:25；2024-03-25 DL8494 CDG → ORD，13:10-16:20。均为当地计划时刻、Economy Light (E)，状态为 `documented_itinerary`。年份来自用户，星期与日期一致；回程按无跨日标记解释为当日到达，时区按具体日期处理夏令时。未从钟面差补写飞行时长。

原文 `DELTA 8417*` / `DELTA 8494*` 与星号保存在来源记录；脚注、实际执飞航司和执飞航班号缺失，因此只规范化为 DL 航班号，不推定承运人，不增加额外共享代码航段。实际起降时刻、机型、注册号和未明示的直飞状态留空。来源为用户消息摘录，没有捏造原始附件。

### Alaska 活动摘录

`content/travel/flights/alaska-activity-2025-2026.json` 新增三个 `documented_activity` 航段：2026-06-24 AS823 SEA-NRT（Q）、2026-06-24 AS587 ORD-SEA（S）、2025-03-24 AS123 ORD-ANC（X）。用户明确确认三行日期为当地起飞日期，记录为 `user_confirmed_source_date`，原日期、描述、Credited 状态及来源行号保留。后续 PDF 已补 AS587 / AS823 计划时刻与到达日期（见票据批次），所有实际运行时刻仍未知。

用户另提供 AS123 的 Outlook 日历摘录：2025-03-24，09:00、6h55m，并确认 09:00 是芝加哥当地计划起飞时间。按日期、航司航班号和路线合并为原航段新来源，保留原 `sourceRecord`，日历逐项摘录放在 `additionalSourceRecords`，不增加航段。日历时长解释为计划时长 415 分钟，按 America/Chicago → UTC → America/Anchorage 推算同日 12:55 到达；`scheduledArrivalLocal` 和 `localArrivalDate` 均标为推算，未将其写成日历原文或实际到达。Outlook URL 仅留作来源定位，未访问用户个人日历。

Q/S/X 原先按描述后缀解释为订座等级并标注依据，后续 PDF 确认前两段 Main (S/Q)，不据候补列表推断升舱。无列名数值仅保存为来源字符串，不作为实际距离、时间、价格或特定积分列。未提供积分计划名称，不以 Alaska 品牌认定来源账户归属。同日两段已由 PDF 确认为同一预订的中转行程；AS123 ORD-ANC 与已有 2025-04-01 UA123 ANC-ORD 为独立记录，没有自动建立旅行归属。

### 2023 年长荣香港经台北至芝加哥行程单

`content/travel/flights/2023-eva-hong-kong-taipei-chicago.json` 保存 2023-09-02 同一去程两段：BR868 HKG T1 → TPE T2，13:40-15:25，1h45m；BR56 TPE T2 → ORD T5，20:00-20:45，13h45m。两段起降日期均由来源明确印为 02Sep2023，抵芝加哥仍为当地 9 月 2 日。时区核对显示时长一致，台北计划中转 4h35m；不以此记录实际飞行或等待时长。

两段订座等级 S，来源明确 Operated by EVA AIR / Marketed by EVA AIR，故行程单的 `operatingCarrierIata` 保存为 BR，并标注 `mapped_from_explicit_operated_by_airline`，不再一律留空。Booking status OK 仍只表示来源订座状态，实际起降、机型、注册号及最终登机情况未知。原图无修改保存在 `assets-src/flight-evidence/2023-eva-hong-kong-taipei-chicago-itinerary.png`，SHA-256 与字段来源一并保存；底部裁切碎片不补造其他航段。

### 10 份 PDF 与 2026 年 AA 波士顿邮件批次

`content/travel/flights/document-itineraries-2025-2026.json` 使用 `kind: "itinerary_import"`，10 份 PDF 和 1 份用户邮件摘录共 24 个航段条目。新增 17 段，7 个已有航段仅在原文件追加来源和明确支持的计划字段；合并清单保存在 `research.mergedExistingLegs`，不会重复计入 `journeys[].legs`。

| 来源 | 新增 | 合并既有 |
|---|---|---|
| 25Cambodia/Flight.pdf | K6928 SAI-SZX，2025-08-21 至 22 日 | K6929 SZX-SAI，2025-08-15 |
| Cathay_Ticket.pdf | CX801 ORD-HKG，2025-06-15 至 16 日；CX806 HKG-ORD，2025-09-15 | — |
| Itinerary information2025-05-10.pdf | — | HB322 / HB341，仅采用第 2 页本人票据 |
| BUD-NGB-CAN.pdf | — | FM898 / MU5237，摘要仅支持最初起飞和最终到达计划时间 |
| CAN-HND-ORD.pdf | JL88 / JL10，2026-04-01 至 02 日，经 HND | — |
| 26Guatemala/AA.pdf | AA2695 / AA1165 / AA1603，2026-05-27 至 28 日，ORD-CLT-MIA-GUA | — |
| Avianca.pdf | AV321 / AV408，2026-06-02，GUA-SAL-ORD | — |
| 26JapanVisa/.../Flight.pdf | CX543 HND-HKG，2026-07-02 | AS587 ORD-SEA 与 AS823 SEA-NRT，6 月 24 日至 25 日 |
| CIflight.pdf | CI910 HKG-TPE，2026-08-07；CI935 KHH-HKG，2026-08-17 | — |
| 26Thai/...booking-details.pdf | SL361 / SL360，2026-07-25 / 29 日，HKG-DMK 往返 | — |
| 用户 AA 邮件 | AA3325 ORD-BOS，2026-05-02 08:05-11:32；AA425 BOS-ORD，2026-05-03 19:40-21:50 | — |

用户明确回答本批票据“都实际乘坐过”。上述 24 段标记 `completionStatus: "user_confirmed_flown"`，确认来源范围限定到本批；原证据类型保留，计划时刻不变成实际时刻。此前其他航段没有追溯套用此确认。

所有 10 份 PDF 已提取文字并查看相关完整页面。扫描件和字体编码异常的行程逐页视觉转录。Cathay 的年份结合 19Apr25 开票及文件语境解释，JAL 年份结合 07MAR26 和星期，CX543 年份依同一预订中已确认的 AS 日期，泰国年份依用户的 26Thai 路径语境与星期；逐字段标明解释依据。CX0801/CX0806、JL0088/JL0010 规范化去前导零，来源保留原号。

AS587 计划 08:02-10:40，来源明确 Operated by Alaska；AS823 计划 13:30 至次日 16:00，原文 `Alaska As Hawaiian Airlines` 只保留文字，未强行转换未知的执飞代码。AV321、AV408 同样保留明确 TACA / Avianca Costa Rica 原文，代码待核实。柬埔寨票据的 Airbus A321-100/200 存 `scheduledAircraftType`，不覆盖未知实际机型；高雄航站楼 `I` 原样保留。台北／高雄为开放式往返，NRT／HND 分开保存，不添加两机场之间的飞行。

10 份 PDF 原件继续留在用户目录，来源保存绝对路径、SHA-256、页数与相关页码；未将证件、订位密码、票号、联系方式、付款信息或其他同行乘客资料录入航线字段。`itinerary_import` 不是一趟旅行，不用于旅行次数统计。

### 2026 年 12 月 Copa 巴西未来预订

`content/travel/flights/2026-copa-chicago-rio.json` 保存用户提供的 `26Brazil/Transport/COPA_AIR.pdf` 四段：12 月 9 日 CM236 ORD-PTY（07:35-14:00，5h25m）、CM486 PTY-GIG（18:48 至 10 日 04:00，7h12m）；12 月 20 日 CM872 GIG-PTY（01:30-06:37，7h07m）、CM228 PTY-ORD（08:06-12:46，5h40m）。全部为当地计划时刻，时区换算与票面显示时长一致，PTY 计划衔接为 4h48m / 1h29m。

相对记录日 2026-12-01，这四段均为未来预订，保存 `completionStatus: "scheduled"` / `completionStatusAsOf: "2026-12-01"`，不沿用上一批用户“都实际乘坐过”的确认，不进入历史飞行地图或已乘坐次数。时间经过后也不自动标成已乘坐。来源 09 Nov 2026 是出票／邮件日期，不作为飞行日期。

PDF 已提取文字并渲染核对第 1—2 页。CM228 航班日期与显示时长位于第 1 页，起降时刻及机型续于第 2 页；按同一航段配对保存。各段明确 Flight Operated by 后是 Copa Airlines 图片标识，视觉核对后执飞航司保存 CM，标为图形标识映射。票面设备代码 738 / 7M9 / 7M9 / 7M8 保存为 `scheduledAircraftCode`，不补写型号名或实际机型。经济舱明确，订座等级、航站楼、实际时刻及注册号未知。来源保留原绝对路径、SHA-256 与页码，未导入订位码、票号、常旅客号或支付资料。

### 2026 年开罗至阿斯旺 SM135 预订截图

`content/travel/flights/2026-cairo-aswan.json` 新增 2026-11-20 SM135 CAI-ASW，来源两端明确打印 20/11/2026，计划当地 18:20-19:40。17:50 明确标为 Last Boarding Time，保存为 `scheduledLastBoardingLocal`，不是计划或实际起飞。两地航空时刻按 Africa/Cairo 保存；截图未打印时长，不捏造来源时长。来源只提供 SM 前缀，实际执飞航司、实际时刻及其他未知字段保留为空。

原图无修改保存在 `assets-src/flight-evidence/2026-cairo-aswan-sm135-booking.png`，SHA-256 随来源保存，订位码不转录到航线字段。此段不凭日期邻近自动并入其他埃及航段，也不把上一批 PDF 的乘坐确认套用到本次新截图。

### 2026 年 GOL 巴西境内未来预订

`content/travel/flights/2026-gol-brazil-domestic.json` 来自用户葡语预订 PDF，页首明确 12 DEZ 2026 至 15 DEZ 2026。保存两个独立行程：12 月 12 日 G31866 GIG-IGU（16:10-18:25，2h15m，经济舱 M，GIG T2）；12 月 15 日 G31279 IGU-CGH（12:35-14:15，1h40m，经济舱 O）。均为当地计划时间、LIGHT 票价，按 America/Sao_Paulo 核对时长与星期一致，按 2026-12-01 标为 scheduled。

PDF 单页已提取文字并渲染视觉核对，保留原路径、SHA-256 及页码。机型原文 BOEING 737 MAX / BOEING 737-800 JET 存为计划机型，不补 MAX 变体或实际机型。Assentos 下 Não confirmado 仅表示座位未确认，不是无效航班；Não disponível 的航站楼留空。AMERICAN AIRLINES 属常旅客号栏，不作为执飞或销售航司。IGU / CGH 直接取票面，不改为其他邻近／同城机场；两段相隔数日，不记为中转，也未补造返回 GIG 的航段。原实际执飞方、实际时刻、机型和注册号未知，常旅客号及票号未录入。

后续用户提供同一行程截图，已逐项核对两段航班、机场、月日／星期、计划时刻、时长、订座等级、票价和计划机型，与原 PDF 一致。仅追加 `additionalSourceRecords` 和来源引用，不新增航段；截图未明写年份，2026 年继续由原 PDF 依据支持。截图原图保存在 `assets-src/flight-evidence/2026-gol-brazil-domestic-itinerary.png`，来源附 SHA-256。`Voo direto` 原文保留；待出行、未知实际运行及执飞方状态不变。

### 2023 年西南航空芝加哥—纽约往返

`content/travel/flights/2023-southwest-chicago-new-york.json` 新增 2023-12-20 WN2124 MDW-LGA（13:35-16:35，2h）和 2023-12-27 WN255 LGA-MDW（21:25-22:55，2h30m）。日期和星期均符合邮件，计划当地时刻按 America/Chicago / America/New_York 核对，两个方向时长一致。原数字号 0255 去前导零规范化，WN 前缀来自邮件资源域名 t.ifly.southwest.com 及品牌语境，未补写实际执飞方。保留 Wanna Get Away 产品原文，不推断订座等级；没有访问或保存个性化跟踪链接。

此趟机场层面 MDW-LGA-MDW 已闭环，MDW / LGA 与现有同城 ORD / JFK / EWR 保持不同机场。原证据类型为 documented_itinerary，实际起降及乘坐状态未套用此前其他票据的确认。

### BUD-NGB-CAN 日期覆盖的飞行计划核对

用户明确说明路线及两段由上海航空／东方航空执飞；结合前文 BUD 票据，将 `bug` 理解为 BUD，不创建新机场。在原历史文件中补充两段，保留原航段 ID 和全部 displayed 时刻，不新增计数。

FM898 的参考页通过共享号 MU8624 明确标出上海航空 FM898 执飞，周一／周四 BUD 19:55 至 NGB 次日 13:55，11h，计划 Boeing 787-9，有效截至 2026-03-26，覆盖 3 月 23 日周一。其缺失计划到达时刻已按原截图与该班表交叉核对补齐。

MU5237 的历史搜索索引列出 2026-03-21 至 28 日、包含周二，16:50-19:10、2h20m、CAN T3，计划 Airbus A320，与 3 月 24 日原截图相符。原页直接打开返回没有适用日期的 17:05-19:15／T1 版本，不能用于改写本人的历史记录；历史索引访问方式与原页差异均保存，不称为官方当日计划核实。

逐段执飞代码 FM / MU 的字段依据为本人说明结合公布航班计划，非当日原始运行日志；计划机型不作实际机型。宁波计划中转 175 分钟，660 + 175 + 140 = 975 分钟（16h15m），与 Booking 摘要一致。共享号 MU8624 只作研究参考，不重复生成航段。研究、来源及用户原话均保存在 `umetrip-history-2017-2026.json` 的 `research.budNgbCanScheduleCheck` 和 `sources`。

当前统一索引共 13 份档案、87 个航段记录：37 个历史列表记录、15 个活动记录、33 个行程单记录、2 个认可重建；其中 24 段已获本人确认乘坐，6 段为未来预订。

### 共同消费边界

- `self_reported` 表示本人回忆；`accepted_reconstruction` 表示本人接受的推定，不能展示成票据或官方运行日志核实。
- `documented_activity` 表示来自本人提供的航空活动文件；`user_confirmed_source_date` 表示本人已确认来源日期的含义，不代表拥有精确起降时刻或当日官方运行日志。
- `journeys[].legs` 中的条目才是飞行航段。回程 `legs: null` 表示没有恢复航段；不能把行程起终点自动变成罗马直飞香港。
- `completionStatus: "scheduled"` 在待出行中单列，不计入已飞路线或已乘坐次数；本人确认乘坐与票据计划、实际运行字段分别保留。
- `null` 代表未知；不可补假日期、假时间、假机型或注册号。年份可用于按年展示，但无日期记录不能参加依赖具体日期的排序和统计。
- `research.scheduleReferences` 是来源里的参考班表，不能参与实际飞行时长、延误或具体架次统计。
- 网络来源的 `accessMethod` 区分 PDF 文字提取与搜索索引摘录，相关 PDF 原页尚未完成视觉核验。后续找到原始票据或可靠的当日记录，可提升字段证据等级并保留既有历史。
- 每轮只问一个回忆问题。2014 年罗马回程已经暂缓，下一步询问用户想记录的下一趟飞行，逐次补全并查证，不以班表强行改写记忆。

## 验证

数据变更核对 JSON 解析、航段唯一 ID、来源引用和未知字段保留，并运行现有资源引用及双语字段检查。数据尚未被页面导入，因此无需页面布局或截图验证。

本轮航旅纵横导入已核对 5 份档案共 54 个唯一航段、37 段对应 42 次卡片观察、9 张原图 SHA-256、5 个同日日期继承和 2 个跨日到达。无效项未进入正式航段，旧／新湛江及 SAI 映射、K6 前缀、来源终端原文和未知字段保留检查通过。`check:refs` 与 `check:i18n` 通过；双语覆盖报告仍有此前 profile／gallery 的缺译项，本轮未改动这些内容。

PDF 批次验收：9 份档案 78 个唯一航段，17 新增／7 合并，10 份原始 PDF 哈希相符，24 段乘坐确认范围准确。逐项核对新航段日期与时刻、时区换算、票面显示时长、联程先后、AS823 次日到达、本人票据页码、推定年份依据及未知实际字段；当时 BUD-CAN 中间计划时间保持未知，后续已由原截图加日期覆盖班表交叉核对补充，见上文。`check:refs`、`check:i18n` 和相关路径 diff 空白检查通过，原有缺译报告未改变。本轮没有页面代码变更，无需重复构建应用。
