# webFillLight 交接紀錄

2026-12-18。使用者要求完成新版後存檔並發布。已確認公開儲存庫 [peterkuo/webFillLight](https://github.com/peterkuo/webFillLight)、`main` 根目錄及[正式網址](https://peterkuo.github.io/webFillLight/)。v001 為 d0bf9b0，本次預定版本 v002。以遠端和 Pages 部署結果核對實際版本。

## 操作與架構

- 使用者希望保持無印極簡風，加入常用色盤、場景、微調、雙色分屏、收藏與自拍鏡。沿用 webapp-kit 的 18 語系、主畫面、離線、下載及版本流程。這次是產品需求，無新增共用偏好，不改其他 App。
- `light.js` 定義八色與八種場景，首次使用是 5000 K、100%。色盤只改選中的 A 或 B。場景會套用整套色彩、亮度、方向與比例。微調用原生色盤、六位 HEX 或 2500 至 7500 K。色溫為估算，實際亮度還要調整裝置背光。
- `index.html`、`style.css` 負責版面。手機橫向面板靠側邊。點空白處收合面板，上下調亮度、左右切換項目。分屏預設左右排列，A 在左或上。可拖曳分界、用比例滑桿調整 10% 至 90%、交換或旋轉。收合面板後分界控制會隱藏，保持純光。常亮只在隱藏控制項且頁面可見時請求。
- `app.js` 保存 `webFillLight.language`、`webFillLight.light` 和 `webFillLight.favorites`，相容 v001 的 level、k。愛心收藏或移除目前配光，若儲存受限則僅在頁面開啟期間有效。手選語言由 `locales.js` 配合網址及瀏覽器首選處理。網址優先，不支援的瀏覽器首選回退英文。
- `mirror.js` 在點選相機時才請求影像，優先前鏡頭，無音訊、錄製或上傳。預覽可拖曳、按箭頭循環縮放，隱藏控制項後仍可關閉。關燈、離開或背景化時停止串流，也丟棄取消後才獲准的串流。相機權限或環境受限時保留補光功能。

## 維護與發布

- 根目錄執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/preview.mjs 4182`，開啟[本機預覽](http://127.0.0.1:4182/)。開發時建議換連接埠隔離同版號快取。新增腳本須同步 HTML、預覽、快取與測試。離線版由原始 HTML 打包，提交 `offline.html`，下載名稱為 webFillLight.html，不含個人設定或相機影像。圖示與授權見 [RIGHTS](RIGHTS.md)。
- 收到發布指示後，在乾淨 main 使用 `node tools/publish.mjs`。以 `git log origin/main..HEAD --oneline` 檢視待發布項目。核對遠端雜湊、Pages 部署、線上 version.js、畫面與離線檔。更新快取不會強制重載使用中的頁面，舊頁面需連網重開。
- 英文 About、Website 和 README 要分開核對。`site.js` 設定 canonical，`index.html` 與 `sitemap.xml` 包含自動入口及 18 種語言。未提供本專案的 GoatCounter 或 Google Search Console 設定，未啟用統計、驗證或提交網站地圖。

## 驗證與下一步

- Node.js 24 的 13 項測試通過，含舊設定轉換、分屏、收藏、手勢、無儲存、權限拒絕、延遲授權、常亮、下載、授權、19 個入口與語言完整性。
- Windows 無頭 Edge 159 搭配 Playwright 模擬手機、平板直橫向及部分安全區，檢查 18 種語言的四個面板、說明及版面。實際模擬操作包含換色、調光、分界拖曳、指定 B 區 HEX、旋轉互換、收藏重載及移除。模擬攝影機驗證無音軌、拖曳、縮放、旋轉後位置、關閉、關燈與模擬背景化停止影像。未使用實體鏡頭。
- 以 d0bf9b0 及新版在臨時子路徑測試快取升級。其他專案快取保留，離線重載保有舊版色溫，新分屏與收藏可用。Ctrl+S、Meta+S 與點下載檔案一致，移到空資料夾後在全新斷網環境以 file:// 開啟，確認換色、切語言、重載、收藏分屏及 MIT。
- 待實機確認 iPhone、iPad Safari 與 Android 手機、平板 Chrome 的相機權限、旋轉、前鏡頭裁切、鍵盤、色偏、手勢、常亮、主畫面安裝及離線冷啟動。另待 macOS 實體 ⌘S 和母語校對。行動裝置檔案檢視器不一定允許相機或 JavaScript。
