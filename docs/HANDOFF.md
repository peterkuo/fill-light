# webFillLight 交接紀錄

## v013 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v012 螢幕鍵盤修正

- 模擬 390 × 844、可視高度 476px，原本 HEX 欄下緣超出 168px，頁面無剩餘捲動距離。色碼欄編輯期間依可見高度補足頁面捲動空間，僅在需要時移動頁面，收起後清除留白。
- webapp-kit 已新增螢幕鍵盤遮擋與捲動驗收。以 origin/main 的下一版預覽，重建 offline.html，`node --test tools/verify.mjs` 通過 32 項。本機及正式版共用 v012。
- Windows Edge 模擬鍵盤可見範圍、直橫向、部分安全區及頂端位移，手機直橫向比對 18 語系，另測平板尺寸。區網及離線單檔已檢查調整分頁的 HEX 欄、輸入六位色碼、確認套用與收起復原。
- 待實機確認 iPhone Safari 和主畫面開啟時的鍵盤動畫、欄位切換、旋轉、捲動與收起復原，再依序測 iPad、Android 手機和平板。

## v009 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webFillLight/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v008 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 27 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v007，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「補光燈」。Node 測試 26 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v007，沿用 https://peterkuo.github.io/webFillLight/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。新版下次啟動生效。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-18。使用者已要求加入照片儲存與分享並發布。v005 接續 v004（0032f77），由公開儲存庫 [peterkuo/webFillLight](https://github.com/peterkuo/webFillLight) 的 `main` 根目錄部署到[正式網址](https://peterkuo.github.io/webFillLight/)。以 Git 的 `release: v005` 提交、Pages 部署和網站顯示確認更新。

## 操作與架構

- 使用者希望保持無印極簡風，加入常用色盤、場景、微調、雙色分屏、收藏與自拍鏡。沿用 webapp-kit 的 18 語系、主畫面、離線、下載及版本流程。這次是產品需求，無新增共用偏好，不改其他 App。
- `light.js` 定義八色與八種場景，首次使用是 5000 K、100%。色盤只改選中的 A 或 B。場景會套用整套色彩、亮度、方向與比例。微調用原生色盤、六位 HEX 或 2500 至 7500 K。色溫為估算，實際亮度還要調整裝置背光。
- `index.html`、`style.css` 負責版面。手機橫向面板靠側邊。點空白處收合面板，上下調亮度、左右切換項目。分屏預設左右排列，A 在左或上。可拖曳分界、用比例滑桿調整 10% 至 90%、交換或旋轉。收合面板後分界控制會隱藏，保持純光。常亮只在隱藏控制項且頁面可見時請求。
- `app.js` 保存 `webFillLight.language`、`webFillLight.light` 和 `webFillLight.favorites`，相容 v001 的 level、k。愛心收藏或移除目前配光，若儲存受限則僅在頁面開啟期間有效。手選語言由 `locales.js` 配合網址及瀏覽器首選處理。網址優先，不支援的瀏覽器首選回退英文。
- `mirror.js` 在點選相機時才請求影像，優先前鏡頭，無音訊、錄影或上傳。預覽可拖曳、按箭頭循環縮放，隱藏控制項後仍可關閉。關燈、離開或背景化時停止串流，也丟棄取消後才獲准的串流。相機權限或環境受限時保留補光功能。
- 自拍鏡內的白色快門預設立即拍照。計時器循環 3 秒、10 秒、關閉，選擇只在這次開啟網頁期間保留。倒數時再按快門、按 Escape、開說明或停止相機皆可取消。以單調時鐘計算剩餘時間，取消後丟棄延遲回傳的影像。
- 以原始串流像素依鏡中範圍置中裁切、水平翻轉，輸出 JPEG。拍完立即停止相機。預覽可重拍、儲存、分享或關閉，重拍及關閉時釋放物件網址和檔案參照。
- `mirror.js` 的 `createPhotoActions` 先確認瀏覽器可分享 JPEG 檔案。iPhone 和 iPad（含桌面模式識別）優先開系統分享選單，提示選「儲存影像」。另保留下箭頭下載。Android、桌面和不支援檔案分享的裝置直接下載 JPEG。作業系統決定實際存放處，網站無法確認是否已存入相簿。
- 點選時僅交出照片檔，不附網址或文字。取消不會自動下載。分享失敗保留預覽及下載選項，舊分享結果不影響重拍。主補光畫面未加控制項。本次為產品功能，無新增共用偏好。

