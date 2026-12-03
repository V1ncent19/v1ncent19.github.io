# Taiwan 2026

2026 年 8 月 7–17 日，共 11 天。沿用 journal 類型的逐日正文、時段膠囊與 GPS 地圖，原稿 Day 0–10 的編號保留。中英文介面共用作者的繁體中文正文。

## 編輯入口

| 檔案 | 用途 |
|---|---|
| `card.json` | Travel、Blog 與首頁自動發現的入口卡片；Travel 懸浮封面使用作者提供的金橙屋頂／藍瓦亭照片 |
| `story.json` | 逐日標題、35 個顯示時段、42 個 GPS 定位段與正文；transit 通常無正文，嘉義經停合併段為作者指定例外 |
| `map-views.json` | 固定城鎮取景的段落分組；同城跨時段、跨天共用相同範圍，調整分組只需修改 passage ID 歸屬 |
| `gps.json` | 私有年度來源路徑、公開提取範圍、清洗閾值及兩段已確認航線 |
| `EDITORIAL.md` | 字詞修訂與時間定位的依據、限制 |

正文以 `days[].sections[].passages[].body` 為唯一編輯來源；段落用兩個換行分隔。`transit` 通常只保留交通標籤、時間和地圖定位，`body` 為空字串；相關敘述放入同一天相鄰的合適時段。作者另指定嘉義經停為例外：原顯示格 24–26 合成 `day-07-02` 一個 Transit，正文包含故宮南院參觀，之後接高雄 Evening。`timing.start/end` 為帶 `+08:00` 的近似閱讀時間窗，全部顯示 `≈`，不是確切入場／離場時間。相鄰同類時段只顯示一次膠囊與時間行，段落仍各自與地圖對應。短時段通常合併 sections 並保留原 passages；嘉義則依作者要求合成單一定位段，避免途中再收近。沒有添加原稿之外的結語、照片或行程。

本地路由為 `/travel/taiwan-2026/` 和 `/travel/zh/taiwan-2026/`。整理期間沿用 Beta 與 noindex。

## 地圖取景

`map-views.json → regions[].scenes` 按城鎮列出 passage ID；服務端從組內各段的 GPS bounds 合成固定範圍，預設每軸至少 6 km、兩側各留 12% 邊距。各組可覆寫尺度：阿里山改為 2.8 km、8% 邊距，取景約 3.25 km，集中景區；桃園抵達段每軸至少 18 km，避免寬而矮的地圖先放得比臺北市區更近、之後又退鏡。阿里山經嘉義至高雄整段共用交通全景。臺北 Day 0 晚間至 Day 3、高雄 Day 7／8 晚間及 Day 9–10 仍各自共用取景。`openingBounds` 單獨設定臺灣全景，避免封面跟隨第一段或被香港航線拉遠。

新增正文定位段後，必須把非 transit 的 ID 加入合適分組；缺漏、重複或不存在的 ID 會在建置時報錯。交通全景與目的地包含或重疊時，縮放只沿一個方向調整，避免抵達臺北時先拉遠再收近。相互分離的城市才使用共同全景銜接；逆向閱讀沿同一路徑返回。

`holdUntilEndScenes` 只列指定的嘉義合併段、臺南下午段與最後一個高雄下午段，離開它們的轉場完整放在正文邊界之後，不預先覆蓋正在參觀的時間。其他交通仍保留必要的提前量。臺南返回高雄的 18:10–19:00 空檔另有空正文 `day-08-return`；最後返程 Transit 從 15:16:27 抵達機場的第一筆公開錄點起算，前段結束時間一併延後，不聲稱是入航廈或起飛時刻。GPS 錄點完全不改。

封面發布檔為 `public/assets/photos/travel/taiwan-2026/cover.webp`，原照片備份在同主題被忽略的 `original/window-reference.jpg`；WebP 保留原構圖並移除 EXIF。這張照片也作為 Playground 花窗圖樣的構圖參考。屋頂穿插與指定畫風分別保存在 `assets-src/playground/references/taiwan-roof-layout-approved.png`、`taiwan-glass-style-reference.png`；斗拱配色與細節密度另見同目錄的 `taiwan-dougong-detail-reference.png`。作者於 2026-12-02 選定參照 Egypt／PTES 玻璃語言的 B 版（`exec-12fba97d…`），已保存為 `assets-src/playground/taiwan-temple.png` 並重新配準，重建主圖、光學、透光、編號圖與 705 片鄰接資料；此前的三維占位及其他候選均不再使用。

