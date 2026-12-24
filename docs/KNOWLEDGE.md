# fill-light 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔只記錄 `fill-light` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無；R053、R034、R037 與照片下載檔名均已於 v017 定案並落實，歷史文件沿用當時名稱追溯）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 維持整面螢幕作為均勻光源與極簡操作；色盤只換目前色區，場景與收藏套用整套配置。
- 自拍鏡需使用者主動點選才請求影像；只開視訊不開麥克風、不錄影、不自行上傳。
- 僅按下快門才拍照或倒數；保留 JPEG 下載，系統分享取消時不下載、不關閉預覽。
- 常亮（Wake Lock）只在頁面前景且控制項隱藏時請求；說明色溫為近似值、硬體亮度由裝置控制。
- 更名保留既有偏好儲存鍵（`webFillLight.language`、`webFillLight.light`、`webFillLight.favorites`）與歷史封存隔離前綴（`archive:webFillLight:`），避免既有資料遺失或封存衝突。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜核心架構｜`light.js`（八色與八場景、2500–7500 K 估算）＋`mirror.js`（前鏡頭鏡像裁切與 JPEG）＋`app.js`（雙色分屏、手勢、收藏）｜維持零外部依賴、純靜態離線可用。
- `2026-12-18`｜iOS/iPadOS 照片儲存｜偵測 iPhone/iPad（含桌面模式 `MacIntel + maxTouchPoints > 1`）且支援檔案分享時優先開原生分享選單，保留直連下載鍵；Android/桌面直接下載。
- `2026-12-20`｜雙快取隔離更新（v008）｜一般分頁自動查版（`browser` cache），主畫面獨立視窗維持手動更新（`manual` cache）；啟用時只補回缺少的 `versions.js`（v011）。
- `2026-12-20`｜正式站統計（v009）｜僅在 `https://peterkuo.github.io/fill-light/` 連線可見時以 GoatCounter 計數端點傳固定路徑與隨機防快取值，排除參數、預覽與離線版。
- `2026-12-21`｜直接更名（v014–v015）｜由 `webFillLight` 移至 `/fill-light/`，保留 Git 歷史與舊儲存鍵，README 補上 `/webApps/` 回程連結。
- `2026-12-25`｜R042 署名與封存白名單（v016）｜頂部採 `v016 by TaiOne` 純文字可選取署名；「？」底部放 `id="moreApps"` 原生連結；`tools/history.mjs` 與 `tools/verify.mjs` 僅白名單放行該單一外部連結。
- `2026-12-25`｜R053 / R034 / R037 與檔名統一（v017）｜歸類純個人即時工具，將「分享此工具」`#shareApp` 置於「？」頂端（不增主頁按鈕，分享乾淨正式站網址，回退剪貼簿與可選取純文字）；5 段使用說明改以安全 `renderRich()` 解析 `**重點**` 為 `<strong>`（不用 `innerHTML`）；`sw.js`／`site.js` 接入 R037 `from=webApps` 優先走 `browser` 快取並移除內部參數；照片下載檔名統一為 `fill-light-<ts>.jpg`。

### 踩坑與解法（防重踩）
- `2026-12-18`｜無頭 Edge 冷啟動 `Canvas.toBlob` 偶發逾時（>6s）｜v004 改為單次擷取＋1200ms 未完成、回空值或拋錯時改走同步 `toDataURL` 備援；取消或切背景須清除計時器並驗證 ticket。
- `2026-12-20`｜手機螢幕鍵盤遮擋 HEX 輸入欄｜依 `window.visualViewport` 在 `#hex` 聚焦時補足 `paddingBottom` 捲動空間，失焦即清除。
- `2026-12-20`｜舊版 SW 更新頁面卻漏快取 `versions.js`｜v011 在 `activate` 與 `refresh` 補檔，但不順便升級安裝版。
- `2026-12-25`｜頂列 `main` 設了 `user-select: none` 且 flex `gap` 會讓複製黏字｜R042 `.release` 須設 `display: inline` 與 `user-select: text` 並在兩個 `<span>` 間放真實空白字元；`h1 span` 規則須改為 `h1 > span` 以免窄螢幕藏掉版號署名；363–410px 隱藏 `.mark` 確保 390px 英文版不與右側圖示擠壓。
- `2026-12-25`｜`offline.html` 納入 R042 連結會觸發 `fixedHTML()` 與 `verify.mjs` 的 `href=` 阻擋｜比對提案 R045 精神，以精準 regex 白名單移除該單一 `moreApps` 連結後再執行外部引用掃描。

## 📥 第三層：近期討論收件區（待壓縮）

（目前無）
