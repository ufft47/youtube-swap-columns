# HISTORY

> 已完成與被放棄任務的完整紀錄：估時／實際／倍率／驗收證據。
> 「估時」為本 AI 開發估計；「實際」由 commit 時間戳推算（含來回溝通、重新安裝與驗證等待，非純撰寫時間）。
> 倍率 = 實際 ÷ 估時。小於 1 表示比估計快。

## 版本時間軸

| 時間 | Commit | 版本 | 內容 |
| --- | --- | --- | --- |
| 19:24 | `00ee974` | 1.0.0 | 核心左右對調 |
| 19:33 | `e9bf0a1` | 1.0.0 | 補 Tampermonkey 實機驗證文件 |
| 19:43 | `542fb63` | 1.1.0 | 開關（TM 選單 + Alt+Shift+Y） |
| 19:56 | `61745c0` | 1.2.0 | 開關改成播放器控制列按鈕 |
| 20:03 | `6d5f2c0` | 1.2.1 | 修正 Trusted Types 封鎖 |
| 20:09 | `ee6006b` | 1.2.2 | （已 revert）媒體查詢提前反轉 |
| 20:16 | `5f9f7b2` | 1.2.3 | （已 revert）隱藏 body 直屬暫存播放器 |
| 20:19 | `433c699` | 1.2.4 | （已 revert）隱藏所有未就位 #player |
| 20:27 | `a756f4b` | 1.2.5 | 復原閃爍修正，內容等同 1.2.1 |
| 23:43 | （1.3.0 提交） | 1.3.0 | 移除熱鍵、改名 YouTube Swap Columns、多語、發布準備 |
| 00:27 | （1.3.1 提交） | 1.3.1 | 更新發佈簡介與多語描述，新增 docs/PUBLISH.md |
| 00:50 | — | 1.3.0 | 發佈到 GitHub（public）與 Greasy Fork（610182） |
| 00:54 | — | 1.3.1 | Greasy Fork 更新至 1.3.1，簡介改為新版 |
| 01:21 | — | — | 排除 Greasy Fork 登入卡住：改用帳密登入，避開 Cloudflare 的 `/auth/*` 與 `?return_to=` 挑戰 |
| 01:43 | — | — | 找出根因：Tampermonkey 腳本「Userscript+」在挑戰頁拋 SyntaxError，打斷 Turnstile |
| 03:30 | — | — | 二分 50 個擴充，定位元兇為 Evernote Web Clipper |
| 19:35 | （1.4.5 提交） | 1.4.0–1.4.5 | 播放速度滑桿（0.5x–4x）、UI 樣式拆分、按鈕置中 |
| 19:48 | — | 1.4.5 | Greasy Fork 自動更新（script_versions/new，版本頁顯示 1.4.5） |
| 19:51 | — | 1.4.5 | Brave 更新並驗證（row-reverse、速度滑桿 2x、按鈕置中） |
| 2026-12-18 20:52 | （1.4.10 提交） | 1.4.6–1.4.10 | 跳轉按鈕：±5 秒 → ±1 分鐘 → 加回 ±5 秒 → 同列 → 順序 −1m、−5s、+5s、+1m |

## 已完成

