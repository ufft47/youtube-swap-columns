# YoutubePlug

YouTube 觀看頁的版面外掛（Tampermonkey userscript）。

## 目前功能

**左右欄對調**：觀看頁原本是「左邊播放器＋留言、右邊推薦影片列表」，改成

- 左：推薦影片列表
- 右：播放器與其下方的留言

只作用在 YouTube 自己的「兩欄」狀態（`ytd-watch-flexy[is-two-columns_]`）。
視窗太窄、YouTube 自動切成單欄時不介入；首頁、Shorts、搜尋等頁面完全不受影響。

## 安裝（Tampermonkey）

1. 在 Chrome 安裝 Tampermonkey 擴充套件（若尚未安裝）。
2. 點工具列的 Tampermonkey 圖示 →「新增腳本」。
3. 刪掉編輯器裡預設內容，貼上 `youtube-swap-columns.user.js` 全文。
4. `Ctrl+S` 儲存，重新整理 YouTube 觀看頁。

或用另一種方式：把 `youtube-swap-columns.user.js` 拖進 Chrome 視窗，
Tampermonkey 會顯示安裝頁，按「安裝」。

## 驗證結果

### Tampermonkey 實機（2026-12-10，Chrome 158 / Tampermonkey 5.5.1 MV3）

實際透過 Tampermonkey 安裝後開啟觀看頁，確認樣式是**由腳本注入**（`document.getElementById('yt-swap-columns-style')` 存在），
不是手動注入：

- `#columns` computed `flex-direction: row-reverse`
- `#primary` x=385（右）、`#secondary` x=16（左）
- 點左側推薦影片做 SPA 換片後，樣式節點仍在、`row-reverse` 仍生效
- 視窗縮到 900px：YouTube 移除 `is-two-columns_`，`flex-direction` 回到 `row`，腳本不介入

### 版面座標（視窗 1298px 寬）

| 元素 | 對調前 | 對調後 |
| --- | --- | --- |
| `#primary`（播放器＋留言） | x=16, w=902 | x=380, w=902 |
| `#secondary`（推薦列表） | x=918, w=364 | x=16, w=364 |
| 頁面左留白 / 兩欄間距 / 右留白 | 16 / 16 / 16 | 16 / 16 / 16 |

推薦縮圖（`yt-lockup-view-model img`）在對調前後同為 218×122、同一來源網址，
版面沒有造成任何額外裁切。

## 檔案

- `youtube-swap-columns.user.js` — userscript 本體
- `README.md` — 本說明