## 維護與發布

- 根目錄執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/preview.mjs 4185`，開啟[本機預覽](http://127.0.0.1:4185/)。開發時建議換連接埠隔離同版號快取。新增腳本須同步 HTML、預覽、快取與測試。離線版由原始 HTML 打包，提交 `offline.html`，下載名稱為 webFillLight.html，不含個人設定或相機影像。圖示與授權見 [RIGHTS](RIGHTS.md)。
- 收到發布指示後，在乾淨 main 使用 `node tools/publish.mjs`。以 `git log origin/main..HEAD --oneline` 檢視待發布項目。核對遠端雜湊、Pages 部署、線上 version.js、畫面與離線檔。更新快取不會強制重載使用中的頁面，手動安裝後下次開啟生效。
- 英文 About、Website 和 README 要分開核對。`site.js` 設定 canonical，`index.html` 與 `sitemap.xml` 包含自動入口及 18 種語言。未提供本專案的 GoatCounter 或 Google Search Console 設定，未啟用統計、驗證或提交網站地圖。

## 驗證與下一步

- v003 以無頭 Edge 虛擬鏡頭從冷啟動重現預覽逾時。「立即拍照、下載、重拍、倒數、取消、再倒數」中有兩次倒數準時完成，Canvas.toBlob 約 6.7 秒後才回傳，超過取像後 6 秒的測試等待時間。立即拍照也曾重現。原始兩次無編碼時間紀錄，無法追溯個別成因。
- v004 只擷取一次。非同步編碼等候 1200 ms、回傳空值或拋錯時，改以同一畫布同步編碼 JPEG。取消或切背景會清除備援計時器，過期的結果不開啟預覽。備援會短暫占用主執行緒，1200 ms 是啟動門檻，並非完成保證。兩種編碼都失敗時會解除快門鎖定並顯示原有錯誤訊息。
- 本機修正後，三次獨立啟動各測立即拍照、下載、重拍、取消與重新倒數，六張均能預覽及下載。另刻意攔住回傳，約 1.2 秒後成功預覽及驗證 JPEG，重拍後再放行舊回傳，未干擾新拍攝。共用發布規範新增回報 QR Code，僅用於交付，未改 App 介面。
- v005 在無頭 Edge 用虛擬鏡頭和模擬分享 API 驗證 iPhone、桌面模式 iPad、Android 與不支援分享的瀏覽器。比對分享和下載的 JPEG 內容，測試取消、拒絕、重複點擊及 18 語系的 9 種視窗。未傳送照片到外部 App。
- Node.js 24 的 23 項測試通過，含照片分享及下載備援、備援編碼、遲到回傳、鏡像裁切、倒數與取消、JPEG 釋放、舊設定轉換、分屏、收藏、手勢、無儲存、權限拒絕、延遲授權、常亮、下載、授權、19 個入口與語言完整性。
- 本機拍照版以 Edge 虛擬攝影機測試立即拍照、3 秒和 10 秒倒數、重拍、關燈及背景取消，確認下載 JPEG 與拍後停止影像。分屏下測 31 種視窗與 3 種自拍鏡尺寸，另以 4 種視窗檢查 18 語系照片預覽。8 種觸控視窗、語系入口、快取離線重載、三種單檔下載及斷網 file:// 拍照下載通過。
- v002 以 Windows 無頭 Edge 159 搭配 Playwright 模擬手機、平板直橫向及部分安全區，檢查 18 種語言的四個面板、說明及版面。實際模擬操作包含換色、調光、分界拖曳、指定 B 區 HEX、旋轉互換、收藏重載及移除。模擬攝影機驗證無音軌、拖曳、縮放、旋轉後位置、關閉、關燈與模擬背景化停止影像。未使用實體鏡頭。
- 以 d0bf9b0 及 v002 在臨時子路徑測試快取升級。其他專案快取保留，離線重載保有舊版色溫，新分屏與收藏可用。Ctrl+S、Meta+S 與點下載檔案一致，移到空資料夾後在全新斷網環境以 file:// 開啟，確認換色、切語言、重載、收藏分屏及 MIT。
- 待實機確認 iPhone、iPad Safari 與 Android 手機、平板 Chrome 的相機權限、旋轉、前鏡頭裁切、自拍解析度、原生分享選單、儲存影像、長按及 JPEG 下載位置、鍵盤、色偏、手勢、常亮、主畫面安裝及離線冷啟動。另待 macOS 實體 ⌘S 和母語校對。行動裝置檔案檢視器不一定允許相機或 JavaScript。

## v014 · 直接更名

- webFillLight 移至 [fill-light](https://peterkuo.github.io/fill-light/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。

## v015 · 公開目錄連結

- 補上 `/webApps/` 公開目錄連結（提交 `a18faf9`，目前 `origin/main` 基準）。

## v016 · R042 署名與公開清單連結、知識庫建置與收尾發布

- **查核範圍**：2026-12-25 規範檢查與發行前自動化驗證（比對 `webapp-kit` `design.md`、`legal.md`、`publishing.md` 及 `docs/KNOWLEDGE.md`）。
- **已修補項目（`v015` → `v016`）**：
  - 補齊 R042：頂列顯示純文字可選取複製之 `v016 by TaiOne`（`#version` 獨立保留 `v016`，`main` 維持 `user-select: none` 而 `.release` 覆寫為 `user-select: text`、`display: inline` 與真實空白字元，修正 `h1 > span` 以免窄螢幕隱藏版號署名，363–410px 隱藏 `.mark` 以避免 390px 英文版擠壓）。
  - 問號說明 `<footer>` 底部新增原生連結 `id="moreApps"` 指向 `https://peterkuo.github.io/webApps/`（`target="_blank" rel="noopener noreferrer"`，含 18 語系 `moreApps` 與 `moreAppsLabel` 無障礙標籤，觸控高 ≥ 44px）。
  - 同步更新 `tools/history.mjs` 與 `tools/verify.mjs` 精準白名單放行單一 R042 `moreApps` 連結（仍阻擋其他外部 `href`/`src`），並於 `tools/history.test.mjs` 增測阻擋其他外部連結；重建 `offline.html`。
  - 依 `webapp-kit/template/docs/KNOWLEDGE.md` 新建 `docs/KNOWLEDGE.md`（42 行，三層結構含憲法／決策／踩坑）。
  - 已向共通規範立案登記提案 **`R056`**（rev 1，回條 `id: 2728`）：建議將 R042 頂列署名的真實空白複製、獨立選字與窄螢幕防誤藏納入驗收細則與範本。
