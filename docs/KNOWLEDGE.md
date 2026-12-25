# fill-light 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `fill-light` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無；R053、R034、R037、R042 與 R2 穩健性／UI 打磨／CI 均已於 v018 落實，歷史文件沿用當時名稱追溯）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 把手邊的手機、平板或電腦螢幕化作無印極簡風格的柔和補光燈，免裝 App、零上傳、離線可用，讓視訊通話、自拍與小物拍攝隨時有一盞穩定好調的光。

### 🏛️ 不可動憲法原則
- 維持整面螢幕作為均勻光源與極簡操作；色盤只換目前色區，場景與收藏套用整套配置。
- 自拍鏡需使用者主動點選才請求影像；只開視訊不開麥克風、不錄影、不自行上傳。
- 僅按下快門才拍照或倒數；保留 JPEG 下載，系統分享取消時不下載、不關閉預覽。
- 常亮（Wake Lock）只在頁面前景且控制項隱藏時請求；說明色溫為近似值、硬體亮度由裝置控制。
- 更名保留既有偏好儲存鍵（`webFillLight.language`、`webFillLight.light`、`webFillLight.favorites`）與歷史封存隔離前綴（`archive:webFillLight:`），避免既有資料遺失或封存衝突。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-18`（摘自既有交接與專案規則）：希望保持「無印極簡風」，加入常用色盤、場景、微調、雙色分屏、收藏與自拍鏡；「照片儲存與分享」取消分享時不可自動下載或關閉預覽。
- `2026-12-25`（R2 授權）：全面升級最新 `webapp-kit` 規範（`d6540e5`）、打磨 UI/互動、自動封存舊版並補齊 CI，同時守住極簡與 R053「純個人即時工具」歸類。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-18`｜軟體調光 vs 硬體亮度｜網頁無法直接控制手機／電腦背光，滑桿只能改變像素亮度與色彩；實際想更亮仍須手動調高螢幕亮度，色溫（2500–7500 K）也是近似值而非儀器校正。
- `2026-12-18`｜iOS/iPadOS 相簿限制｜網頁不能直接寫入系統相簿也無法驗證是否存成；iPhone/iPad（含桌面模式 `MacIntel + maxTouchPoints > 1`）支援檔案分享時優先開原生分享選單（引導選「儲存影像」），並保留直接下載 JPEG 備援。
- `2026-12-20`｜雙快取隔離的代價｜一般分頁自動查版（`browser` cache）、主畫面獨立視窗維持手動更新（`manual` cache），好處是安裝版不會被意外改版；代價是舊 SW 遷移時可能多開一次頁面，且須額外維護 `from=webApps` 清單入口判斷（R037）。
- `2026-12-25`｜`schemaVersion` 採獨立鍵而非改包 JSON｜既有 `webFillLight.light`／`favorites` 維持扁平 JSON 格式，改以獨立鍵 `webFillLight.schemaVersion`（目前為 `2`）標記版本並支援讀取 `{ schemaVersion, data }` 包裹物件；優點是 100% 相容舊版與單元測試，代價是多一個輕量鍵（重設設定會一併清除）。
- `2026-12-25`｜全域錯誤逃生出口不能用 `localStorage.clear()`｜`tools/history.mjs` 會依固定 regex 把 `localStorage.(getItem|setItem|removeItem)(` 改寫成歷史版本隔離鍵，因此逃生出口「重設設定」採逐鍵 `removeItem`，避免封存檢查失敗或誤刪同網域其他歷史版本資料。
- `2026-12-25`｜`<dialog>` top layer 會遮住頁面 Toast｜原生 `dialog.showModal()` 位於 top layer，固定定位 `#notice` 無法蓋在其上；故說明視窗內的 `#shareApp` 複製成功回饋改在按鈕原地切換 `✓` 樣式（1.8 秒還原、不擠動版面），失敗退回顯示可選取網址卡片。
- `2026-12-25`｜CI 煙霧測試與本機工具｜`.github/workflows/verify.yml` 依賴 `tools/smoke.mjs`（Playwright）；本機無安裝 Playwright 時可用系統 Edge CDP 煙霧測試驗證，正式 CI 在 Ubuntu Runner 執行完整 Playwright 與部署後線上檢查。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜核心架構｜`light.js`（八色與八場景、2500–7500 K 估算）＋`mirror.js`（前鏡頭鏡像裁切與 JPEG）＋`app.js`（雙色分屏、手勢、收藏）｜維持零外部依賴、純靜態離線可用。
- `2026-12-20`｜雙快取隔離更新（v008）｜一般分頁自動查版，主畫面獨立視窗手動更新；啟用時只補回缺少的 `versions.js`（v011）。
- `2026-12-20`｜正式站統計（v009）｜僅在 `https://peterkuo.github.io/fill-light/` 連線可見時以 GoatCounter 計數端點傳固定路徑與隨機防快取值，排除參數、預覽與離線版。
- `2026-12-21`｜直接更名（v014–v015）｜由 `webFillLight` 移至 `/fill-light/`，保留 Git 歷史與舊儲存鍵，README 補上 `/webApps/` 回程連結。
- `2026-12-25`｜R042 署名與封存白名單（v016）｜頂部採 `v016 by TaiOne` 純文字可選取署名；「？」底部放 `id="moreApps"` 原生連結；`tools/history.mjs` 與 `tools/verify.mjs` 僅白名單放行該單一外部連結。
- `2026-12-25`｜R053 / R034 / R037 與檔名統一（v017）｜歸類純個人即時工具，`#shareApp` 置於「？」頂端；5 段使用說明改以安全 `renderRich()` 解析 `**重點**` 為 `<strong>`；`sw.js`／`site.js` 接入 R037 `from=webApps`；自拍下載檔名統一為 `fill-light-<ts>.jpg`。
- `2026-12-25`｜R2 規範升級、UI 打磨與 CI（v018）｜補齊四層知識庫、獨立 `try/catch`＋`schemaVersion`、全域錯誤逃生出口 `#crashBar`、CSS Design Tokens＋`prefers-reduced-motion`、1.8s Toast 平滑淡出、`?` 快捷鍵開說明、Open Graph（置於 `<!-- web:head -->` 不污染離線檔）、`#shareApp` 原地 SVG／綠色回饋、18 語系錯誤提示、`tools/smoke.mjs` 與 `.github/workflows/verify.yml`。