Playground 的臺灣窗位為 `ring-1-04`，在 `content/playground/travelogues.json` 關聯本篇；裝飾格配色在 `tracery-palettes.json → taiwan`，圖集配準在 `window-gallery.mjs → taiwan`。三維窗沿用現有的物理透射、分片明暗、黃銅埋線懸停及同步空氣／地面彩光，點擊近景窗面進入本篇。資料邊界與擴展方法見 `structure_file/AtelierDuVitrail/ASSETS.md`、`EXTENSION.md`。

## GitHub 分支與其他裝置編輯

本篇儲存在 `taiwan` 分支，供跨裝置繼續編輯，不合併到 `main`。現有 GitHub Pages 工作流只對 `main` 的 push 自動部署；推送 `taiwan` 不會更新線上網站，也不手動觸發部署工作流。

其他裝置取得 `taiwan` 分支後，執行 `npm ci`、`npm run dev` 即可預覽。日常文字編輯只需修改 `story.json`（卡片資料在 `card.json`）；清洗後的 GPS 與字體子集已隨分支保存，無須原始年度 CSV。只有重新提取 GPS 才需要另外取得本地私有來源，年度檔與原稿備份不推送 GitHub。

## GPS 管線

原稿備份位於被忽略的 `assets-src/travel-data/taiwan-2026/manuscript-original.txt`；年度 CSV 位於被忽略的 `assets-src/travel-data/2026.01.01-2026.12.31.csv`。兩者均不複製到 public，也不由 CI 讀取。

顯式執行 `npm run taiwan:build`，由 `scripts/build-journal-gps.mjs taiwan-2026` 生成：

- `generated/travel/taiwan-2026/track.json`：公開座標、時間與地面／空中／缺口分類。
- `generated/travel/taiwan-2026/trip.json`：每日索引、範圍與統計。
- `generated/travel/taiwan-2026/diagnostics.json`：覆蓋、排除數量、缺口與航線重建依據。

只提取旅行日期內的臺灣範圍及香港機場矩形；香港其他地點與年度其他行程均排除。精度大於 150 m 的錄點排除；同時間戳保留較準確的點，孤立不合理跳點移除，再依時間與距離降採樣。`lib/travel/recording-gap.mjs` 同時供清洗與地圖使用：相鄰錄點相隔超過 120 秒且距離超過 300 m 才標為 gap；速度快本身不表示缺測，連續高鐵錄點畫實線。航線分類優先保留為 air，不按地面缺口規則改寫，也不臆造道路、捷運或景點間路徑。統計里程不包含 gap，屬採樣估算而非精確交通里程。

2026-12-01 修正先前以 216 km/h 速度閾值誤判的高鐵：178 段恢復為實線；原本僅由瀏覽器標成虛線的 66 段錄點缺口納入公開快照與里程計算。統一後為 70 段缺口、估算 2,253.9 km。全部 7,485 個錄點的座標與時間不變，兩段航線也不變。

航線取自先前使用者確認實際乘坐的紀錄：8 月 7 日 CI910 HKG → TPE、8 月 17 日 CI935 KHH → HKG（`content/travel/flights/document-itineraries-2025-2026.json`）。機場座標與來源寫在 `gps.json`。用離港機場最後一筆附近錄點至抵港機場第一筆附近錄點界定空中區間，以大圓示意替換；不聲稱這些是實際起降時刻或實際航跡。

`scripts/sync-trip-data.mjs` 明確鏡像 track 到被忽略的 `public/data/travel/taiwan-2026/`。CI 只使用已清洗的 generated 快照；改文字無須私有年度檔。重新生成後應核對並更新卡片的里程與點數。

## 驗證

`npm run check:taiwan` 在沒有私有來源的情況下核對 11 天、Day 0 編號、時間順序、分組、混排空格、機場端點、航線類型、區域邊界及索引統計。`node scripts/check-journal-camera.mjs` 驗證同城取景完全一致、入城與離城縮放不反轉、跨城過渡及反向閱讀。再執行 TypeScript、改動檔案 lint、靜態建置，並檢查 EN／ZH 的桌面與手機頁面、地圖可見性、章節跳轉與手動探索恢復。

本輪上述檢查已通過；`scripts/check-taiwan-browser.mjs` 檢查 EN／ZH 的 1440、390 px，以及 ZH 的 1023／1024 px，使用 `PLAYWRIGHT_MODULE`（file URL）和 `CHROME_PATH` 指定既有瀏覽器。腳本自建 loopback 靜態伺服器，讀取 `out/`，截圖留在被忽略的 `output/taiwan-2026/`。兩套繁體字體已更新子集，舊字形不減、正文漢字全覆蓋。
