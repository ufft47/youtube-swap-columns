# YouTube Swap Columns

YouTube 觀看頁的版面外掛（Tampermonkey userscript）：
把 YouTube 觀看頁的推薦影片列表移到左邊、播放器與留言移到右邊，可左右互換。
播放器控制列有開關按鈕，狀態會記住。
支援繁中／简中／日文／英文介面。

---

## 功能說明

- **左右欄對調**：觀看頁原本是「左邊播放器＋留言、右邊推薦列表」，改成左邊推薦列表、右邊播放器與留言。
- **播放器控制列按鈕**：字幕／設定／劇院／全螢幕那一排會多一顆雙向箭頭按鈕，點一下即可開啟或關閉。
- **狀態記憶**：開關狀態存在 Tampermonkey 儲存區，換頁、重新整理後保留。
- **不干擾其他頁面**：只作用在觀看頁的兩欄狀態；首頁、Shorts、搜尋頁不受影響。
- **窄窗自動讓步**：視窗太窄、YouTube 切成單欄時不介入，避免破壞原生版面。
- **多語言介面**：按鈕提示、選單與狀態提示依瀏覽器語言顯示（繁中／简中／日文／英文）。
- **播放速度 0.5x～4x**：播放器控制列有速度按鈕，點擊開啟可拖動的滑桿面板；快捷鍵 `[` `]`（中文全形 `【】` 亦可），速度會記住。面板內另有 `−1m`、`−5s`、`+5s`、`+1m` 跳轉按鈕（往後／往前 1 分鐘與 5 秒，邊界鉗制）。

## 操作說明

### 安裝

1. Chrome / Brave 安裝 [Tampermonkey](https://www.tampermonkey.net/)。
2. Tampermonkey 儀表板 →「已安裝的腳本」→「+」新增腳本。
3. 貼上 `youtube-swap-columns.user.js` 全文，`Ctrl+S` 儲存。
4. 重新整理任一 YouTube 觀看頁。

也可以把 `.user.js` 檔拖進瀏覽器視窗，Tampermonkey 會跳出安裝頁，按「安裝」。

> Chrome 138+ 的 MV3 版本需要開啟「允許使用者指令碼 / Allow User Scripts」
> （`chrome://extensions` → Tampermonkey 詳細資料）。

### 開關

| 方式 | 操作 |
| --- | --- |
| 控制列按鈕 | 滑鼠移到播放器，點控制列上的雙向箭頭 |
| Tampermonkey 選單 | 點擴充圖示 → 選單項會顯示「已開啟／已關閉」 |

### 播放速度

| 方式 | 操作 |
| --- | --- |
| 滑桿面板 | 點控制列上的速度按鈕（例如 `1.5x`）→ 拖動 0.5x～4x 滑桿，或按面板內的 `1x / 1.5x / 2x / 3x / 4x` |
| 跳轉按鈕 | 面板內同一列：`−1m`、`−5s`、`+5s`、`+1m`（往後／往前 1 分鐘或 5 秒，不早於 0、不超過片長） |
| 快捷鍵 | `]` 加速、`[` 減速（中文全形 `】` `【` 也可） |
| 關閉面板 | 點面板外面或按 `Esc` |

速度會記住，換片與重新整理後自動套用。

關閉時會即時移除樣式，版面立刻回到原生，不需要重新整理。

## 已知限制

- **F5 時會閃一下**：YouTube 會在 `#columns` 建立前先把真實播放器渲染在左側，之後才搬進去。
  這是 YouTube 的載入順序，試過三種 CSS/DOM 方案都無法完全消除（詳見 `docs/HISTORY.md`）。
- **不支援行動版**：`m.youtube.com` 版面不同。
- **自訂間距尚未提供 UI**：目前沿用 YouTube 的 16px 留白。

## 未來開發目標

1. 載入期整頁遮罩／淡入（可開關），消除 F5 的左右跳動（候選，見 `docs/TODO.md`）。
2. 側欄寬度與欄間距可調。
3. 設定面板，並提供可選的熱鍵（目前刻意不綁定熱鍵，避免與其他擴充衝突）。
4. 自動更新（已設定 `@updateURL`，發佈到 GitHub 後生效）。
5. Firefox / Safari 驗證。

## 目錄結構

```
YoutubePlug/
├─ youtube-swap-columns.user.js   # userscript 本體（唯一執行檔）
├─ README.md                      # 本文件
├─ docs/
│  ├─ TODO.md                     # 進行中／已排程／候選任務（業主監控）
│  ├─ HISTORY.md                  # 已完成與被放棄任務（估時／實際／倍率／證據）
│  ├─ BACKLOG.md                  # 尚未排程的構想
│  ├─ development.md              # 架構、診斷方法、踩坑、驗證流程
│  └─ PUBLISH.md                  # 發佈名稱、簡介、步驟與注意事項
└─ .git/
```

## 文件地圖

| 想知道 | 看哪裡 |
| --- | --- |
| 現在在做什麼、接下來做什麼 | `docs/TODO.md` |
| 過去做了什麼、花多久、為什麼放棄 | `docs/HISTORY.md` |
| 有哪些還沒排程的想法 | `docs/BACKLOG.md` |
| 程式怎麼運作、怎麼除錯 | `docs/development.md` |
| 發佈用的名稱、簡介、步驟 | `docs/PUBLISH.md` |

## 使用的技術

- **Tampermonkey userscript**（MV3 相容），`@run-at document-start`
- **CSS Flexbox**：`#columns { flex-direction: row-reverse }` 交換兩欄
- **GM API**：`GM_getValue` / `GM_setValue`（狀態持久化）、`GM_registerMenuCommand` / `GM_unregisterMenuCommand`（選單）
- **Trusted Types 相容的 DOM API**：用 `createElementNS` 建 SVG，避開 `innerHTML` 限制
- **MutationObserver**：處理 YouTube SPA 換頁與播放器控制列重建
- **YouTube SPA 事件**：`yt-navigate-finish`、`yt-page-data-updated`
- **多語言**：`@name:xx` / `@description:xx` metadata 與依 `navigator.language` 切換的 UI 字串

## 實測環境

| 項目 | 版本 |
| --- | --- |
| Chrome | 158 |
| Brave | 1.4.5、Tampermonkey 5.5.1 |
| Tampermonkey | 5.5.1（MV3） |

實測數據與驗收證據見 `docs/HISTORY.md`。

## 發布

| 平台 | 位置 |
| --- | --- |
| GitHub | https://github.com/ufft47/youtube-swap-columns |
| Greasy Fork | https://greasyfork.org/zh-TW/scripts/610182-youtube-swap-columns |
| 直接安裝 | https://raw.githubusercontent.com/ufft47/youtube-swap-columns/main/youtube-swap-columns.user.js |