- **如何測試與已測結果**：
  - 單元測試：`node tools/offline.mjs` 後執行 `node --test tools/verify.mjs`（32/32 PASS，含 18 語系、history 隔離、R042、GoatCounter、雙快取）。
  - 本機預覽：`node tools/preview.mjs 4185` 開啟 `http://127.0.0.1:4185/`。
  - 靜態掃描＋Windows 無頭 Edge（CDP）：10 支 JS 語法 OK、64 個 ID 無重複、14 個相對引用存在、`preview.mjs` 放行完整、0 `console.error` / `pageerror` / 失敗請求；`1280×800`（en）、`390×844`（zh-TW 分屏、en 單色、ar RTL）、`360×640`（zh-TW 分屏）無水平溢位、標頭無重疊且主按鍵 ≥ 44px；問號對話框與 `offline.html`（`file://`）正常；neon 分屏、HEX `FFCC88`、收藏、切語系、隱藏／關燈恢復與 `localStorage` 重整還原通過。
- **已知限制與待討論（下一步）**：
  - **實機待測**：iPhone/iPad Safari 與 Android 手機/平板 Chrome 的相機權限與裁切、原生分享選單、鍵盤動畫、Wake Lock、主畫面安裝與雙快取離線冷啟動、實體 `⌘S` 及 18 語系母語校對。

## v017 · 補齊 R053 分享鍵、R034 說明粗體、R037 清單入口更新與照片檔名統一

