# Handover — 站点现状与新功能启动入口

**最后更新：2026-12-05。** 这是 `structure_file/` 的主入口。接手时**先读这一份**，再按需查：
`ARCHITECTURE.md`（系统怎么搭的）、`CONVENTIONS.md`（该怎么做）、`FEATURE_TRAVEL_LOG.md`（公共日志）、`FEATURE_GUATEMALA_TERRAIN_LOG.md`（Guatemala 三维地形日志）、`FEATURE_PILGRIMAGE.md`（巡礼页）、`FEATURE_HOME_NAVIGATION.md`（首页、导航、标签与卡片）。

---

## 2026-12-05 日本见学与地图滚轮发布

作者已授权提交上线：日本见学三大区域／32 个地点、12 处正文与 10 处明确等级、五张 WebP、JAL 五组双向对照、共享段落激活条及两类标点效果；同时包含六篇游记的协作滚轮／故事跟随修复。`index.json` 更新为正式发布状态，原稿语言、未知日期与未给出的评级仍按作者资料保留。

基于已在线的 main `9a650df` 合并 japan-tour；地图修复提交 `475b148`，见学更新提交 `82bbc7c`。Playground 开屏实验保留在独立 `codex/playground-burn` 工作树，其 16 个未提交文件已做 SHA-256 指纹核对；本次发布的 Playground 源文件须与 `9a650df` 完全相同，保留原径向入场和已上线加载优化。下文更早的“草稿／未发布”描述为过程记录。


## 2026-12-04 地图滚轮与故事跟随（已修复，未发布）

旧版已用真实 Edge 滚轮复现：第一次未按 Ctrl 的滚轮即进入 manual／显示恢复按钮。四种地图统一通过 `lib/travel/log/map-gestures.ts` 接管镜头：实际手势的 `movestart.originalEvent`；滚轮则先匹配 MapLibre 的协作手势许可、平台修饰键与非零 delta，再在延迟缩放帧之前暂停故事更新。普通滚轮仍由 MapLibre 显示原提示，并滚动正文，不接管相机。

`scripts/check-map-wheel.mjs` 覆盖 PTES、台湾、埃及、巡礼、Guatemala、France：首次／连续未修饰滚轮和触控板小 delta 只提示、无额外镜头变化，正文仍滚动且后续章节仍驱动相机；Ctrl + 滚轮接管、恢复跟随、恢复后的未修饰余量通过。四种实现另验拖拽接管。测试用 document 冒泡监听临时冻结页面滚动来分离“滚轮缩放”与正常的故事运镜，随后释放并验证正文滚动。81 页构建／类型／引用／双语和目标 lint 通过（TravelMap 两项既有 hook 警告）；未提交或发布。

## 2026-12-03 选择性发布：Playground 加载优化

作者要求发布今天到埃及运镜为止的改动，并允许 Playground 开屏加载优化；日本见学和纸张燃烧试验不发布。台湾正文、花窗、字体及台湾／埃及城镇运镜已随 `06f8fc7` 成功部署。本批在该线上基线之上只补加载优化，保留原有 1.55 秒径向收光、标题圆点、暖色拖尾与余晖，未采用后续定向光／烧纸视觉。

场景先异步编译正确离屏变体，逐张初始化图集并让出任务，完整后处理至少三帧与非阻塞 GPU fence 后才进入界面预热。原动画与控件在 `.999` 加载盖层下实际排练约 720 ms，结束重置两帧再提供有声／静音入口；控件预热规则必须排在正式动画之后，实际提前绘制，避免首次点击才栅格化。减少动态和返回近景跳过隐藏排练；默认晨光与音乐仍从真正入场时开始。画质、光学精度、阴影分辨率保持既有数值。

发布工作树为 `C:/Users/V1nce/.codex/worktrees/loading-release/release-main`，分支 `main`。纸张燃烧全部未提交改动保留于原 `C:/Users/V1nce/.codex/worktrees/japan-tour/release-main`、本机 `codex/playground-burn` 分支，测试页仍为 4244；日本见学草稿仍在 `japan-tour/v1ncent19.github.io`，未带入本批。新 `check-playground-opening.mjs` 专门验证原版视觉与预热，不包含烧纸测试／预览脚本。

线上发布已核对：main `06f8fc7` 的 Pages 部署成功，中英文 Travel 台湾卡片／封面、台湾与埃及地图、Playground 台湾窗均可正常加载，无页面错误。`japan-tour` 已同步这版 main 并独立推送 GitHub，见学页尚未进入生产站点；后续继续在本分支编辑。两边的维护文件与字体覆盖已合并，详见本次 [交互走查](INTERACTION_AUDIT.md)。

## 2026-12-03 机库长评、双向对照与照片（本机待审）

已按作者确认的设计导入 Word 中 JAL／ANA 的 25 段原文，拆句、提取小节标签及四处明确笔误以外保持文字。`hangar-articles.json` 是长正文入口：共同介绍 → JAL 抵达／2026 夏季／2025 夏季 → ANA → 共同比较与预约。五组新旧差异双向浮层读取另一端的唯一正文，悬浮／聚焦／轻触只预览，明确点击才跳转；Tab 进入控件，Escape 关闭还焦。手机换行后重新测量浮层高度，始终在地图下方的可见区域内。共享段落同时高亮两处机库，区域镜头稳定。

五张作者照片以最长边 1920 px、质量 82 WebP 存入 `public/assets/photos/travel/japan-kengaku/`，约 17.1 MB → 1.6 MB，EXIF／XMP 均无残留；原片仍在外部本地目录。候场小厅照片未提供，略过该占位。短评、推荐等级及未知日期仍留空；JAL 仅标记 2025／2026 夏季，ANA 不推断次数。预约经验保留作者当时观察，月份 PDF 明确标历史示例；JAL 官方入口改用 Word 所附英文页面。

追加修复：共享介绍、JAL & ANA 对比／趣闻、预约经验有独立正文激活条。正文当前章节与地图选中地点分开保存，不能只比较地点集合；相邻共享块都对应 JAL／ANA，也必须触发激活条切换。进入共享块后普通 JAL／ANA 的正文条取消，地图仍同时高亮两处。

本次补修通过 83 页构建、目标 lint 和 Edge 中文桌面／手机、英文减少动态三组回归；实际检查共享块伪元素可见且仅当前块激活。顺带避免跳转／聚焦后迟到但没有实际位移的滚动事件误关对照浮层，真正移动页面时仍关闭。

类型、目标 ESLint、资源引用／双语检查与 83 页完整构建通过。Edge 中文 1440／390、英文 1440 减少动态，五组双向对照、触控／键盘、共享高亮、区域范围和跳转回归全部通过，无 pageerror。新增正文 632 个汉字均有主字体覆盖，六档子集旧字形丢失为 0。测试和素材报告在忽略的 `output/japan-kengaku/`。本轮在 `japan-tour` 本机完成，未提交或推送，未发布；当前预览 `http://127.0.0.1:4242/travel/zh/japan-kengaku/` 已返回新正文与照片。

## 2026-12-03 日本见学记录帖草稿

本帖在独立 `japan-tour` 分支／工作树制作，当前同步台湾已发布版本作为基础。用户选定简单记录帖：复用公共游记开屏、地图／正文布局、工具栏、章节目录、返回和手机分屏。页面地址为 `/travel/japan-kengaku/` 与 `/travel/zh/japan-kengaku/`。32 个活动地点按核心圈 18 处／首都圈广域 12 处／京阪 2 处分大章，章内再分 Visited／To visit（共去过 12 处／想去 20 处），地图用实心／空心标点。进入大章才切换范围，章内保持镜头；广域包含核心圈，全部标点保留。点击标点或目录直接跳转目标，跨章滚动不触发途经地区的缩放。未写短评和推荐等级不显示，不代写作者经历。

内容、官方链接与坐标来源位于 [Japan Kengaku](../content/travel/japan-kengaku/README.md)，未选候选留在该目录的 `archive/`，不进入页面数据。Travel 卡片使用 Gallery 的羽田机库照片 `img-2933`（Tokyo, Japan · Haneda Airport），日期按作者要求设为照片日期 `2025-06-19`。本帖没有连续行程，卡片事实改用已访／想去数量。沿用公共旅行索引，Blog／首页同步读取这张卡片。本次只推送 japan-tour 草稿分支，不随台湾批次上线。

已通过目标 ESLint、资源引用／双语检查和 81 页 Webpack 静态构建。当前 Edge 区域回归覆盖中文 1440／390、英文 1440 减少动态：32 个地点唯一归属、广域包含核心圈、章内镜头不动、跨章直接跳转、所有标点保留，无 pageerror。跳转保护会忽略前一次滚动迟到的 scrollend，确认抵达目标或真实手势打断后再释放。前轮已验证开屏等待地图、中英文 Travel 卡片悬浮展开／新地址跳转及法国地图。CJK 五档字体子集已重建，大章标题没有缺字。

