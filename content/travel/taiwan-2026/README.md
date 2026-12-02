# Taiwan 2026

2026 年 8 月 7–17 日，共 11 天。沿用 journal 類型的逐日正文、時段膠囊與 GPS 地圖，原稿 Day 0–10 的編號保留。中英文介面共用作者的繁體中文正文。

## 編輯入口

| 檔案 | 用途 |
|---|---|
| `card.json` | Travel、Blog 與首頁自動發現的入口卡片；照片未提供，暫不指定封面 |
| `story.json` | 逐日標題、38 個顯示時段、43 個 GPS 定位段與正文 |
| `gps.json` | 私有年度來源路徑、公開提取範圍、清洗閾值及兩段已確認航線 |
| `EDITORIAL.md` | 字詞修訂與時間定位的依據、限制 |

正文以 `days[].sections[].passages[].body` 為唯一編輯來源；段落用兩個換行分隔。`timing.start/end` 為帶 `+08:00` 的近似閱讀時間窗，全部顯示 `≈`，不是確切入場／離場時間。相鄰同類時段只顯示一次膠囊與時間行，段落仍各自與地圖對應。沒有添加原稿之外的結語、照片或行程。

本地路由為 `/travel/taiwan-2026/` 和 `/travel/zh/taiwan-2026/`。整理期間沿用 Beta 與 noindex。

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

`npm run check:taiwan` 在沒有私有來源的情況下核對 11 天、Day 0 編號、時間順序、分組、混排空格、機場端點、航線類型、區域邊界及索引統計。再執行 TypeScript、改動檔案 lint、靜態建置，並檢查 EN／ZH 的桌面與手機頁面、地圖可見性、章節跳轉與手動探索恢復。

本輪上述檢查已通過；`scripts/check-taiwan-browser.mjs` 檢查 EN／ZH 的 1440、390 px，以及 ZH 的 1023／1024 px，使用 `PLAYWRIGHT_MODULE`（file URL）和 `CHROME_PATH` 指定既有瀏覽器。腳本自建 loopback 靜態伺服器，讀取 `out/`，截圖留在被忽略的 `output/taiwan-2026/`。兩套繁體字體已更新子集，舊字形不減、正文漢字全覆蓋。