- **已修補項目（`v016` → `v017`）**：
  - **R053 分享此工具**：依「純個人即時工具」歸類，將 `#shareApp` 置於「？」說明頁頂端（不增加主頁按鈕，與自拍鏡照片預覽 `sharePhoto` 區隔），分享乾淨正式站網址（帶手選 `?lang=`、不帶本機或私人參數），優先呼叫 `navigator.share`，失敗回退 `navigator.clipboard.writeText` 與可選取純文字網址；補齊 18 語系 `shareApp` / `shareCopied`。
  - **R034 說明分段與重點粗體**：5 段使用說明以 `data-rich`＋純 DOM `renderRich()` 解析 `**重點**` 渲染 `<strong>`（零 `innerHTML`），18 語系均已加粗關鍵動作與重要條件並納入測試。
  - **R037 清單入口優先於顯示模式**：`sw.js` 與 `site.js` 辨識 `from=webApps`，強制走 `browser` 快取、不觸碰 `manual`（installed）快取、載入後移除 `from` 與 `__launch` 內部參數。
  - **照片檔名統一**：`mirror.js` 自拍下載檔名由 `webFillLight-<ts>.jpg` 統一為 `fill-light-<ts>.jpg`（保留原有 `webFillLight.*` 偏好儲存鍵與 `archive:webFillLight:` 歷史封存前綴）。
  - 重建 `offline.html`，`node --test tools/verify.mjs` 32/32 PASS（新增 R053、R034、R037 斷言）。

## v018 · R2 規範升級（`d6540e5`）、UI 打磨、封存 `v017` 與 GitHub Actions CI

- **已升級與打磨項目（`v017` → `v018`）**：
  - **四層 `docs/KNOWLEDGE.md`**：對齊 `webapp-kit/template/docs/KNOWLEDGE.md` 四層結構（願景／憲法／真人原話 → 給人看的技術真相 → 核心決策與踩坑 → 收件區），保留所有既有原則並壓縮精簡 ≤ 150 行。
  - **穩健性底線（防禦性前端）**：
    - `localStorage` 拆為獨立 `safeGet`／`safeSet`／`safeJSON`（各自 `try/catch`），修復舊版共用單一 `try/catch` 時若 `webFillLight.light` JSON 損毀會連帶遺失 `webFillLight.favorites` 的問題；導入獨立鍵 `webFillLight.schemaVersion = 2`（向下相容 v001–v017 扁平格式與 `{ schemaVersion, data }` 包裹物件）。
    - 新增全域 `window.error` / `unhandledrejection` 逃生出口 `#crashBar`（低調提示＋「重設設定」逐鍵 `removeItem` 不呼叫 `localStorage.clear()`＋「重新載入」＋關閉按鈕），補齊 18 語系 `crashMessage`／`resetSettings`／`reloadApp`。
    - 嚴格確認 Zero CDN Drift（`offline.html` 零外部資源，`style.css` 零 `@import`/`url(`）。
  - **系列一致性與 UI 專業打磨**：
    - `style.css` `:root` 補齊並實際引用共用 Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`），補上 `@media (prefers-reduced-motion: reduce)`；極矮橫向（`max-height: 360px`）色溫滑桿提高至 `44px`；強化 `#version`（`.82`）、`.byline`（`.72`）、`.hint`（`.84`）對比度；為按鈕／滑桿／彈窗加入柔和過渡、按壓微回饋與溫潤陰影層次。
    - 統一微互動：`#notice` Toast 改為約 `1.8s` 平滑淡出（不擠動版面）；補上 `?` 快捷鍵開說明（輸入欄內不誤觸）。
    - Open Graph：於 `<!-- web:head -->` 內補齊 `og:type`、`og:title`、`og:description`、`og:url`、`og:image`（`offline.html` 自動移除不污染離線檔）。
    - **R053 分享體驗打磨**：`#shareApp` 維持於「？」說明頂端，新增簡潔分享 SVG 圖示，複製成功時於按鈕原地切換 `#206150` 柔和綠色 `✓` 狀態（1.8s 還原、完全不擠動版面，避免原生 `<dialog>` top layer 遮住頁面 `#notice`），失敗時才展開可選取純文字網址卡片。
  - **封存舊版與 CI**：使用 `tools/history.mjs` 封存 `v017`（`ff5bb65`）至 `history/v017.html` 與 `history/index.json`；新增 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`（跑 `node --test tools/verify.mjs`、Playwright 桌面＋手機煙霧測試與部署後 Pages 檢查）。
  - **未變更項目**：保留既有 `webApps` 公開清單交由協調者批次同步；本專案為正式版（非 Beta）。
- **如何測試與已測結果**：
  - 語法掃描：19 支 JS/MJS 檔案 `node --check` 通過；靜態掃描 72 個唯一 ID、Open Graph 齊全、無未預期外部資源。
  - 單元測試：`node tools/offline.mjs` 重建離線檔後執行 `node --test tools/verify.mjs` → **33/33 PASS**（新增損毀 JSON 降級、`?` 快捷鍵、OG tags、Design Tokens、`prefers-reduced-motion`、`#crashBar` 驗證）。
  - 無頭瀏覽器煙霧測試（Windows Edge CDP，暫存腳本已刪除）：0 `console.error` / `pageerror` / 失敗請求；桌面 `1280×800`（en）、手機 `390×844`（zh-TW 含損毀 JSON 降級、ar RTL）、極矮橫向 `667×350`（`#temperature` 高 44px）皆 0 水平溢位、0 標頭重疊、主按鍵與 `#shareApp` ≥ 44px；neon 分屏＋收藏＋`1.8s` Toast 淡出＋`?` 快捷鍵＋R053 分享不擠動回饋與網址回退＋`localStorage` 重整還原（`schemaVersion=2`）＋`#crashBar` 逃生出口＋`offline.html`（`file://`）全部 PASS。