### 踩坑與解法（防重踩）
- `2026-12-18`｜無頭 Edge 冷啟動 `Canvas.toBlob` 偶發逾時（>6s）｜v004 改單次擷取＋1200ms 未完成、回空值或拋錯時改走同步 `toDataURL` 備援；取消或切背景須清除計時器並驗證 ticket。
- `2026-12-20`｜手機螢幕鍵盤遮擋 HEX 輸入欄｜依 `window.visualViewport` 在 `#hex` 聚焦時補足 `paddingBottom` 捲動空間，失焦即清除。
- `2026-12-20`｜舊版 SW 更新頁面卻漏快取 `versions.js`｜v011 在 `activate` 與 `refresh` 補檔，但不順便升級安裝版。
- `2026-12-25`｜頂列 `main` 設 `user-select: none` 且 flex `gap` 會讓複製黏字｜R042 `.release` 須設 `display: inline`、`user-select: text` 與真實空白；`h1 > span` 防窄螢幕藏掉版號署名；363–410px 隱藏 `.mark`。
- `2026-12-25`｜`offline.html` 納入 R042 連結會觸發 `fixedHTML()` 與 `verify.mjs` 外部引用阻擋｜以精準 regex 白名單移除單一 `moreApps` 連結後再掃描。
- `2026-12-25`｜`localStorage` 共用單一 `try/catch` 會連坐掉收藏｜v018 拆為 `safeGet`/`safeSet`/`safeJSON` 各自獨立容錯，`webFillLight.light` 損毀時仍可正常還原 `webFillLight.favorites`。
- `2026-12-25`｜Mock DOM `classList` 僅實作 `toggle()`｜`app.js` 改用 `classList.toggle(cls, force)` 而非 `add()`/`remove()`，同時相容真實瀏覽器與 `tools/verify.mjs`。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