| 任務 | 估時 | 實際 | 倍率 | 驗收證據 |
| --- | --- | --- | --- | --- |
| 探勘版面 + 核心 CSS 對調（1.0.0） | 20 分 | 20 分 | 1.00 | `#columns` computed `row-reverse`；`#primary` x=380、`#secondary` x=16（視窗 1298px）；左/中/右留白各 16px；縮圖前後同為 218×122、同來源 |
| 窄窗與非觀看頁保護 | （含上列） | — | — | 900px 時 `is-two-columns_` 移除、`flexDirection: row`、`#secondary` 寬 0，腳本不介入 |
| Tampermonkey 實機安裝 + SPA 驗證 | 15 分 | 9 分 | 0.60 | `#yt-swap-columns-style` 由腳本注入；點左側推薦影片換片後 `row-reverse` 仍生效；Chrome 158 / TM 5.5.1 |
| 開關（TM 選單 + 快捷鍵，1.1.0） | 15 分 | 10 分 | 0.67 | `Alt+Shift+Y` 連按三次：`row-reverse`→`row`→`row-reverse`→`row`；toast「已開啟／已關閉」；重整後保持上次狀態 |
| 控制列按鈕（1.2.0） | 25 分 | 13 分 | 0.52 | `.ytp-right-controls-right .yt-swap-toggle` 存在；rect 48×40；截圖確認與字幕/設定並排 |
| Trusted Types 修正（1.2.1） | 15 分 | 7 分 | 0.47 | 錯誤訊息 `Failed to set the 'innerHTML' property ... requires 'TrustedHTML'`；改用 `createElementNS` 後按鈕出現且可切換 |
| Brave 安裝 | 8 分 | 3 分 | 0.38 | Brave 的 Tampermonkey 5.5.1 攔截成功；業主回報「正常」 |
| 復原與收尾（1.2.5） | 10 分 | 8 分 | 0.80 | 樣式內無 `yt-swap-watch`、無 `min-width:1008px`；`html` class 為空；`row-reverse` 與按鈕仍正常 |
| 移除熱鍵、改名、多語（1.3.0） | 15 分 | 約 12 分（不含中間閒置） | 0.80 | 程式內無 `HOTKEY`／`keydown`；metadata 含 `@name:zh-TW/zh-CN/ja`；按鈕 title 依 `navigator.language` 顯示；`node --check` 通過 |
| 更新發佈簡介、建立 PUBLISH 文件（1.3.1） | 5 分 | 約 5 分 | 1.00 | `docs/PUBLISH.md` 含四語名稱、可貼用簡介與步驟；metadata 四語描述同步；`node --check` 通過 |
| 公開發佈（GitHub public + Greasy Fork） | 10 分 | 約 8 分 | 0.80 | GitHub repo public、匿名 HTTP 200；raw 為 1.3.1；Greasy Fork 腳本頁 610182 已更新為 1.3.1、簡介為新版 |
| 排除 Greasy Fork 登入卡住（Cloudflare） | 15 分 | 約 25 分 | 1.67 | 重現 `/auth/github` 被挑戰（Ray ID `a67de056a8738162`）；乾淨 `/users/sign_in` 正常；改用帳密登入後成功 |
| 找出 Chrome Cloudflare 卡住根因（TM 腳本） | 15 分 | 約 20 分 | 1.33 | console：`[Cloudflare Turnstile] Unhandled error ... Userscript+ ... Unexpected token '.'`；`cdn-cgi/trace` 兩瀏覽器 IP/UA/TLS 相同，排除網路層 |
| 二分定位 Cloudflare 干擾擴充 | 20 分 | 約 15 分 | 0.75 | 50 個擴充二分 5 輪；單獨啟用 Evernote Web Clipper 即 `challenged=true`，全停用為 `false` |
| 播放速度滑桿（1.4.0–1.4.5） | 30 分 | 約 35 分（不含閒置） | 1.17 | 面板開啟、滑桿 0.5–4x 雙向、換片保持、重整記住；按鈕 hover 前後 `display:flex`、`line-height:13px`、文字置中（截圖 `speed-btn.jpg`） |
| Greasy Fork 1.4.5 自動更新 | 10 分 | 約 6 分 | 0.60 | 上傳 `#code-upload` → 讀 `files[0].text()` 填入 textarea → 填描述/changelog → commit；版本頁顯示 1.4.5、描述已更新 |
| Brave 更新至 1.4.5 | 5 分 | 約 4 分 | 0.80 | `row-reverse`、primary x=368／secondary x=16、面板開啟、滑桿 2x 生效、按鈕文字置中（截圖 `brave-speed-btn3.png`） |
| 跳轉按鈕（1.4.6–1.4.10） | 20 分 | 約 25 分（多次規格微調，不含跨日閒置） | 1.25 | Chrome 1.4.10：100→`−1m` 40→`−5s` 35→`+5s` 40→`+1m` 100；四顆同列、順序正確；截圖 `panel-1410.png` |

## 被放棄的任務：F5 載入時「左 → 右」跳動

| 嘗試 | 估時 | 實際 | 倍率 | 結果與證據 |
| --- | --- | --- | --- | --- |
| 1. `@media (min-width:1008px)` 提前反轉（1.2.2） | 15 分 | 6 分 | 0.40 | 仍跳。量測到 `ytd-watch-flexy` 在 ~900ms 後才出現；此時 `#columns` 尚不存在，CSS 無作用對象 |
| 2. 隱藏 `body > #player` 暫存播放器（1.2.3） | 15 分 | 7 分 | 0.47 | 留白變長但仍跳。取樣顯示 `div#player < body`、寬 1298、x=0；載入完成後消失，正式播放器在 `#primary-inner` |
| 3. 隱藏所有未進入 `#columns` 的 `#player`（1.2.4） | 15 分 | 3 分 | 0.20 | 仍跳，且為「真實影片」。layout-shift 只記錄到 `div#watch-page-skeleton`（0.0026），判斷真正的第一幀是 YouTube 把真實播放器放在 `#columns` 外 |
| 診斷總計（layout-shift、骨架屏結構、背景分頁節流） | （含上列） | ~8 分 | — | 骨架屏 `body > div#player.skeleton.flexy` 為 1298×511、y=56；v1.2.4 確實將其 `visibility: hidden`，但真實影片階段仍無法攔截 |

**放棄原因**：YouTube 先在 `#columns` 外渲染真實播放器，第一幀時目標容器尚未建立，任何「等 DOM 出現再改」或「提前套 CSS」都無法避免那一幀。要達成需攔截 YouTube 的 DOM 建立流程（monkey-patch），風險高且每次改版都要修。

**復原方式**：`git checkout 6d5f2c0 -- youtube-swap-columns.user.js`，版本號提到 1.2.5 讓 Tampermonkey 接受更新（commit `a756f4b`）。

## 估時方法說明

- 估時以「AI 直接開發、不需人工逐步指示」為前提。
- 實際時間取自相鄰 commit 時間差；單一 commit 內含多次工具往返與業主手動安裝確認，因此倍率偏低不代表撰寫快，而是等待與往返佔比高。
- 本專案總計：19:04 開始 → 20:27 收尾，約 83 分鐘（含放棄的閃爍修正約 24 分鐘）。