- **已知限制與下一步（實機待測）**：
  - iPhone/iPad Safari 與 Android 手機/平板 Chrome 的相機權限與裁切、原生分享選單、鍵盤動畫、Wake Lock、主畫面安裝與雙快取離線冷啟動、實體 `⌘S` 及 18 語系母語校對；推送後待 GitHub Actions `verify.yml` 與 Pages 部署完成確認。

## v019 · Wave3-Flagship90 精品化打磨（依 `docs/REVIEW.md` Top 3）

- **已修補與升級項目（`v018` → `v019`）**：
  - **保住窄螢幕標題與精簡頂列**：`@media (max-width: 540px)` 隱藏與純光模式重疊的 `#full` 瀏覽器全螢幕鍵，並移除 `max-width: 362px` 與極矮橫向隱藏 `h1 > span` 的妥協規則，確保 360px 窄螢幕完整顯示 `Fill light` 與 `v019 by TaiOne`。
  - **即時 HEX 調色與友善色溫顯示**：`#hex` 新增 `oninput` 即時預覽合法六位色碼（保留 `onblur` 錯誤提示與復原）；自訂色時 `#kelvin` 由孤立破折號 `—` 改顯示各語系 `t.custom`（淡化樣式）。
  - **雙色分屏「柔邊漸層」切換**：`light.js` 新增可選 `soft` 屬性（預設硬邊不輸出 `soft` 鍵，100% 向下相容舊儲存與測試）與 `±18%` 柔邊漸層渲染，`#mix` 新增 `#feather` 切換鈕並同步支援 18 語系與收藏保存。
  - **桌機快捷鍵矩陣**：非輸入欄與無彈窗開啟時，支援 `↑/↓` 調亮度 ±5%、`←/→` 切同分頁色票（支援 RTL）、`Space` 隱藏／恢復面板（開自拍鏡時觸發拍照）、`0` 熄燈／恢復。
  - **自拍鏡無縫重拍 `#retake`**：`mirror.js` 於拍照進入 `#review` 時改先暫停預覽並設 15 秒待機逾時，點 `#retake` 直接恢復既有 live 串流免重開 `getUserMedia`；關閉預覽、逾時、關燈或切背景仍立即釋放串流，守住隱私憲法。
  - **光影配方 URL 還原與分享**：`Light.fromParams` / `Light.toParams` 支援 `?a=...&b=...&split=...&ratio=...&soft=1&level=...` 載入配光；「？」內 `#shareApp` 旁新增 `#shareLight`（18 語系），與 R053 共用分享／複製原地綠色 `✓` 回饋與網址回退。
  - 重建單檔離線版 `offline.html`。
- **自動化驗收結果**：
  - `node --test tools/verify.mjs`：**34/34 PASS**（新增 v019 整合測試涵蓋即時 HEX、柔邊漸層、桌機快捷鍵、URL 配光與窄螢幕標題規則）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs fill-light`：**PASS（0 error, 0 warn）**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs fill-light`：**PASS（5/5 gates）**。
