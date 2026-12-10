# BACKLOG

> 還沒進 TODO 的構想，備忘用。進 TODO 前先評估「值得注意的地方」。

## 版面相關

- **留言區獨立排版**：目前留言隨 `#primary` 整欄移動。若要做「留言搬到更寬的位置」或「留言與播放器分離」，需拆 DOM 或改 grid，風險中高。
- **側欄（推薦列表）寬度可調**：YouTube 的 `--ytd-watch-flexy-sidebar-width` 是可覆寫變數，可做成 280–420px 的滑桿。
- **欄間距可調**：目前固定 16px，可做成設定。
- **「只對調、不鏡像」的替代做法**：用 CSS grid 指定 `grid-template-areas` 重新排列，比 `flex-direction: row-reverse` 更可控，但要先確認 YouTube 的 `#columns` 是否為 flex（目前是）。
- **支援劇院模式／全螢幕**：目前劇院模式仍會反轉，但全螢幕時 `#columns` 隱藏；可驗證各模式下是否有破版。

## 視覺穩定

- **載入期遮罩／淡入**（已列 TODO 候選）：頁面就緒前整頁藏起來，代價是空白約 1 秒。
- **骨架屏反轉**：理論上可反轉 `#watch-page-skeleton` 的佈局，但骨架結構常改，維護成本高。
- **維持「先左後右」但加上過場**：例如短暫 fade，讓跳動不那麼突兀。

## 功能

- **可選的熱鍵**：目前刻意不綁定（依需求移除），未來可做成設定項讓使用者自行啟用。
- **每頻道／每影片例外清單**：某些頻道想維持原生版面。
- **統計與除錯面板**：記錄切換次數、目前狀態、YouTube 版面屬性，方便回報問題。
- **一鍵重設**：恢復預設（開啟、原間距）。

## 跨環境

- **Firefox / Safari 驗證**：目前只在 Chrome 158 與 Brave 測過。
- **行動版 YouTube（m.youtube.com）**：版面完全不同，需另寫規則。
- **YouTube Music**：不適用（不同頁面結構）。

## 工程

- **自動更新**：`@updateURL` / `@downloadURL` 指向 GitHub Gist 或 Releases，省去每次手動貼上。
- **設定持久化改用 GM.* 新 API**：目前用 `GM_getValue` 舊式，相容性最好但較舊。
- **單元測試**：目前靠瀏覽器實測，可抽出「座標計算」與「開關狀態」的純函式測試。
- **版本檢查**：在頁面發現 YouTube 結構改變時，於 console 提示，方便及早修正。

## 值得注意的地方

- YouTube 的播放器控制列已拆成 `ytp-right-controls-left` / `ytp-right-controls-right`，插入按鈕要挑對群組，否則會被重繪清掉。
- YouTube 啟用 **Trusted Types**，任何 `innerHTML` 賦值都會拋 `TypeError`；建 SVG 必須用 `createElementNS`。
- YouTube 是 SPA：換頁不會重載文件，樣式節點通常會保留，但播放器與控制列會重建，需要 `yt-navigate-finish` / `yt-page-data-updated` 與 MutationObserver 補回。
- 背景分頁的 `requestAnimationFrame` 會被 Chrome 節流，用 rAF 取樣會失真；診斷載入時序要改用 `PerformanceObserver` 的 `layout-shift`（支援 buffered）。
- `chrome://media-internals` 這類 `chrome://` 頁面無法用 browse 開啟或操作，瀏覽器層的媒體狀態只能請使用者確認。
