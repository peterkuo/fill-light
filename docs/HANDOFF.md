# webFillLight 交接紀錄

2026-12-18。首次發布版本 v001。使用者已確認公開儲存庫 [peterkuo/webFillLight](https://github.com/peterkuo/webFillLight)、`main` 根目錄及[正式網址](https://peterkuo.github.io/webFillLight/)。從相鄰 webapp-kit 建立獨立 Git（00a8f63），核心實作為 c0c0272。webTimer 沒有變更。本次沒有新增跨專案偏好，未修改共用庫。規範快照已用 `node ../webapp-kit/tools/check.mjs .` 比對。

## 設計決策

使用者要求沿用 webapp-kit，提供適合手機和平板的極簡補光燈。第一版選擇螢幕發光，無需相機。初始設定、色溫範圍和手勢是本次設計選擇，可依實機體驗調整。

- 打開即顯示 5000 K、100% 的微暖白光。三個預設只改色溫。滑桿範圍為 2500 至 7500 K、1 至 100%。6500 K 配 100% 為純白。RGB 插值為視覺近似，未量測校色。亮度調到上限時提醒調整裝置本身的亮度。
- 輕點空白區可收起或顯示控制項，垂直滑動調亮度。快速滑動後瀏覽器可能略過下一個合成 click，已在單指 touchend 處理點擊並避免重複觸發。關燈顯示黑畫面，輕點恢復。只在前景且控制項隱藏時請求螢幕常亮，失敗會短暫提示。瀏覽器全螢幕按鈕依支援度顯示。
- `index.html`、`style.css` 負責直橫向和安全區，`app.js` 管理光色與互動。語言套用 `locales.js` 的 18 語系，網址優先，接著是手選、瀏覽器首選、英文。只保存 `webFillLight.language` 和 `webFillLight.light`，後者含亮度與色溫。無儲存權限仍可操作。

## 維護及發布

- 在根目錄照 [README](../README.md) 執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/preview.mjs 4178`。開啟 [本機預覽](http://127.0.0.1:4178/)。修改後可換新連接埠，以免同版號沿用舊快取。圖示來源在 `tools/icons.mjs`，授權紀錄見 [RIGHTS](RIGHTS.md)。
- `version.js` 決定頁面與 `sw.js` 的版本。快取依部署範圍隔離。下載使用 `download.js` 與說明內的連結。提交產出的 `offline.html`，下載時命名為 webFillLight.html。單檔不會自動更新。
- 收到發布指示後，在乾淨 main 使用 `node tools/publish.mjs`。以 `git log origin/main..HEAD --oneline` 檢視待發布項目，核對遠端雜湊、部署、線上 version.js、畫面與離線檔。已設定 GitHub 英文 About 和 Website。網站的 `site.js` 依網址產生 canonical。`index.html` 與 `sitemap.xml` 包含自動入口及 18 種語言，僅網站版使用。GoatCounter 及 Google Search Console 尚無本專案的設定，未啟用統計、驗證或提交網站地圖。

## 已驗證

- Node.js 24 的 9 項測試通過，涵蓋 19 個網址、語言、單檔與 MIT、下載快捷鍵、快取資源、色溫、關燈與恢復、無儲存環境、觸控及常亮請求競態。
- Windows 無頭 Edge 159 搭配 Playwright 模擬 23 組視窗，涵蓋 320×568、360×800、390×844、768×1024、800×1280 等直橫向、窄視窗及桌面，部分橫向注入安全區。18 種語言無頁面溢出，對話框可捲動，切換語言面板高度穩定。確認繁中、自動偵測、阿拉伯文 RTL、日文網址優先與重載。滑動調光後連續 8 次快速輕點均能恢復面板。驗證關燈、全螢幕、鍵盤、說明與重載。
- 模擬 Ctrl+S、Meta+S 與點下載的檔案均與離線版逐位元相同。獨立暫存資料夾、全新無網路環境以 file:// 開啟，驗證切光、改語言、隱藏控制、重載與 MIT。瀏覽器快取斷網重開與重新連線通過。臨時本機子路徑模擬 v001→v002，確認啟用完成後只移除本專案舊快取，重載保留光色。未變更專案實際版號。

## 待實測

iPhone、iPad Safari 與 Android 手機、平板 Chrome 的實際亮度、色偏、安全區、旋轉、手勢、常亮、省電模式、主畫面安裝及離線冷啟動。另待 macOS 實體 ⌘S 和各語言母語校對。瀏覽器模擬不代表真機實測。
