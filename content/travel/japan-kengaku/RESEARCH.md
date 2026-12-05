# 日本见学类景点：官方资料核对表

核对日期：**2026-12-03**。本文件是编辑用资料，不代表已发布的测评文章。

当前保留 **32 个实体场所**：12 个来自作者已访清单，15 个具体意向地点，以及 5 个从模糊主题中选定的场所。另 6 个未选候选已移入 [研究归档](archive/unselected-places-2026-12-03.json)，不参与活动地点、排序和地图。

作者已确认日产、东京证交所、众议院、赤坂离宫的实际参观项目，记录在 `review.visits` 中；未知日期和未确认语言保持空值。新版作者稿已补齐全部已访正文，并给出 10 处推荐等级；小津和纸／东京证交所未评级，保持空值。

作者 Word 的 JAL／ANA 长评已整理到 `hangar-articles.json`；JAL 2025／2026 夏季两次到访已记入资料，ANA 合并叙述多次参观，日期／次数保持未明确。预约经验与当前官方安排分开，ANA 的 2026 年 1 月 PDF 只保留为历史示例。2026-12-04 新稿已覆盖旧措辞并补齐其余场所，等级按作者原文记录，不转换为数值。

## 内容与链接规则

- 一个地点一个条目；同一企业不同厂区分别标点。同地点的普通参观、导览、制作体验放在 `programs` 中，避免混用预约规则。
- 文章使用 `official.bookingGuideUrl`，优先遵照作者指定的入口；有面向海外读者的官方英文指引时优先英文。存在英文说明不代表现场导览一定是英文。
- 实际预约系统放 `official.reservationUrl`，不以深链取代作者指定的长期入口。`displayGuideOnly: true` 的地点，正文只贴说明页。
- 官方现行安排与作者到访经历分开记录；网站维护、改版、整修不能改写作者过去的参观内容。没有宣称实时有余位，也没有执行预约。
- 小津和纸的“需要挂日本 VPN 访问”是作者提供的访问提示，保存在 `accessNotes`；与官网公布的预约规则分开。

## 地图位置的精度

32 个条目均有坐标，数组顺序为 `[经度, 纬度]`。其中 13 个用官网地图、官方结构化位置或建筑 POI 进一步核对，另 19 个仍是地址参考点，尚未逐一核实到参观入口。

`coordinateQuality` 和 `coordinateSourceUrl` 记录精度与来源；`suitableForRegionalMap` 表示可用于区域分布，`suitableForCloseupMap` 表示达到设施级，仍不等于入口精度；`entranceVerified` 当前均为 false。

日本银行需走本店西门；众议院按英文导览确认邮件中的集合信息入场；味之素定位到接待的うま味体験館。相应说明保存在 `location.entranceNote`，不要给地址参考点做精确入门导航。

## 已访场所与官方入口