区域回归脚本为 `scripts/check-japan-kengaku-browser.mjs`；本地需配置 `PLAYWRIGHT_MODULE` 和 `CHROME_PATH`，受控底图避免网络波动干扰。截图与临时诊断留在忽略的 `output/japan-kengaku/`、旧 `output/japan-tour/`；本工作树预览为 `http://127.0.0.1:4242/`。用户已授权将本分支推送 GitHub，暂不合入 main。已同步发布提交 `06f8fc7`，保留台湾花窗、两篇城镇运镜及全部文档；六档字体重新合并两分支字符集，逐档旧字形丢失均为 0。同步后 83 页完整构建、台湾数据／两篇镜头／Playground 检查，以及见学区域浏览器回归均通过。main 的 Pages 部署 [47187232095](https://github.com/V1ncent19/v1ncent19.github.io/actions/runs/47187232095) 已成功。


## 2026-12-03 台湾及运镜修订发布批次

用户已授权整理台湾分支并合入 main 上线。本批包含台湾正文与城镇镜头、花窗定稿及封面、字体子集，以及埃及依城镇固定取景与开头长途全景；不包含 Japan Kengaku 草稿。已通过台湾数据、台湾／埃及镜头、Playground、资源引用与双语检查。独立发布检出的 81 页静态构建与 TypeScript 通过；Edge 覆盖中英文 1440／390，以及中文 1023／1024，验证地图加载、章节跳转、阿里山、手动探索／恢复、终章与完整路线，六组无 pageerror。经 main 现有 GitHub Pages 工作流部署。japan-tour 独立推送至 GitHub，供其他设备继续编辑；未合入这次发布。

## 2026-12-03 Egypt 依城鎮固定取景

依作者要求套用 Taiwan 的運鏡規範，新增 `content/travel/egypt-2026/map-views.json`，並在既有 Egypt 服務端定義呼叫 `applyJournalMapViews`。31 個非 Transit 定位段分成 8 組：開羅—吉薩、阿斯旺、盧克索東西岸、亞歷山大跨段／跨天固定，機場接送與 ORD 出發另成獨立範圍；7 個跨城、夜巴與航班仍保留全程框。開篇另顯示埃及區域，全球旅程 bounds 和三段大圓不改。

作者追加要求開頭 Evanston 短段不再放大：`day-01` 與 `day-01-flight` 改共用 `outbound-journey` 航線全景。區域可設 `overview: true`，讓普通正文段也能使用長途全景的倍率範圍，避免城市 7 級倍率下限裁掉洲際路線。實際為 31 個非 Transit 加 1 個 Transit 共用 8 組；埃及開篇仍保留，開頭不再先收近到 ORD 又退回。臺灣配置無此標記，維持原效果。

GEM 館藏、盧克索西岸、亞歷山大教堂／返回酒店、開羅市場段走完才開始離場；候機段允許提前準備跨洲全景。最後開羅機場接送至少 36 km，完整包含來源市區，避免稀疏錄點的車輛在退鏡期間先出畫面。正文、時段、結語與 GPS 快照均未改，原 10 天／30 個時段／38 個定位段保留。

鏡頭回歸已支援 `node scripts/check-journal-camera.mjs egypt-2026`；所有同組固定、機場尺度、全相鄰交接、反向閱讀及四種取景尺寸通過，Taiwan 回歸仍通過。Edge 1440 中文／390 英文完整檢查全部城鎮及 15 次跨區交接，1023 中文補查寬矮地圖；最初僅末段機場交通有短暫標點出界，放寬範圍後在三種寬度複測該段與返程航線，出界／頁面錯誤均 0。手動探索／恢復及開篇範圍通過；已目視桌面、手機截圖。資料檢查、ESLint、TypeScript、81 頁靜態建置通過，原文與 GPS 的執行前後雜湊完全一致。驗收在被忽略的 `output/egypt-2026/camera/`；本地預覽 `http://127.0.0.1:4234/travel/zh/egypt-2026/`，留在 taiwan 分支，未提交或發布。

## 2026-12-03 中文字體子集重編譯

依作者要求重新執行 `subset-cjk-fonts.py` 與 `subset-cactus.py`，更新 GenWanMin2 TC 的 EL／L／R／M／SB 五檔及 Cactus 後備，共六個 WOFF2；每檔較執行前增加 35 個字形、沒有丟失舊 cmap。五檔主字體字元集一致，臺灣游記 925 個不同漢字全部涵蓋；其他現有 story.json 游記亦無缺漢字。未改字體家族、字重映射或公開 URL。

完整 81 頁建置與 TypeScript 通過，六個 `out/fonts/` 檔案逐位元組等於 `public/fonts/`。Edge 390 × 844 手機模擬分別檢查中英文頁，關閉本機字體與快取後，925 個漢字在五檔及 Cactus 都實際由自託管字體繪製，沒有系統字體混入；六檔下載皆 200，無頁面錯誤。執行前備份、字形差異、覆蓋與手機截圖在被忽略的 `output/fonts-2026-12-03/`。預覽伺服器已重啟於 4234，仍留在 taiwan 分支，未提交或發布。

## 2026-12-02 Taiwan 指定時段與取景修訂

本節是最新規則，取代下節對嘉義的獨立近景與「所有原 passage 均保留」的歷史狀態。原顯示格 24–26 依作者要求合成 `day-07-02` 單一 Transit（09:50–19:00），內含故宮南院參觀與離館前往高雄的原文，之後直接接高雄 Evening。刪去獨立 `day-07-03`／`day-07-04`，不再對博物館收近；其餘交通通常無正文。臺南 18:10–19:00 返回高雄的既有空檔另列 `day-08-return`，共 35 個顯示時段、42 個定位段；逐日正文去空白後逐字及順序一致。

`map-views.json` 新增 `openingBounds`，封面顯示臺灣全景。區域可覆寫最小尺度：阿里山每軸 2.8 km、8% 邊距（取景約 3.25 km），抵達臺北段至少 18 km，避免寬而矮的地圖先放大超過市區倍率、隨後又退回。`journal-camera.ts` 對重疊範圍只單向調整縮放，修正第 2 格反轉。

`holdUntilEndScenes` 只保護嘉義合併段、臺南下午段與最後的高雄下午段，離場窗口從段末開始，並限制長度避免與下一次轉場重疊。不要整組城市都套用：測試發現高鐵會在鏡頭尚未拉遠時離開畫面，已限縮到指定 ID。最後 Transit 改從抵達機場的公開錄點 15:16:27 起算，前段結束時間同步延後；GPS 錄點、航線、總里程不改。

Edge 1440／390／1023 px 定點與連續捲動驗證第 2 格無縮放反轉、嘉義全景不變、臺南／機場退鏡不提前、封面含完整臺灣；中英文六組版面走查、資料／鏡頭回歸、ESLint（僅原兩條 warning）、TypeScript 與 81 頁靜態建置通過。最終 Day 8–10 桌面／手機慢捲最大單幀平移 12.3／5.3 px，標點出界與頁面錯誤 0 次，手動／恢復正常；PTES、Egypt 抽查通過。截圖與驗收在被忽略的 `output/taiwan-2026/camera-refinements/`。預覽仍為 `http://127.0.0.1:4234/travel/zh/taiwan-2026/`；未提交或發布。

## 2026-12-02 Taiwan 以城鎮共用固定取景

依作者最新要求減少連續 zoom in／out，新增可編輯的 `content/travel/taiwan-2026/map-views.json`，以城鎮歸組全部 34 個非 transit passage。臺北 Day 0 晚間至 Day 3、高雄 Day 7／8 晚間與 Day 9–10 跨天共用固定中心／縮放；新竹、臺中、日月潭、阿里山、嘉義各自固定，桃園抵達範圍獨立。`journal-map-views.ts` 在服務端合成組內 GPS 範圍，每軸至少 6 km、兩側各 12% 邊距；缺漏與重複 ID 會報錯。未改軌跡、時間或正文。

交通格保留整段全景；`journal-camera.ts` 對已包含目的地的全景只平移後收近，離城反向處理，消除故宮南院原第 27 格（現第 25 格）的額外回拉。相互分離的城市才經共同全景銜接，反向閱讀可逆。未配置 mapView 的其他游記沿用原逐段範圍。

資料／鏡頭回歸、目標 ESLint（僅原兩條 warning）、TypeScript 與 81 頁靜態建置通過。Edge 中文 1440 px、英文 390 px 實測臺北／高雄同城跨天取景完全相同，故宮南院入城 182／200 筆相機取樣皆無反向縮放；Day 8–10 慢捲最大單幀平移 15.3／7.9 px、標點出界 0 次，手動探索／恢復均正常。另抽查 PTES、Egypt 前六段，無頁面錯誤。詳見 [交互走查](INTERACTION_AUDIT.md)。本地預覽仍是 `http://127.0.0.1:4234/travel/zh/taiwan-2026/`；留在 taiwan 分支，未提交或發布。

## 2026-12-02 Taiwan 交通正文與短時段整理

依作者最新要求先處理文本分劃，9 個 transit 的正文全部移入同一天相鄰、敘事合適的非交通時段，交通格只留標籤／時間／GPS。臺中與阿里山的一句晚間收尾併入前一 afternoon section。可見時段由 38 減至 36，43 個定位 passage 的 ID、時間、順序全部保留；逐日全文除分段空白外逐字、順序一致。詳細移動表見 [Taiwan 編輯紀錄](../content/travel/taiwan-2026/EDITORIAL.md)。

作者追加要求每日標題客觀列行程，已同步中英文，取消「另一種返校」「走入森林」等創作型副標題，改列清華大學／美術館、沼平／神木、臺南古蹟等實際地點與活動。正文不改寫。

原第 27 格為故宮南院 `day-07-03`，本輪重排後是第 25 格。文本整理當時暫停其鏡頭調查；後續已由上方「以城鎮共用固定取景」修正額外回拉，請以上方驗收為準。未提交或發布。

## 2026-12-02 Taiwan Day 8 起鏡頭跳動修正

作者回報 Day 8 起鏡頭隨標點劇烈移動。已復現臺南→高雄交界：正文直接跨過約 50 分鐘返程，城市近景的標點可見半徑糾偏令相機單幀移動約 3,195 px。已將有 GPS bounds 的 journal 場景固定取景，跨區改由 `lib/travel/log/journal-camera.ts` 拉遠、平移、收近；以較緊鏡頭判斷距離，涵蓋最後一天市區→返程航線。正文與 GPS 不改。

新回歸 `node scripts/check-journal-camera.mjs`、Taiwan 資料、目標 lint（僅原兩條 warning）、TypeScript 與 81 頁靜態建置通過；Edge 1440 px 中文與 390 px 英文慢捲 Day 8–10，最大單幀位移約 22.5／9.7 px，標點全程在視口內，手動探索／恢復通過。另抽查 PTES、Egypt 前六個場景，無頁面錯誤。結果見 [交互走查](INTERACTION_AUDIT.md)；預覽仍是 `http://127.0.0.1:4234/travel/zh/taiwan-2026/`，未提交或發布。

## 2026-12-02 同步 main 與臺灣花窗定稿

依作者要求，已 fetch 遠端，將本機 `main` 快轉至 `af117b5`，再以 `972d913` 合併進 `taiwan`。遠端新增的 Flightly 年份篩選與機場互動、文件全部保留；合併時僅 `handover.md` 兩邊新增章節衝突，已並存保留。同步前暫存的所有本機工作已還原，`story.json` 與暫存內容核對一致；未將臺灣分支併入 main，未推送／發布。

作者已選定下述兩版中的 B（`exec-12fba97d-5080-4778-8fc9-49c96ad258fb.png`）。原圖已無改動保存為 `assets-src/playground/taiwan-temple.png`，重新測量繪製邊框內側配準，源圖範圍 20–1750 px。四張圖集與鄰接資料已同步重建為 705 個臺灣分片；原五扇窗的無損光學／編號像素及鄰接資料核對不變。窗位仍為 `ring-1-04`、圖集索引 5，沿用既有玻璃物理材質、裝飾格、分片接力、懸停與同步地面／空氣彩光。Playground、資源／雙語、ESLint、TypeScript、81 頁靜態建置、同步後 Flightly 資料／懸浮檢查均通過；Edge 驗收日間／斜照／月光、背面、持續分片動態、懸停、左右切窗、進入游記再返回原窗，無頁面錯誤或失敗資源。本地預覽 `http://127.0.0.1:4234/playground/`，細節見 [交互走查](INTERACTION_AUDIT.md)。花窗改動尚未提交或發布。

## 2026-12-01 Taiwan 2026 游記整理

作者已提供金橙屋頂、朱紅立柱與藍瓦亭的照片，Travel 卡片懸浮封面接入 `public/assets/photos/travel/taiwan-2026/cover.webp`，取景位置在 `card.json → coverPos`。原照片保存在被忽略的同主題 `original/`；同時用作玻璃花窗的構圖參考。**2026-12-01 作者棄用此前的臺灣生成結果，要求研究原照透視並重做預覽；以下保留選稿過程，最終狀態以上方 2026-12-02 B 版接入為準。** 圖集索引 5、窗位 `ring-1-04`，場景為六扇實窗與兩扇空框。維護介面見 [花窗資料手冊](AtelierDuVitrail/ASSETS.md)；目前仍在 taiwan 分支，花窗改動未提交或發布。

花窗首版（782 片）驗收：Playground／Taiwan／引用／雙語檢查、修改程式 ESLint、TypeScript 與 81 頁靜態匯出通過。瀏覽器驗證正反面配準、約 54° 日間／32° 斜照／43° 月光、主窗與裝飾格明暗接力及共用地面／空氣狀態、黃銅懸停、前後切窗、進入本篇後返回原窗，無頁面錯誤或失敗資源。本地 Turbopack 出現 PostCSS 子程序連線錯誤，驗收靜態匯出使用 `npm run build -- --webpack`，未改預設編譯設定。詳細紀錄見 [交互走查](INTERACTION_AUDIT.md)。

透視重新研究：僅使用原照與其放大裁切，沒有沿用任何舊生成圖。藍頂寶頂接近右前轉角上方，正面向左展開，側面向右退入樹後；以直線橫梁／門窗邊讀取局部立面透視，不把曲線屋檐或扶手當作直線消失點。正面挑檐用外瓦緣到後退梁柱之間的檐底平面表現。左側扶手屬於獨立的較高弧形台階，亭子門口在較低地面，避免新增環亭螺旋梯。門樓為窄—寬—窄三開間，橫窗與側屏均為深藍；作者明確指出右柱內側也有深藍屏，只是被前景樹遮住，不能當成白牆。照片讀取屬近似視覺分析，未聲稱標定相機或精確求出消失點。

重做的三版獨立預覽：A 清晰分片 `exec-c1034868-3302-4652-a77e-23be66b3a86b.png`；B 柔和流動 `exec-cb44a587-2994-428c-b4fe-a26cb9f21b6b.png`；C 較大片玻璃 `exec-a26562f8-fd93-4250-a8e9-a2c95f0e39c5.png`。作者已選第二張 B 的構圖，但要求玻璃紋理與整體曲線語言改回其新附的舊版風格；舊版只重新授權作風格參考，不能沿用其門樓結構或構圖。

風格轉換稿 `exec-094d651e-d2e7-4b8b-bc54-19d783bd83bb.png` 鎖定 B 的構圖、亭子與台階透視及遮擋，參照附件增加流動曲線分片、細長波紋與透亮的寶石色玻璃，收弱木紋／不透明石雕感。作者風格附件已保存在本機可視化目錄的 `taiwan-author-style-reference.png`，提示詞紀錄為 `taiwan-B-author-style-preview-prompt.json`。

屋頂交界的 `42b89cc4…`、`4027f6a7…`、`4c24a981…` 與 `1efbd0e0…` 均未獲採用；先前「改成短屋脊」的推論有誤，勿沿用。作者明確說副頂應插入主頂帶祥雲的正立面，不應畫成游離長脊、金色槽狀曲面或凸出平台。新增大範圍原照 `0574941671e8959798ffee222482d693.jpg` 已另存本機可視化目錄為 `taiwan-wide-layout-reference.jpg`，其屋頂裁切為 `taiwan-wide-roof-layout-study.png`。

**作者已確認 `exec-dec8c8ee-6e43-40c3-b2ea-74a664b30fce.png` 的穿插關係正確，要求記住並按此前畫風／精細度生成三版。** 已將此圖固定保存為 `assets-src/playground/references/taiwan-roof-layout-approved.png`，指定舊版玻璃畫風附件為同目錄 `taiwan-glass-style-reference.png`。前者只定幾何與遮擋，後者只定中等曲線分片、透亮細波紋及適中精細度，不能把舊版錯誤幾何帶回。主／後屋小藍色祥雲正立面與前／副屋的大藍色山牆保持各自平面，中間金色斜屋面高端接入後方立面。此圖下半部的亭子、台階與樹木關係一併保留。

已以固定穿插圖與指定玻璃畫風各作參考，完成三版風格預覽：A 均衡透光 `exec-a196b819-3cce-44b8-af9b-bb01458395dc.png`；B 流動曲線 `exec-3d8ea692-47cc-4684-a18b-5e182f4a9356.png`；C 細紋層次 `exec-162b8572-a21f-4ed7-bf40-6fbe9dcbb178.png`。三版共用已確認的屋面結構，只調整分片與玻璃表現，尚待作者選擇。並排對照與完整提示詞在本機可視化目錄的 `taiwan-locked-geometry-style-ABC.png`、`taiwan-locked-geometry-style-ABC-prompts.json`。尚未替換 `taiwan-temple.png` 或重建圖集；定稿後須重新配準並重建光學／透光／編號圖與鄰接資料，再驗收同步彩光及交互。

作者追加要求：最上層屋頂應更高聳，斗拱由綠色改為偏冷青藍色。預覽 `exec-86f8a8d4-416e-4398-9272-d2a51cb754f2.png` 先以 B 為底，加高主頂坡面與屋峰、減少天空留白，仍保留可見上緣，並固定副頂接入後方祥雲立面的關係；只將建築斗拱／配套梁板改青藍，真實樹葉仍為綠色。提示詞紀錄 `taiwan-lofty-roof-cyan-dougong-preview-prompt.json`。此為預覽，未替換三維繪稿或已確認的參考檔；固定參考現以穿插拓撲為準，主頂高度允許依本項新要求調整。

作者指出 `86f8a8d4…` 的建築細節仍太多、斗拱青藍過亮，另附舊稿局部為準，已保存 `assets-src/playground/references/taiwan-dougong-detail-reference.png`。基底稿 `exec-deb2ea74-86ab-4fb8-b1f7-0267472fad36.png` 將斗拱收成較少的深暗青／藏藍／藍紫疊壓塊面、梁板改灰青，去掉鮮亮電藍與逐層雕刻感；祥雲等次要建築紋樣也簡化為較大的流動玻璃形。保留高聳主頂、已確認穿插、亭子與樹葉。作者對此評為「差不多可以」，後續只需改善玻璃紋路的自然感，勿重新增加建築細節或改配色。該稿提示詞紀錄為 `taiwan-subdued-dougong-detail-preview-prompt.json`。

前輪玻璃紋路三版：A 清透細波紋 `exec-99f2284d-e2f6-478f-9c8d-8da543dad402.png`；B 交錯流紋 `exec-4b049b31-5763-46d9-94fc-48ac341eced8.png`；C 柔和雲絮紋 `exec-499a9098-4542-49bf-9402-97b73f09a3c6.png`。作者認為三版均不理想，要求先對照其他現有花窗再重做兩版；勿採用這三版作為新底圖。全幅與局部對照仍保存在本機可視化目錄的 `taiwan-natural-glass-texture-ABC.png`、`taiwan-natural-glass-texture-details-ABC.png`，提示詞為 `taiwan-natural-glass-texture-ABC-prompts.json`。

2026-12-02 對照 France、PTES、Guatemala、Anitabi、Egypt 的實際源圖與玻璃局部後，以 `deb2ea74…` 保留構圖重新製作兩版：A 參照 France／Anitabi 的不規則分片與片內色差，`exec-4c36d689-35a8-43c8-9d53-807a14c9e6d2.png`；B 參照 Egypt／PTES 的較長曲線片與流動紋理，`exec-12fba97d-5080-4778-8fc9-49c96ad258fb.png`。兩版均保留高聳主頂、屋頂穿插、亭子與遮擋，以及深暗青藍斗拱；仍是待作者挑選的預覽。對照及提示詞在本機可視化目錄的 `existing-window-style-study.png`、`existing-window-glass-detail-study.png`、`taiwan-existing-series-glass-AB.png`、`taiwan-existing-series-glass-details-AB.png`、`taiwan-existing-series-glass-AB-prompts.json`。生成使用內建 image_gen，未改運行繪稿、圖集或光學資料，未提交／發布。

此前暫緩的 transit 正文調整，已於 2026-12-02 按最新要求完成，見本文件最上方的文本分劃記錄；原 13→14、15→16 及其後同類移動均已處理。

GPS gap 修正：移除以 216 km/h 判為缺測的條件，清洗與地圖共用 `lib/travel/recording-gap.mjs` 的「相隔 >120 秒且相距 >300 m」錄點稀疏規則。178 段連續高速軌跡恢復實線，66 段原本只在繪圖時補判的缺口納入快照，最終 70 段缺口／2,253.9 km。原始座標、時間與航線分類均不變。舊篇的繪圖缺口門檻保持原值，未重建其他旅行。工作仍限於 taiwan 分支。

本次修正驗證通過：Taiwan 真實高速錄點與缺口邊界回歸、Egypt 快照檢查、TypeScript、81 頁靜態建置及六組瀏覽器測試。瀏覽器在閱讀進度穩定後核對全部 70 段缺口的座標與虛線樣式，確認 ground 圖層為實線，無 pageerror。改動檔案 lint 無 error；TravelMap 原有兩項 effect 依賴 warning 保留。修正只同步 taiwan，不觸發 main／Pages 部署。

新增 `/travel/taiwan-2026/` 與 `/travel/zh/taiwan-2026/`，使用既有 journal 外殼。保留繁體原稿與 Day 0–10 編號，按 11 天整理為 38 個時段／43 個定位段；混排空格與明顯誤字修訂另記在 `content/travel/taiwan-2026/EDITORIAL.md`。作者確認最後一天的象山應為壽山 LOVE 觀景臺，正文已更正；未猜改 Kyra、Bocchi 或俚語。

年度 CSV 只提取 8 月 7–17 日臺灣及香港機場範圍，公開 7,485 點、估算 2,253.9 km（包括兩段已確認航班的大圓示意，缺口不計入里程）。原稿備份與年度資料留在被忽略的 assets-src；派生快照入 generated，track 經 sync:data 單向鏡像。正文時段全部為近似值。正文照片尚未編入，卡片封面已使用作者提供的花窗參考照片。管線 `taiwan:build`，快照檢查 `check:taiwan`，瀏覽器腳本 `scripts/check-taiwan-browser.mjs`。

使用者已授權將本次 Taiwan 相關改動提交並推送到獨立的 `taiwan` 分支，供其他裝置編輯；不合併 main，也不手動執行 Pages 部署。現有工作流只對 main 的 push 自動部署。只提交本篇內容、公開派生 GPS、頁面／定義／清洗與檢查腳本、字體子集和相應文件；保留原有首頁、導航及博客等未提交改動。其他裝置依 generated 快照即可建置，無須年度私有來源。

分支提交前另由暫存區匯出獨立快照，未帶入其他本地修改或私有年度 CSV；Taiwan 資料檢查、資源／雙語檢查、TypeScript 與 81 頁完整靜態建置均通過。

驗證已通過：快照／文字檢查、TypeScript、改動檔案 ESLint、81 頁靜態導出、sync:data 與資源／雙語形狀檢查。EN／ZH 各 1440、390 px，加上 ZH 1023／1024 px 共六組實際底圖測試，章節跳轉、手動探索／恢復均正常，無 pageerror；截圖位於被忽略的 `output/taiwan-2026/` 並已目視檢查。五檔 GenWanMin2 TC 各補 403 字形、Cactus 補 430 字形，舊 cmap 無丟字，繁體正文全覆蓋，靜態導出的六個字體檔與來源一致。現有 profile／gallery 缺譯提示未改。
## 2026-12-02 年份筛选、飞行记录与交互发布批次

用户验收并授权提交上线。本批只纳入 Flightly 年份／连续区间筛选、2017 港龙回忆与其他年份更正、路线退场／进入动效、地图比例与紧凑胶囊、指针焦点圈修复，以及 Stories & frames 的单分隔线。混合 i18n 文件只暂存 Flightly 部分，首页、导航、博客、Playground 及其他本地修改保留，不纳入。发布前从暂存树导出隔离快照构建／浏览器验证，再推送 main 由现有 Pages 工作流部署。

## 2026-12-02 年份条视觉比例（本地）

用户反馈胶囊过胖，已从约 52px 收紧至 38px，与右侧缩放工具栏等高；按钮最小 32px，使用站点 --text-xs 字号、较小上下内边距及外轨留白，降低阴影和选中底色重量。手机顶部预留改为 54px。桌面与手机浏览器实测等高、无控件碰撞，鼠标拖选／长按拖选正常。本轮仅样式与说明，未提交或上线。

## 2026-12-02 年份点击焦点圈修复（本地）

拖选的 pointerdown 主动 focus 会沿用浏览器的 focus-visible 状态，导致鼠标点击后出现圆形 outline。胶囊现按输入来源显示焦点：pointerdown 标记指针模式，键盘 capture（包括从胶囊外 Tab 进入）清除标记；基础按钮关闭默认 outline，键盘 focus-visible 保留提示。真实浏览器验证键盘后点击无圈、方向键与 Tab 仍有提示，选择功能正常。未提交或上线。

## 2026-12-02 Flightly 动效与 Stories 分隔线（本地）

年份切换改为保留 SVG 节点，航线／机场按透明度淡入淡出；退出节点立即移除交互、Tab 与辅助技术可见性。线宽变化平滑、机场弹窗轻淡入，快速切换反转当前过渡，reduced motion 即时关闭。地图南部无航线空白收紧，保持 Mercator 与跨洋算法，依据所有历史大圆航线最南点自动扩展；桌面约 1.97:1，手机在地图内为顶部控件预留 66px，降低对航线的遮挡。Stories & frames 排序工具原有两个相邻竖线，移除重复一条，保留方向控件前的一条。桌面机场栏宽改为 216px，959px 以下图下方显示列表，避免紧凑地图下东京短列表被迫滚动。验证：数据／南向自动扩展、250 条大圆样例、目标 ESLint、TypeScript、79 页静态构建，以及 EN／ZH × 1440／390 浏览器回归通过；原生 CSS 过渡中间帧和快速反向切换已采样，退出节点无交互。768／900 窄平板另验纽约／东京／台北短列表完整展开。单分隔线 DOM 检查通过。已打开本地预览，未提交或上线，其他本地改动保留。

## 2026-12-02 默认全选与 2017 港龙记录（本地）

用户要求去掉 All 按钮，初始全部年份高亮／全选；当前胶囊从 2026 开始降序，拖选覆盖完整年份可恢复全部，Escape 全选，Shift＋Home／End 支持延展端点。保留桌面拖选、手机长按拖选和普通横滑，初始窄屏定位最新年份，不自动滚到最老一端。

新增本人 2017 年 HKG-TPE、KHH-HKG 港龙 KA 路线回忆，晚间仅为不确定记忆；查得 KA482／KA455／KA457 的当年参考资料，全部保存为候选，个人班号与日期／时刻仍空。当前 81 历史航段、12 回忆、57 连线、51 落点，2017 两线归入 19 前，不重复计数。研究访问与来源限制见 FEATURE_FLIGHT_RECOVERY.md。本轮数据与候选隔离检查、目标 ESLint、TypeScript、79 页静态构建及 EN／ZH × 1440／390 浏览器回归全部通过，无 pageerror；验证无 All、初始全选、完整拖选／Escape 恢复与 2017 路线入组。仍只本地修改，未提交或上线，其他本地修改保留。

## 2026-12-02 Flightly 年份筛选（本地未发布）

本人补充七条回忆年份、深圳—虹桥 2009，删除深圳—浦东回忆，保留更正来源。香港—上海已确认是现有 2026-07-29 MU510 HKG-PVG 与 2026-08-02 MU509 PVG-HKG，关联原航段，不另计数。当前 81 历史航段、10 回忆、57 连线、51 落点，所有线路均有年份，不再出现未知年份入口。筛选按 All／2026／2025／2024／19–23／19 前降序；以后年份自动降序插入。

用户先预览无框下划线方案，现改为地图内左上角浮动胶囊，右侧为缩放工具留空间。用户另要求连续年份拖选，并明确手机采用长按后拖动，普通横滑仍滚动选项；已实现桌面拖选、手机长按 350ms 拖选、边缘自动滚动、Shift＋左右键扩展／收缩、All 复原。范围选择合并年份覆盖和正式计数，地图航线／落点／弹窗同步；保持地图视图，兼容 click 不会清掉范围，分组年份整体参与。导航已拆为 flightly-years.tsx，公开 DTO 仅增年份与计数，不公开原日期、来源或私人字段。

此前单选版本 EN／ZH × 1440／390、TypeScript、ESLint、79 页构建均通过；胶囊单选四组回归也通过；连续区间的桌面／浏览器原生 touch 事件、普通横滑、边缘自动滚动、键盘及地图视图隔离专项已通过。连续范围最终版 EN／ZH × 1440／390 全部通过，无 pageerror；包含普通横滑不误选、长按拖选松手不复位、边缘滚动到更早分组、键盘扩展／收缩、真实 touch 点 All 复原，以及原有地图交互。TypeScript、目标 ESLint、数据检查、79 页静态构建均通过。已打开 3000 端口本地预览，未提交或上线，其他本地修改保留。详见 FEATURE_FLIGHT_MAP.md 年份节。

## 2026-12-02 Flightly 黑框修复与机场分栏

用户验收自适应高度后要求精简航线悬浮提示：已移除回忆航线的「航班信息待补」前缀及未使用的双语字段，所有航线统一显示两端机场名称／代码；档案来源与完整度状态不变。本次经用户验收授权提交上线，仅包含 Flightly 组件、悬浮算法、对应文案、回归脚本与文档；首页等其他本地改动不纳入，混合文件按内容单独暂存。

后续按用户确认修正弹窗高度：原估算低估了标题、内边距与行高，导致纽约／东京／台北短列表也被截断。现按 DOM 完整列表和标题的自然高度测量，计入边框、内边距、横向滚动条及 2px 取整容差；优先选能放下完整内容的位置，均不足才用最大可用空间。桌面 340px／手机 260px 改为上限；手机仍在地图下方，短列表随内容缩小。内容、字体与宽度变化由 ResizeObserver 重新测量，不改变机场分组、航线或列表组织。浏览器回归新增纽约／东京／台北无滚动且末行不裁切、长列表仍滚动、从长列表切回短列表高度复原检查；EN／ZH × 1440／390 全部通过，无 pageerror。TypeScript、目标 lint、悬浮几何检查及 79 页静态构建通过。本地预览保持在 3000 端口。

按用户要求切回最新 main，未合并 taiwan。鼠标点击 SVG 航线组时 Chrome 进入 focus 而非 focus-visible，原有规则只清除了后者的默认 outline，因此会出现黑色矩形。现在在 `.flightly-route` 基础样式清除默认 outline，保留键盘 focus-visible 的航线加粗高亮。浏览器回归新增真实鼠标点击与方向键聚焦检查；TypeScript、目标脚本 ESLint、79 页静态构建、EN／ZH × 1440／390px 全部通过，无 pageerror。拖动断言等待 React 更新，避免事件后立即读旧 transform。其他本地修改保留。

用户已选定 A 型机场分栏，并确认每栏独立上下滚动、手机左右滑动机场栏。已接入大湾区、芝加哥、纽约、北京、上海、东京六组共享感应区；地图仍保留全部独立机场与航线，各栏使用各机场原有 connections，重复目的地不跨机场去重。凸包感应区提供周边容错，重叠时按屏幕实际距离选最近机场，组内移鼠标不切换／重排弹窗；每个机场到面板的三角形安全衔接保留。触控使用原始 touchstart 坐标，避免浏览器把点击位置吸附到旁边标点。每栏标题固定，长列表独立滚动；桌面弹窗优先放到标点旁，空间不足放到上／下方，避免挡住点击位置。用户另确认手机端机场栏放在地图下方，窄屏外层横向滚动、内层纵向滚动。公开数据及 58 条路线／51 个落点未改，细节在 FEATURE_FLIGHT_MAP.md。

A 布局验收已通过：悬浮凸包／三角形几何、原始地图数据白名单与计数、目标 ESLint、TypeScript、79 页完整静态构建，以及 EN／ZH × 1440／390px Chrome 回归。六组都验证了真实鼠标或触控进入、组内移鼠标不重排；保留分机场重复目的地，验证各栏滚动互不影响、栏头固定、不带动页面；手机用实际 touch 手势验证左右滑栏不拖地图，机场栏确实位于地图下方。其余循环拖图、Ctrl 滚轮、键盘、黑框、三角形保持和无 JS 首屏检查通过，无 pageerror。实际页面截图在 `output/flightly/flightly-*-destinations*.png`，已目视检查。发布沿用 main 的 GitHub Pages 工作流；原有首页、导航、博客等修改继续保留本地。

方案对比预览保留在被忽略的 `output/flightly/layout-previews/`：A `01-columns.png` 为三栏并排，B `02-blocks.png` 为香港／深圳双列分块＋广州短块，C `03-tabs.png` 为机场切换栏；另有只截弹窗的 `*-panel.png`。`index.html` 提供方案切换、明暗和目的地悬浮高亮。使用同一份真实 HKG 12／SZX 13／CAN 3 的数据，A、B 一次完整显示 28 条，C 每次显示一个机场，不合并城市或记录。用户现已选定 A，B/C 只保留作设计备选。

## 2026-12-01 飞行记录恢复

用户已验收并授权提交上线。本次发布仅包含 Flightly／Travel 相关实现、记录与文档；工作区原有首页、导航、博客等修改不纳入。原始票据截图由 .gitignore 排除，保留本地；发布前在干净检出中验证实际待提交版本，再由 main 的 GitHub Pages 工作流部署。干净暂存快照的完整静态构建、三组算法／数据检查和 EN/ZH 桌面／手机浏览器回归已通过，发布流程沿用现有 deploy.yml。

弹窗移入识别优化：按用户要求，机场标点与弹窗最近边构成三角形安全区。鼠标在标点／三角形／面板内可无限停留，离开才延迟 200ms 关闭；跨过其他航线不抢走当前列表。基于真实弹窗尺寸和 CSS 像素做命中判断，不用阻挡地图事件的透明覆盖层。算法在 flight-map-hover.mjs，命令 npm run check:flight-hover；浏览器慢速斜向转移覆盖左右两侧弹窗。Travel history 的不分方向合并清单继续保留。


最新弹窗语义：用户要求不分方向，将所有有连线的对端机场合并为一个 Travel history（中文“旅行记录”）列表。服务端从最终无向地图航线生成去重的 connections，移除展示 DTO 的 departures / uncertainConnections；SZX 的 SHA/PVG 同组，ASW 等只到达过的点也显示对端。原始航班方向和未知字段不改写。面板悬停、固定、滚动、排序和 Escape 行为保持，58 条路线／51 个机场不变。未提交或发布。


最新机场映射：按用户要求将 8 个城市占位点换成主要机场 FCO / ICN / SIN / KUL / SHE / KWE / HGH / 白塔 HET。ICN 为本人明确确认；呼和浩特经单次询问，用户确认早于 2026-11-26 转场，使用白塔旧址（hohhot-baita），盛乐仅登记不显示。坐标来自现有 OurAirports 快照，机场名称／代码与转场有官方或航司资料；来源、字段状态与原城市映射都保留。日期、航班号、航司、中转依然为空，罗马回程 legs:null 不变。地图与悬停列表同步更新，58 条线／51 个实际机场落点，不再显示“机场待确认”城市标签。GeoNames 署名只在实际使用城市点时出现。未提交或发布。


新增机场悬停目的地列表：从正式航段与明确方向的回忆派生 departures；方向未知的机场对另列 uncertainConnections。机场／城市名称按语言排序、去重，不把单向到达反推成出发。鼠标悬停、键盘聚焦与手机点选都可查看，点击固定，长列表内部滚动，移入面板保持打开，Escape 关闭。原始航班数据不传客户端，路线总数与计数不变。实现、数据规则和交互验收见 FEATURE_FLIGHT_MAP.md。


本轮统一中英文 Travel 三个章节的底部分割线，抽为 travel-section-heading.tsx，并将 Flightly 基础航线加粗到 1.3px。新增 11 条独立路线回忆（index.routeMemories），具体航班字段留空，不改原 87 段计数；地图去重为 58 条连线／51 个落点（43 机场、8 城市）。深圳—上海覆盖虹桥和浦东；既有虹桥、香港—浦东不重复计数。罗马至香港仅画授权的城市对，原回程 legs 仍为 null。机场未明用来源明确的 GeoNames 城市位置，提示“机场待确认”；地图下有 CC BY 4.0 署名。细节见 FEATURE_FLIGHT_RECOVERY.md 与 FEATURE_FLIGHT_MAP.md，未提交或发布。


地图交互追加：任意倍率可水平循环拖动；按 Ctrl＋滚轮围绕鼠标缩放，普通滚轮继续滚动网页。只绘制当前世界与相邻两份副本，底图 defs/use 复用，路线／机场高亮共享且不重复增加键盘停靠点。纬度边界与 1–6 倍范围保留，复位在原始倍率平移后也可用；循环拼接处不显示底图裁剪描边。预览仍运行于 http://127.0.0.1:3000/travel/zh/#flightly，浏览器验收脚本新增循环与滚轮专项检查。未提交或发布。

Flightly 展示方案已收敛为 Stories & frames 前的单张太平洋居中墨卡托地图，减少信息与操作，不做沿路线移动的小飞机。已实现 `lib/travel/flight-map-geometry.mjs`：复用球面大圆插值，默认中央经线 150°E / 大西洋切口 30°W，旋转后按球面交点分段，处理切口端点和极区裁剪。`npm run check:flight-map` 验证美欧两侧拆分、中美连续、反向与不同中央经线、250 组固定随机路线；几何预览图已目视核对。已接入中英文 Travel 的 Stories & frames 前。服务器从 81 个历史航段派生 49 条无向路线、43 个物理机场；6 段待出行不进入地图。OurAirports 坐标与来源保存于 airports.json，旧／新湛江分开。客户端只接收显示几何，支持缩放、放大后拖动、悬停／触控提示与单一 roving Tab 入口；无飞机动画，禁用 JS 仍显示地图。接入与验收见 `FEATURE_FLIGHT_MAP.md`。本轮未提交或发布，原有首页等改动保留。

最新收到的 GOL 行程截图与既有 G31866 / G31279 两段完全匹配，已在 `2026-gol-brazil-domestic.json` 追加来源，未新增航段。截图原图和哈希留存；月日、时刻、等级及计划机型一致，年份仍由原 PDF 明确支持。记录总数仍为 87，待出行仍为 6。

最新录入 `2023-southwest-chicago-new-york.json`：12 月 20 日 WN2124 MDW-LGA（13:35-16:35，2h）和 27 日 WN255 LGA-MDW（21:25-22:55，2h30m），日期明确 2023 年，均为当地计划时间，机场层面闭环。另据用户说明及日期覆盖的公布班表补齐原 BUD-NGB-CAN 两段计划：FM898（3 月 23 日 19:55 至 24 日 13:55）、MU5237（24 日 16:50-19:10），宁波中转 2h55m，全程 16h15m 与原预订一致。执飞方 FM / MU 按本人说明结合计划对应；实际时刻未知，MU5237 历史索引与原页无日期不同版本的限制保留。未新增这两个已有航段。统一索引现为 13 份档案、87 个航段（37 个历史列表、15 个活动、33 个行程单、2 个认可重建），其中 24 段本人确认乘坐、6 段未来预订。已接入 Flightly 地图。

此前从 GOL 葡语行程单录入 `2026-gol-brazil-domestic.json`：2026-12-12 G31866 GIG-IGU（16:10-18:25）、12 月 15 日 G31279 IGU-CGH（12:35-14:15），按记录日 12 月 1 日标为待出行。订座等级 M / O，计划机型原文保留，座位未确认不作无效票处理；AMERICAN AIRLINES 属常旅客栏，不写成执飞方。单页 PDF 已渲染核对，哈希及原路径留存。

此前从预订截图录入 `2026-cairo-aswan.json`：2026-11-20 SM135 CAI-ASW，当地计划 18:20-19:40，最晚登机 17:50 单独保存为 `scheduledLastBoardingLocal`。原图及哈希已保存，实际起降与明确执飞方未知；没有套用此前 PDF 的乘坐确认。

此前录入 `2026-copa-chicago-rio.json`，Copa 巴西往返四段：2026-12-09 CM236 ORD-PTY、CM486 PTY-GIG（10 日到达）；12 月 20 日 CM872 GIG-PTY、CM228 PTY-ORD。相对记录日 12 月 1 日均为待出行，标为 `scheduled`，不沿用上一批已乘坐确认。第 1—2 页已渲染核对，CM228 跨页信息正确配对；计划机型代码保留，实际运行字段未知。

此前完成 10 份 PDF 与 2026 年 AA 波士顿邮件批次，`document-itineraries-2025-2026.json` 新增 17 段，另外 7 段在历史列表及 Alaska 原文件补充来源，没有复制。所有相关 PDF 页面已经渲染并视觉核对，原路径、哈希和页码随来源保留。用户确认本批“都实际乘坐过”，24 段各自标记 `user_confirmed_flown`；实际起降时间仍未知。省略年份的票面逐字段保留推定依据，其他乘客与订位／付款／证件信息未录入航线字段。完整来源对应关系见 `FEATURE_FLIGHT_RECOVERY.md`。

该 PDF 批次补齐 AS587 计划 08:02-10:40、AS823 13:30 至次日 16:00，明确 ORD-SEA-NRT 为同一预订。AS823 原文 `Alaska As Hawaiian Airlines`、Avianca 两段的子公司执飞原文保留，未强行填未知代码。柬埔寨 A321 仅存计划机型。大湾区 PDF 只采用第 2 页本人票据，BUD-CAN 摘要未给出的宁波中间计划时间当时留空，后续班表交叉核对已补充，见最新状态。

此前将 AS123 的 Outlook 日历摘录合并至 `alaska-activity-2025-2026.json` 中已有 2025-03-24 ORD-ANC 航段，没有重复新增。用户确认 09:00 是芝加哥当地计划起飞时间，日历显示 6h55m；据此推算安克雷奇同日 12:55 到达，到达日期／时刻标为推算，实际运行时间仍未知。原活动记录、日历摘录及确认均保留，未访问个人日历。

此前录入长荣 2023-09-02 HKG-TPE-ORD 行程单，文件为 `2023-eva-hong-kong-taipei-chicago.json`。BR868 13:40-15:25，BR56 20:00-20:45，均当地计划时间；四个日期栏均为 9 月 2 日，台北计划衔接 4h35m。两段 Class S，来源明确由 EVA AIR 执飞，`operatingCarrierIata` 按单据保存为 BR；实际运行时刻仍未知，原图与哈希已保存。

此前从 Alaska 活动摘录录入三段，文件为 `alaska-activity-2025-2026.json`：2026-06-24 AS823 SEA-NRT、同日 AS587 ORD-SEA，以及 2025-03-24 AS123 ORD-ANC。用户确认日期均为当地起飞日期；原始 Q/S/X、Credited 和无列名数值保留，数值不用于实际距离。AS123 的计划时间后续由日历补充，其余两段已由日本行程 PDF 补充；AS123 与 UA123 的旅行关系仍未自动归并。

此前录入 2024 年 3 月芝加哥—巴黎往返，文件为 `2024-chicago-paris.json`：3 月 13 日 DL8417 ORD-CDG，计划当地 18:30 至 14 日 08:25；3 月 25 日 DL8494 CDG-ORD，13:10-16:20。年份由用户明确提供，原文星号与 Economy Light (E) 保留；缺少执飞脚注，实际执飞信息留空。

此前从 9 张航旅纵横历史截图录入 37 个不同航段，文件为 `umetrip-history-2017-2026.json`，覆盖 2017-08-14 至 2026-08-02。合并 5 处滚动重叠，3 条无效／退票／换开项只存研究区。原图及哈希保存在证据目录和来源记录中。同日分组日期、次日到达标记已逐项保存；显示时刻含义不明，使用 `displayedDepartureLocal` / `displayedArrivalLocal`，计划和实际时刻仍未知。旧湛江与吴川用物理机场标识区分，暹粒吴哥国际为 SAI。

此前新增 Frontier 邮件里的 2025-11-04 JFK → ORD，航班 F91043（原文数字号 1043，F9 前缀按邮件品牌识别）。用户已确认日期是 11 月 4 日；当地计划 11:00-12:45、2h45m，实际时刻仍未知，文件为 `2025-frontier-new-york-chicago.json`。

已按用户要求创建并切换到 `codex/flightly` 分支。工作区原有首页等未提交改动原样保留。航线档案目录为 `content/travel/flights/`，新增 `index.json` 统一登记旅行文件，`README.md` 说明录入与读取规则。用户要求 2014 年罗马回程先留空，现标为暂缓恢复，不继续追问；接下来记录其他历史飞行。

已从用户提供的 United 活动 CSV 导入 12 个航段，文件为 `united-activity-2025-2026.json`，作为跨旅行导入批次登记索引。用户比对后确认 `Transaction Date` 就是飞行日期，覆盖 2025-04-01 至 2026-11-27；未知时刻、机型、到达日期及实际执飞航司仍留空。每段可追溯到原始行号，源文件 SHA-256 随档案保存。当前共 14 个航段（12 个文件来源、2 个 2014 年认可重建），回程候选不计入。

另从用户行程单截图录入 2024 年 ORD-BOS 往返：6 月 28 日 UA378、7 月 3 日 UA357，日期与计划时刻已存入 `2024-chicago-boston.json` 并登记索引。原图留在 `assets-src/flight-evidence/`。当前累计 16 个航段记录，其中两段为行程单证据，尚无实际起降时间或最终乘坐状态；不能据行程单计算实际延误。此前阿拉斯加去程尚未补齐，2014 罗马回程继续暂缓。

开始建立个人飞行档案，数据在 `content/travel/flights/2014-europe.json`，规则见 `FEATURE_FLIGHT_RECOVERY.md`。用户接受 2014 年暑假欧洲行去程重建为 SU213（HKG → SVO）接 SU2460（SVO → CDG），具体日期及实际时刻仍未知。回程已更正为罗马出发、香港晚间抵达，中转情况未知，尚未生成飞行航段。没有新增页面或发布操作。

用户随后确认是自由行，并提出回程俄航经莫斯科的假设。已保存 SU2403 接 SU212 的夏季参考组合；可参考衔接，但次日上午抵港与记忆冲突，仍为未确认假设，不计入正式飞行航段。

回程较倾向直飞但未确认，国泰 CX292 仍与晚间抵港记忆冲突。已另外保存阿联酋经迪拜和卡航经多哈的晚间抵港候选，前段及具体日期仍待核实。ITA Airways 因 2021 年才开始运营而排除；旧意航 Alitalia 单独保留核查结论，未找到 2014 年罗马至香港直飞证据。所有回程候选均未计入正式航段。

---

## 2026-11-30 Egypt 2026 日志、花窗与照片

后续界面命名统一为 Wanderlogue／Wanderlogues，Travel 卡片的阅读链接共用 `lib/i18n.ts`，不再按篇覆盖；链接上方的地图类型说明仍使用各篇原有 `cardMeta`。注册表改为渲染时调用 `getTripCards()`，修复本地开发进程保留旧卡片资料、导致 Egypt 封面节点未生成的问题。卡片布局、遮罩及悬浮圆形展开参数不变；详细规则见 `FEATURE_HOME_NAVIGATION.md`。

实际旅行日志为 `/travel/egypt-2026/` 和 `/travel/zh/egypt-2026/`。旧的独立行前计划已在 2026-12-01 移除。人工正文在 `content/travel/egypt-2026/story.json`；十天共 30 个可见时段，内部保留 38 个原始定位段。相邻同名时段只显示一次编号、胶囊和完整激活条，不自动补标题。原文仅整理段落与混排空格；待确认的时间归属单列在 `TIMING_REVIEW.md`。保留 Beta 和整理期 `noindex`。

公开 GPS 快照入库 `generated/travel/egypt-2026/`，构建时由 `sync:data` 镜像大轨迹。三段机场间航线采用大圆，飞机沿球面切线朝向，跨夜飞行保持时间连续。私有年度 GPS、原稿和全尺寸原图均不发布。

Travel 与 About 的地球仪共用 `content/about/travel.json`。Egypt／埃及已从 `wishlist` 移至 `visited`，保留原坐标；清单采用作者手动整理的条目、名称和顺序，Egypt 在最上方。当前 17 个已到访条目、10 个心愿条目，中英文列表和标点分类同步。数组先后顺序即显示顺序，尚未启用日期自动排序或拖拽编辑面板。

Playground 现为五扇实窗、三扇预留空窗；Egypt 使用 `ring-1-02`，原四扇的图集序号保持不变。窗面分片、装饰格、地面与空气彩光共用动态。日出光影用固定距离体积采样、面积过滤及 4096² 阴影图稳定连续播放。加载时保持赤道晨光，Enter 时开始播放；地图选点继续或恢复播放，保留当前模拟时刻。合并保留远程主分支已有的访问统计、双语入口、相机惯性和夜间材质更新。

日志封面取自花窗原始照片 `IMG_3476.jpeg`，发布版为 `public/assets/photos/travel/egypt-2026/cover.webp`。Gallery 新增精选 `img-3673`，标题 Dusk on the Nile／尼罗河暮色，拍摄时间与坐标由 EXIF 读取。相册现为 50 张，两档 WebP 入库，原图留在被忽略的 `original/`。

本轮通过 Egypt、Playground、资源引用、双语字段和轨迹镜像检查；完整静态构建通过。浏览器及发布检查记录见 `INTERACTION_AUDIT.md`。此前各节保留历史状态，现行日志与窗位数量以本节为准。

---

## 2026-11-17 页面访问量迁移到 GoatCounter

首页 Page views 不再请求 Busuanzi。全站追踪组件在
`components/analytics/goatcounter.tsx`：根布局只在 `tuoruipeng.com` / `www.tuoruipeng.com`
加载固定 SRI 的 GoatCounter v5 脚本，并在每次 Next.js pathname 变化时手动发送 page view；
`no_onload` 防止首屏重复，`no_session` 让指标与页面上的 Page views 文案一致。本地开发和
GitHub Pages 预览域名不计数。

中英文首页通过 `components/home/site-page-views.tsx` 读取公开的 `TOTAL.json`，显示
`content/site/profile.json` 中 `legacyStats.sitePvBaseline`（当前 24,823）加 GoatCounter
新计数。GoatCounter 账号代号也配置在同一文件的 `analytics.goatCounterCode`；它不是密钥。
账号设置必须打开 **Allow adding visitor counts on your website**，否则公开总数接口只会回退
显示旧基线。GoatCounter 的公开访客计数最多缓存约四小时，因此首页数字不会逐次实时跳动。

---

## 2026-11-16 Atelier du vitrail 接入站点

`/playground/` 已接入中英文主导航、首页原 Project 卡位和旅行页简介。现场保留浮空日晷、四扇实窗、四扇预留空窗和中央樱花树。光照由世界地图、日月计算与时间播放驱动。近景与全景的界面淡变跟随镜头，从花窗打开游记后可返回该近景。

Playground 随 `main` 的静态构建与 GitHub Pages 工作流发布。现役文件、制图、交互和扩展说明见 [AtelierDuVitrail 工程手册](AtelierDuVitrail/README.md)。旧庭院和日晷施工记录已归档，旧庭院运行代码可从 `3598146` 查阅。

本地静态导出通过，共 76 页。Chrome 已核对 768–1440 px 中英文导航、手机菜单、首页截图、旅行页简介顺序和真实 WebGL 入口；从游记返回 Playground 时已验证恢复法国花窗近景。

---

## 2026-11-06 发布分支统一

`main` 定为唯一发布分支，Guatemala／France 日志汇入 `main`。
相册徽章源在 `assets-src/gallery-badges/`，灯箱可下载当前展示的 `large` WebP。

---

## 2026-11-05 内容与派生数据清理

四篇旅行日志的人工内容保留在 `content/travel/<id>/`；PTES 轨迹与诊断、巡礼站点/路线/Anitabi 快照、France 地点/路线及路线试验缓存均移到 `generated/travel/<id>/`，并继续入库。巡礼标题、概述、结尾和各站 `note` 独立为 `content/travel/just-because/story.json`；定义文件在构建时组合两侧。Guatemala 沿用上一轮的同样分层。PTES 轨迹仍由 `sync:data` 镜像到原 `/data/travel/ptes-2025/track.json` URL；其他三个日志的派生 JSON 只在构建时 import，不再作为 `public/data/travel/` 里的独立文件。`check:refs` 覆盖 `generated/`，中文字体扫描按文件覆盖其中会显示的文字，跳过研究缓存。

相册印章源 SVG 从 `public/assets/gallery/badges/` 移到入库的 `assets-src/gallery-badges/`，生成的 TS 从 `components/gallery/` 移到 `generated/gallery/`；`npm run badges` 产生的图形数据与迁移前逐字一致。使用说明移到 `structure_file/GALLERY_BADGES.md`。

本节记录当前路径，下面各历史轮次中的旧路径以本节及对应 FEATURE 的最新部分为准。

---

## 1. 一句话现状

Next.js 16 静态导出的个人站（发布分支 `main`）已完全取代旧 Jekyll 站：
全部主路由（Home / About / CV / Blog / Project / Travel / Guestbook）上线真实内容，中文 `/zh` 覆盖主路由
（`/about/zh` 是亲笔原文，其余挂机翻声明条）。
**Travel 是当前最重的模块**：hub（地球仪 + 游记 tiles + 相册墙 + 心愿单）、ptes-2025 互动游记、just-because 巡礼地图、guatemala-2026 三维地形游记。
2026-10-17 整棵新树（含 213 MB `public/assets/`）入库；**2026-10-18 首次部署成功并覆盖旧站**
（commit `2f2b7b7` / Actions run `39081897536` success，线上 `tuoruipeng.com` 已是新站，旧 Jekyll 的 `/gallery/` 等路由 404）。发布方式见 §4。

## 2. 技术栈（勿改）

- Next.js **16.3.4** App Router + React 19 + TS strict + Tailwind **v4**（CSS-var tokens），`output: "export"` → `out/`
- 部署目标：GitHub Pages（v1ncent19.github.io，`public/CNAME` 已就位）；**静态导出约束一切——禁止 server-only 特性**
- 评论 giscus（`@giscus/react`）；中文字体自托管子集化（GenWanMin2 TC + Cactus 深兜底）
- 地图 MapLibre GL（`/travel` 地球仪、ptes-2025、just-because）

## 旅行日志重构（2026-10-24）

两个日志已接入公共骨架、工具栏、章节导航、跳转与分隔拖拽；四个路由为薄入口。内容定义在 `lib/travel/log/definitions/`，正文和镜头仍分别维护。新增流程与验收命令见 `FEATURE_TRAVEL_LOG.md`。统一断点为 1024px，原 901–1023px 的 PTES 双栏调整为上下布局；默认比例和正文排版保持。此次不提交或发布。 开屏幕布随后修复为全屏覆盖后从左向右揭开；完整加载和 Next Link 导航均启动，动画过程验收使用 `check-travel-log.mjs --entry`。

## 本轮收尾（2026-10-25）

- 中英文首页保留原网格与悬浮效果、标题加一句说明；确认复用中央箭头，只呈现原版圆底与外圈。About 整组文字下移尚未实施，先前整体留白调整已撤销。
- 桌面导航共用完整胶囊底板，下划线按文字居中、排除 Beta；Recent Posts 分类胶囊与 Blog 大小写一致；全站辅助徽标独立控制字号与留白，不修改正文与导航主文字字号。
- Travel 卡片经同色源页蓝幕交接到日志幕布；浏览器返回清理确认与恢复悬浮状态，并保留本标签页画廊设置。Travel hub 的三层优先级为 pinned → featured → 当前排序：四篇游记均 featured，目前没有 pinned 或图钉图标；Beta 仅 Guatemala 显示。用户撤回后续 Anitabi 幕布故障报告，未据此再改幕布。
- 本地 Webpack 静态导出 70 页、类型、目标文件 lint、223 条资源引用检查通过；双语检查无错误，已有缺译提示保留。浏览器验收含 16 组导航、30 组字号比对、24 次卡片返回及明暗幕布交接，方法与限制见两份 FEATURE 文档及 `INTERACTION_AUDIT.md`。
- 本轮未 commit、push 或发布。此处记录的是本地验收，不能作为线上版本状态。

## Guatemala 三维地形日志（2026-10-28）

- 内容分层修订（2026-11-05）：`content/travel/guatemala-2026/story.json` 是唯一正文、章节时间、照片说明与镜头真源；`generated/travel/guatemala-2026/data.json` 只存公开的路线、媒体位置、地点和署名。定义文件在构建时组合两者；改文字不再手工同步生成文件。迁移时把原页面正在显示的文字并回 `story.json`，保留既有未提交修改。私有输入只在更新 GPS/照片时需要。
- 新增 `/travel/guatemala-2026/` 与中文镜像，接入公共日志外壳的新 `terrain` 类型；中文正文、9 个章节、906 点路线、25 张去元数据照片与一张 Starbucks 占位图已可运行。
- 地图使用本地 Terrarium DEM、素色贴图与平滑 100 m 等高线，支持三维跟随、手动探索后恢复、卫星切换、首尾环绕、山峰/营地/起点标记及滚动联动照片框。
- 全年 GPS 与带 EXIF/QuickTime metadata 的原始媒体仅在 `assets-src/` 私有目录，均被 `.gitignore` 拦截；分支只提交裁切路线、位置展示数据、去元数据 WebP/MP4 与地形派生资源。另一台设备可直接继续正文、镜头和界面工作，重生成媒体/路线才需私下复制母版。
- 完整职责、生成命令、交互不变量与异机接续见 `FEATURE_GUATEMALA_TERRAIN_LOG.md`。`main` 推送触发 Pages；其他分支不触发。
- 2026-10-29：三种日志共用开场阅读提示和三列元数据窗格；正文 autoplay 经体验后撤回，地图和不同密度内容继续由用户滚动协调。Guatemala 修复 PTES 式章节吸顶交接，并让地形/路线在幕布后预载、揭幕后直接环绕总览；路线联动、照片避让、相机校正和环绕均已限频/抽样。新增 10 张照片与 2 段去 metadata 的 H.264 MP4，地图对视频显示 WebP 代表帧；当前共 35 张发布照片、2 段视频及一张占位图。Guatemala 卡片显式显示 2026.06.01，排序以 `end` 为日期真源；除最高优先级的 PTES pinned 卡外，其余日志与 featured 照片共用同一精选时间线。

## 3. 当前状态（2026-10-25）

| 项 | 状态 |
|---|---|
| **content/ 组织** | 已按路由段重排（`about/ blog/ cv/ project/ travel/ site/`），双语统一为 `{en,zh}` 一种写法 |
| **public/assets/** | 已按页面归属重排（`about/ home/ cv/ project/ gallery/ photos/`）；相册原图层除外（145 MB，不上线、git-ignored，**同时充当 `gallery:gen` 的源目录**） |
| **部署** | ✅ 2026-10-18 上线（`2f2b7b7`）：主路由全 200，相册 48 张缩略图正常，旧 Jekyll 路由（`/gallery/`）404 |
| Travel hub | MapLibre 地球仪 + 游记 tiles + 「Stories & frames」相册墙 + 心愿单清单 + 双向 hover 联动 |
| ptes-2025 游记 | 沉浸式互动游记（粘性地图 + 胶囊吸顶 + 进度条 + 幕布动画），景点标点 73 个，正文 14.8k 字按 GPS 投放。**移动端进度条已改成可拖拽条（2026-10-24）** |
| 巡礼地图 | `/travel/just-because`（+zh）已上线：36 个对比点 + 273 点环线 + 可缩放相机 + 滚动联动。**还差用户填 `outro` 与 36 条 `note`** |
| Guatemala 地形日志 | `/travel/guatemala-2026`（+zh）本地完成首轮：三维地形 + 等高线 + 906 点路线 + 25 张发布照片 + 9 章节镜头；已并入 `main` |
| 两页共用的进度条 | **移动端普通可拖拽条 + 拖动时浮出章节方框**（2026-10-24，v21，推翻 v17 水银温度计）；桌面竖轨圆点白环已修复。共享代码 `lib/travel/use-scrub-track.ts` + `lib/travel/scrub-chapters.ts` |
| Blog 索引 | md 文章 + 游记卡合并（`lib/blog-travel.ts`，读取时合并，按日期倒序），无「假 md」。**游记卡日期用 `tripPostedAt()`（= `end`）** |
| 相册 | 49 张（含 2026-10-25 新加的 `img-6308`），源目录 = `public/assets/photos/gallery/original/`。`thumb` 宽 640、`large` 长边 1680。**「精选集」= 置顶不是筛选**（2026-10-25），墙上永远 49 张全在 |
| 双语 | 全站只有一种写法 + `npm run check:i18n` 守卫；`/project/zh/*` 曾显示英文摘要的 bug 已修 |
| 字体 | **拉丁 = 自托管 EB Garamond 可变字体**（2026-10-25，106 KB / 2 文件，OFL）；中文 = GenWanMin2 TC 子集。Latin 按 400–800 字重分别注册并校准 `size-adjust`（111.11%–117.5%，共用两个 URL）保留英文大小；已移除 body 全局补偿，让中文恢复约 9.36% |
| 字号 | **小字抬了一档，正文未动**（2026-10-25，用户选「保守档 B」）：`--text-xs` 12.96px / `--text-sm` 14.69px，另加一条 `html :is(...)` 把 9/9.5/10/10.5/11px 的任意值一并抬到 12.96px；`.prose code` 0.84em → 0.93em。辅助徽标另用语义字号与 padding，避开全局抬升；正文 token 与容器宽度保持，字体恢复可能改变中文换行。现行参数见 `FEATURE_HOME_NAVIGATION.md` |
| 遗留 | 底图合规、ptes-2025 隐私（两条都等用户拍板）；9 处 anitabi 标点歧义；中文子集需覆盖 `content/travel/`；**行宽未修**——blog cpl 90.3、首页 105，超出舒适区 60–75，用户暂未采纳收窄方案 |

## 4. 发布（GitHub Pages）

**唯一入口：`git push origin main`。** 推上去就自动部署 —— 不需要本地 `out/`，不需要 `gh-pages`
分支，也不用把 `out/` 提交进仓库。`.github/workflows/deploy.yml` 在 push 到 `main`
（或手动 `workflow_dispatch`）时执行 `npm ci` → `npm run build` → 上传 `out/` → `deploy-pages`。
**`main` 是唯一发布分支。**

一次性前提（已配好，换仓库才需要）：Settings → Pages → Build and deployment → **Source = GitHub Actions**。

2026-10-18 留存的部署验收快照（不是当前线上版本查询）：`nextjs-rebuild` 当时成功 run = `39081897536`（`2f2b7b7`）。之后每次 push
都会重新构建；构建失败时线上**保持上一次成功的产物**（不会变空），所以「推了但页面没变」先查 Actions。

### 发布前自检：本地绿 ≠ CI 绿

CI 是**干净检出**，只有被 git 跟踪的文件。凡是「本地有、却被 `.gitignore` 挡住」的资源，本地构建能过、CI 会挂：

```bash
# 用 HEAD 的内容复现 CI 的视野，再跑 prebuild 里最脆的那一环
rm -rf /tmp/ci-sim && mkdir -p /tmp/ci-sim
git archive HEAD | tar -x -C /tmp/ci-sim
cd /tmp/ci-sim && node scripts/check-refs.mjs      # 退出码必须为 0
```

2026-10-17 的 run #12 就是这么挂的：`content/travel/gallery/items.json` 里当时 48 处 `originalUrl` 指向
`public/assets/photos/gallery/original/`，而该目录被 `**/original/` 忽略规则扫了进去 → CI 拿不到这些文件 →
`check:refs` exit 1 → 构建阶段就失败，部署根本没发生。把 142 MB 原图入库后 push 又反复 HTTP 408 超时，
于是 **2026-10-18 取消「下载原图」功能**：清单不再有 `originalUrl`、灯箱不再有下载按钮、原图只留磁盘当母版
（git-ignored）。原因写在 `.gitignore` 与 `scripts/gallery.mjs` 头部注释里 —— 不要再把它入库。

改完之后，干净检出（`git archive HEAD`）里 `check-refs` 是 rc=0（221 条引用 / 65 个 content 文件全部解析），
这次 push 也只推了 9 个文本文件，秒过。

### 上线后验证

```bash
curl -s "https://api.github.com/repos/V1ncent19/v1ncent19.github.io/actions/runs?per_page=1"  # 看 conclusion
curl -o /dev/null -w '%{http_code}\n' https://tuoruipeng.com/travel/just-because/             # 新路由 200
curl -o /dev/null -w '%{http_code}\n' https://tuoruipeng.com/assets/about/cal.png             # 新资产路径 200
```

**2026-10-18 实测**：`/` `/travel/` `/travel/zh/` `/blog/` `/cv/` `/about/` `/project/`
`/travel/ptes-2025/` `/travel/just-because/` `/guestbook/` 全 200；`/travel/` 的 HTML 里 48 个
`/assets/photos/gallery/thumb/*.webp` 全部命中；`original/IMG_2408.jpeg` 404（**预期**，不上线）；
旧站 `/gallery/` 404 —— 覆盖完成。

页面有 `Cache-Control: max-age=600`，部署成功后旧页面可能还挂 10 分钟；`Last-Modified` 变了才算真换掉。

### 提交纪律

- **禁用 `git add -A` / `git add .`**（`b3baff4` 曾误提交 158 个构建产物）。按路径显式 add。
- `mv` 而非 `git mv` 之后索引会留**幻影路径**：提交前查 `git diff --cached --name-status | grep RD`。
- 撤销误提交用 **mixed reset**（`git reset HEAD~1`）；`--soft` 会把文件留在暂存区，之后加 `.gitignore` 对它无效。
- 删/移动资源时**必须让删除与新增进同一个 commit**，否则线上会出现「旧路径已删、新路径未上传」的全断图状态。
- agent 不代 commit/push，除非用户明确同意。

## 5. 验证流水线（每轮改动必走）

```bash
npx tsc --noEmit                    # 1. 类型
npx eslint <改动的文件>              # 2. lint
NODE_OPTIONS= npm run build         # 3. 静态导出（NODE_OPTIONS= 绕过安全 shim）
# 4. 视觉验收：serve out/ + Chrome 探针（见下）
```

prebuild 自动跑 `badges → sync:data → check:refs → check:i18n`，任何一环失败就不出包。

**⚠️ 静态预览与探针的坑**：

- `npx serve` 会把所有目录路由 200 回退到根页面 HTML（假象 = React #418）。一律用
  `cd out && python -m http.server 4173 --bind 127.0.0.1`。
- **Chrome / serve / 探针必须同一命令块启动**（后台进程随块结束被杀）；Chrome 加
  `--no-proxy-server --user-data-dir=<绝对路径> --window-size=1600,900`。
- 探针脚本必须放在 `C:/Users/V1nce/.workbuddy/binaries/node/workspace` 里跑
  （ESM 不认 `NODE_PATH`，放别处会 `Cannot find package 'playwright-core'`），**用完即删，别放进仓库**。
- **⚠️ build 失败时 `out/` 仍是上一次成功的产物**，探针照跑不报错、测出来全是旧数据 ——
  每次都要单独确认 build 成功。
- **`page.screenshot({ scale: "device" })` 在本机不生效**，输出仍是 CSS 像素（1440 宽页面
  只给 160×8，而非 640×32）。要读渲染像素就把 clip 按 CSS 像素放大，别指望 dpr。
- **样式表查不出层序问题**：两页 computed style 可以逐字段相同，而画面上一个「实心无边缘」、
  一个有白环 —— 差别只在绘制顺序。**视觉层级一律用 `document.elementsFromPoint()` 的栈顶
  判定，或用 PNG 解码后的像素行**（直接检查截图像素，不依赖样式表推断绘制顺序）。
- **找 `.read` / `.active` 元素要扫多个滚动位置**（0.15 / 0.25 / 0.35 …），单一位置经常
  一个都没有 → 探针拿到全白样本还"通过"。
- `next dev` 在本环境会反复死掉，所以验收一律走 `out/`。
- **相册网格是 round-robin 分列，DOM 顺序 ≠ 显示顺序**（2026-10-25）：`cols[i % columns].push(entry)`，
  所以「DOM 里前 6 个 `[data-gid]`」是第 0–1 轮，不是排序结果的前 6 个。探针还原 `flow`
  必须**每列轮流取一个**。另外行程卡（`story-*`）也带 `data-gid` 且排在最前，
  判「是不是照片」要对照 `items.json` 的 id 集合 —— 曾因此误判「置顶没生效」，其实是探针的算法错。

## 6. 新功能怎么启动

1. **先读**：本文件 → `ARCHITECTURE.md`（找相关模块现有实现）→ `CONVENTIONS.md` 和相关 `FEATURE_*.md`（规则与工程坑）。
2. **守则**：多方案先问；不编造数据；移动端行为有显著变更先确认预期；不自动 commit/push。
3. **实现**：改代码 → 走 §5 → 视觉改动用探针截图目视验收。纯文档整理只需核对引用、现行实现与 diff，不重复构建应用。
4. **收尾**：更新本文件当前状态；定案落到 `structure_file/` 对应文档，试验/撤销与交互验收追加 `INTERACTION_AUDIT.md`（分工见 `README.md`）。

## 7. 文档地图

| 文件 | 内容 |
|---|---|
| `README.md` | **文档索引**：每份文档回答什么问题、改什么要同步哪份 |
| `handover.md` | 本文件 —— 进度与启动入口 |
| `ARCHITECTURE.md` | 系统现状：创作内容地图、content 布局、双语模型、路由树、目录职责、脚本清单、数据管线、样式体系 |
| `CONVENTIONS.md` | Agent 守则 + 锁定的 v1 设计基线 + 历次决策（含已作废条目）+ Typography |
| `GALLERY_ADDING_PHOTOS.md` | 相册加照片的操作流程（照做即可；源目录 = `public/assets/photos/gallery/original/`，git-ignored） |
| `FEATURE_HOME_NAVIGATION.md` | 首页、总导航、标签、卡片点击与返回的最终规则及验收边界 |
| `FEATURE_TRAVEL_LOG.md` | 三类旅行日志公共骨架、独立边界、入口幕布与新增流程 |
| `FEATURE_GUATEMALA_TERRAIN_LOG.md` | Guatemala 三维地形日志：交互、镜头、照片、私有输入与派生资源管线 |
| `FEATURE_PILGRIMAGE.md` | 巡礼地图：现状、管线、数据格式、实现不变量、待办、轮次记录 |
| `archive/` | 2026-09 初的重建规划原稿（Stitch 导出、迁移审计、实施规范），仅考古，**内容多已过时** |

## 2026-12-04 日本见学全文修订（草稿）

新版作者稿已补齐日本见学 12 处已访正文及 10 处明确推荐等级，沿用 3 个区域、32 个标点、5 组双向对照与原预约链接；小津和纸／证交所等级保持空白。赤坂／京都合评以 paragraph 引用共用一份原文，两处阅读分别保持当前区域、标点与各自官方链接。五种字体子集重编并检查实际中日文字形覆盖。编辑说明与未提供的图片占位不公开；详见 `content/travel/japan-kengaku/README.md`。仅更新 japan-tour 工作树，未提交、未合入 main 或发布。

验证（2026-12-04）：83 页静态构建及类型、资源引用、双语、目标 lint 通过；Edge 1440 中文／390 中文／1440 英文减少动态效果通过，12 处正文、10 处等级、5 组双向对照、共享激活条、区域跳转、迎宾馆引用与自托管字体均通过，无页面异常。五种字重完整覆盖实际 1,091 个中日文字符（含 61 个假名）。结果在忽略的 `output/japan-kengaku/`。


## 2026-12-05 地图标点激活

日本见学地图沿用 TravelGlobe 的两种标记语言：去过是蓝色实心点与柔和扩散光晕，想去是橙色空心虚线环与外扩的虚线波纹。橙色中心 `fill: none`，透出实际底图，静态光晕也只画环而非填色。两者均以较大的外圈在约 240 ms 内收拢、离开时约 200 ms 退回；波纹周期 2.6 秒，各点错开相位。当前阅读、悬浮与键盘焦点共用该激活效果，未激活点不持续脉冲。

实现为 PlaceRecordMap 内的装饰 SVG 和 travel-place-records.css；只对内部圆环做 opacity／transform 动画，不触碰 MapLibre 负责的标点定位 transform，不增加逐帧 React 更新。减少动态效果时取消波纹，保留静态激活圈。标签、ARIA 状态、标点常显、点击跳转与区域镜头逻辑沿用。

验证（2026-12-05）：83 页构建／类型／引用／双语和目标 lint 通过。Edge 1440 中文、390 中文、1440 英文减少动态模式全通过：蓝色实心光晕、橙色透明空心虚线、激活圈收拢与旧点退场、静态减动、区域镜头／标点点击／双向对照均正常，无页面异常。报告 output/japan-kengaku/region-check.json，截图 marker-visited-* / marker-wishlist-*。本轮未提交或发布。

合并验收（2026-12-05）：83 页静态构建、TypeScript、275 处资源引用、双语结构及目标 lint 通过；TravelMap 两条 hook warning 为既有。Edge 六篇滚轮回归、见学 1440 中文／390 中文／1440 英文减少动态三组全部通过，无页面异常；五种字体覆盖 1,091 个实际中日文字符（含 61 个假名）。本批 Playground 组件／样式与已在线 9a650df 零差异，独立开屏实验 16 个文件的 SHA-256 均未改变。验证日志位于本机忽略的 output/release-2026-12-05/。