| 场所 | 地区 | 文章所贴官方入口 | 补充预约入口 | 坐标 `[经度, 纬度]` |
|---|---|---|---|---|
| JAL SKY MUSEUM | 東京都大田区 | [官方英文说明](https://www.jal.com/ja/kengaku/en/info/) | 从官方说明进入／依项目办理 | 139.788919, 35.541519 |
| ANA Blue Hangar Tour | 東京都大田区 | [官方说明](https://www.anahd.co.jp/group/tour/ana-blue-hangar/reservation/) | [预约系统](https://ana-blue-hangar-tour.resv.jp) | 139.793597, 35.537583 |
| 三鷹の森ジブリ美術館 | 東京都三鷹市 | [官方说明](https://www.ghibli-museum.jp/en/tickets/) | [预约系统](https://l-tike.com/st1/ghibli-en-2) | 139.570432, 35.696238 |
| 森永エンゼルミュージアム MORIUM ＆ 鶴見工場 | 神奈川県横浜市 | [官方说明](https://www.morinaga.co.jp/factory/tsurumi/indiv.html) | [预约系统](https://morinaga.resv.jp/direct_calendar.php?direct_id=16) | 139.674412, 35.518252 |
| 日産自動車 横浜工場／エンジンミュージアム | 神奈川県横浜市 | [官方说明](https://www2.nissan-global.com/JP/PLANT/TOUR/VISIT/YOKOHAMA/) | 从官方说明进入／依项目办理 | 139.662291, 35.481822 |
| 防衛省 市ヶ谷台ツアー／市ヶ谷記念館 | 東京都新宿区 | [官方说明](https://www.mod.go.jp/en/access/index.html) | [预约系统](https://www.mod.go.jp/j/form/press/form_ichigaya_tour_en.html) | 139.729782, 35.692505 |
| 日本銀行 本店 | 東京都中央区 | [官方说明](https://www.boj.or.jp/about/services/kengaku.htm) | [预约系统](https://bojtour.rsvsys.jp/) | 139.771301, 35.685619 |
| 小津和紙 手漉き和紙体験工房 | 東京都中央区 | [官方说明](https://www.ozuwashi.net/workshop.html) | 从官方说明进入／依项目办理 | 139.776245, 35.688778 |
| 東京証券取引所 東証Arrows | 東京都中央区 | [官方说明](https://www.jpx.co.jp/corporate/learning/tour/arrows/01.html) | [预约系统](https://visit.jpx.co.jp/tosho/registration) | 139.778610, 35.683239 |
| 衆議院 国会参観 | 東京都千代田区 | [官方说明](https://www.shugiin.go.jp/internet/itdb_english.nsf/html/statics/guide/tours.htm) | 按官网说明邮件申请 | 139.744385, 35.677414 |
| 迎賓館赤坂離宮 | 東京都港区 | [官方说明](https://www.geihinkan.go.jp/akasaka/visit/visit_area2/) | [预约系统](https://form.geihinkan.go.jp/entry/P01?lang=ja&place=akasaka) | 139.727500, 35.681200 |
| 京都迎賓館 | 京都府京都市 | [官方说明](https://www.geihinkan.go.jp/kyoto/visit/guided_tours/) | [预约系统](https://form.geihinkan.go.jp/entry/P01?lang=ja&place=kyoto) | 135.765619, 35.025284 |

## 作者已确认的实际项目

| 场所 | 实际参观 | 后续测评应对应的内容 |
|---|---|---|
| 日产横滨 | 提前预约的制造线见学 | 使用 `factory-tour`；不能只介绍发动机博物馆自由参观。 |
| 东京证交所 | 提前预约的导览 | 使用 `guided`；2026-12-04 作者确认参加日语导览，未确认参加模拟投资，不写成已体验该项目。 |
| 众议院 | 提前预约的英文导览 | 使用 `english`；英文官网说明须邮件预约，不套用日语普通参观的直接入场规则。 |
| 迎宾馆赤坂离宫 | **和風別館・本館・庭園**完整版 | 使用 `full-course`；只有和风别馆带导览，本馆和庭园自行参观。 |

到访日期未提供，不猜测；评价及等级以新版作者稿为准，未给出等级的两处继续留空。

## 想去清单中的具体场所

| 场所 | 地区 | 文章所贴官方入口 | 补充预约入口 | 坐标 `[经度, 纬度]` |
|---|---|---|---|---|
| キリンビバレッジ 湘南工場 | 神奈川県寒川町 | [官方说明](https://www.kirin.co.jp/experience/factory/shonan/event/visit.html) | [预约系统](https://kirinfactory.revn.jp/?label=6) | 139.387756, 35.394234 |
| キリンビール 横浜工場 | 神奈川県横浜市 | [官方说明](https://www.kirin.co.jp/experience/factory/yokohama/) | [预约系统](https://kirinfactory.revn.jp/?label=5) | 139.665878, 35.490688 |
| 国立印刷局 東京工場 | 東京都北区 | [官方说明](https://www.npb.go.jp/event/kengaku/tokyo.html) | [预约系统](https://npb-plant-tour.resv.jp/reserve/calendar.php?direct_id=1) | 139.741898, 35.746544 |
| 国立印刷局 小田原工場 | 神奈川県小田原市 | [官方说明](https://www.npb.go.jp/event/kengaku/odawara.html) | [预约系统](https://npb-plant-tour.resv.jp/reserve/calendar.php?direct_id=5) | 139.191284, 35.274532 |
| 首都圏外郭放水路（龍Q館） | 埼玉県春日部市 | [官方说明](https://gaikaku.jp/apply/#apply_01) | 正文只贴左侧说明页 | 139.811445, 35.997475 |
| 崎陽軒 横浜工場 | 神奈川県横浜市 | [官方说明](https://kiyoken.com/factory/) | [预约系统](https://kiyoken-yokohamafactory.resv.jp/) | 139.594162, 35.517887 |
| 味の素グループ 川崎工場 | 神奈川県川崎市 | [官方说明](https://www.ajinomoto.co.jp/kfb/kengaku/kawasaki/calendar.html) | 从官方说明进入／依项目办理 | 139.719795, 35.535066 |
| ヤクルト本社 茨城工場 | 茨城県五霞町 | [官方说明](https://www.yakult.co.jp/maintenance/visit/factory/) | 正文只贴左侧说明页 | 139.712845, 36.132195 |
| グリコピア・イースト | 埼玉県北本市 | [官方说明](https://www.glico.com/jp/enjoy/experience/glicopia/east/) | 从官方说明进入／依项目办理 | 139.555395, 36.026574 |
| グリコピア CHIBA | 千葉県野田市 | [官方说明](https://www.glico.com/jp/enjoy/experience/glicopia/chiba/) | 从官方说明进入／依项目办理 | 139.867645, 35.971241 |
| 明治なるほどファクトリー坂戸 | 埼玉県坂戸市 | [官方说明](https://www.meiji.co.jp/learned/factory/sakado/yoyakutmp.html) | [预约系统](https://meiji-sakado.resv.jp/reserve/calendar.php?smp=1) | 139.414383, 35.960938 |
| 明治なるほどファクトリー守谷 | 茨城県守谷市 | [官方说明](https://www.meiji.co.jp/learned/factory/moriya/yoyakutmp.html) | 从官方说明进入／依项目办理 | 139.961685, 35.937214 |
| コカ・コーラ ボトラーズジャパン 多摩工場 | 東京都東久留米市 | [官方说明](https://www.ccbji.co.jp/plant/) | [预约系统](https://www.ccbji.co.jp/plant/reserve/calendar?f=tama) | 139.514542, 35.759586 |
| 羽田クロノゲート | 東京都大田区 | [官方说明](https://www.yamato-hd.co.jp/facilities/haneda-chronogate/reservation.html) | [预约系统](https://yamato-hd-kengaku.resv.jp/) | 139.750834, 35.553244 |
| 森永乳業 利根工場／モリナガスマイルファクトリー | 茨城県常総市 | [官方说明](https://www.morinagamilk.co.jp/learn_enjoy/factory_tour/factory/tone/general_reserve/) | 从官方说明进入／依项目办理 | 139.948639, 35.983105 |

## 从模糊主题中确认保留的场所

银座保留銀座箸（木の暮らし）；日清只保留横滨的チキンラーメンファクトリー预约入口；蒸馏所保留山崎、白州和富士御殿场。作者未确认去过这些场所，因此保留 `wishlist`，不生成体验评分。

| 场所 | 地区 | 文章所贴官方入口 | 补充预约入口 | 坐标 `[经度, 纬度]` |
|---|---|---|---|---|
| 銀座箸（木の暮らし） | 東京都中央区 | [官方说明](https://ginzabashi.com/) | 从官方说明进入／依项目办理 | 139.768097, 35.672604 |
| カップヌードルミュージアム 横浜 | 神奈川県横浜市 | [官方说明](https://www.cupnoodles-museum.jp/reservation/yokohama/) | [预约系统](https://www.cupnoodles-museum.jp/reservation/yokohama/) | 139.639923, 35.454914 |
| サントリー 山崎蒸溜所 | 大阪府島本町 | [官方说明](https://www.suntory.co.jp/factory/yamazaki/) | 从官方说明进入／依项目办理 | 135.674451, 34.892457 |
| サントリー 白州蒸溜所 | 山梨県北杜市 | [官方说明](https://www.suntory.co.jp/factory/hakushu/) | 从官方说明进入／依项目办理 | 138.303616, 35.828075 |
| キリンディスティラリー 富士御殿場蒸溜所 | 静岡県御殿場市 | [官方说明](https://www.kirin.co.jp/experience/factory/gotemba/event/fs.html) | [预约系统](https://kirinfactory.revn.jp/?label=12) | 138.899933, 35.334778 |

## 访问、预约与现行安排

| 场所 | 当前记录 |
|---|---|
| 防卫省／市ヶ谷台 | 文章使用作者指定的英文 Access Map，内有英文 Reservation 表；提交询问后须等待邮件确认及完成名单手续。现场导览基本为日语，不因申请页是英语而称作英文导览。 |
| 防卫省／市ヶ谷纪念馆 | 官方公告 2026-12-01 至 2027-02-28 纪念馆整修，上午一般见学取消，下午路线不含纪念馆；这条属于现行提示，不改变作者过去的到访。 |
| 小津和纸 | 文章使用 `https://www.ozuwashi.net/workshop.html`，并注明作者提示：需要挂日本 VPN。官网目前公告预约表维护，暂按临时联系窗口邮件申请；旧的 shop 子域与预约表不再作为主入口。 |
| 吉卜力美术馆 | 使用美术馆英文 Tickets 页，里面可进入 Lawson Ticket English。优先海外英文渠道；日本国内渠道的日本手机号门槛不可不经核对就套用于所有英文渠道。 |
| 众议院 | 使用英文 Tours 页，按官网邮件申请；获确认后按要求携带登记表和护照。 |
| 赤坂离宫 | 主测评对应完整参观方案；预约和导览针对和风别馆部分，不把本馆、庭园也写成全程带导览。 |
| 地下神殿 | 正文使用作者指定的 `https://gaikaku.jp/apply/#apply_01`，进入个人申请规则，不直接跳到外部日历。 |
| ヤクルト茨城 | 只贴总见学页；地图仍标茨城工厂，不把总页当作地图坐标。 |
| 麒麟湘南 | 午後の紅茶展示、互动及品鉴；官网说明不直接参观真实生产线。 |
| 森永鹤见／森永利根 | 分属森永制菓、森永乳业，不混用预约系统。 |
| 明治坂户 | 当前官网有 2 人起、年龄及外国参加者在日居住等条件；不向所有游客承诺可单人报名。 |
| 可口可乐多摩 | 工厂位于东久留米市，不是多摩市。 |

官方来源：[防卫省英文入口](https://www.mod.go.jp/en/access/index.html)、[防卫省整修公告](https://www.mod.go.jp/j/press/ichigaya/index.html)、[小津体验说明](https://www.ozuwashi.net/workshop.html)、[小津临时联系窗口](https://www.ozuwashi.net/contact/index.php)、[众议院英文导览](https://www.shugiin.go.jp/internet/itdb_english.nsf/html/statics/guide/tours.htm)、[吉卜力英文购票说明](https://www.ghibli-museum.jp/en/tickets/)。其他事实的来源见各地点 `sources`。

## 后续编辑

1. 后续可补充小津和纸／东京证交所的推荐等级及各处到访日期。已确认的参观项目不再列为待作者确认；其他未确认语言、日期不猜测。
2. 銀座箸的现址已通过运营方门店表核对；动态官网中的个人预约直达入口仍待核实，正文可以先使用官网。
3. 不为追求直达而保存临时会话参数；森永乳业仍使用长期预约说明页。
4. 正式地图再细化地址参考点，并按实际课程核对接待入口；维持区域镜头稳定，不编造连续旅行路线。
5. 作者原文不润色；中英数字间距在排版时按站点规范处理。

## 链接核对范围

预约网址通过官方说明页的链接关系核对；部分预约站限制自动读取，不能据此认定链接失效或场所停办。`official.reservationLinkCheck` 仅适用于该条当前网址，不把旧网址的访问结果套到新入口。吉卜力的新 Lawson English 入口已从美术馆英文页核对链接关系，终端购票流程尚未验证。

归档中的旧候选、旧网址和过往访问检查不参与活动清单或页面呈现。
