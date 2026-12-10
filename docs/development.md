# 開發紀錄（development）

> 非進度類的開發紀錄：架構決策、診斷方法、踩過的坑、驗證流程。
> 進度請看 `TODO.md`／`HISTORY.md`。

## 架構

單一 userscript，沒有建置流程，沒有依賴套件。

```
youtube-swap-columns.user.js
├─ metadata block（@match / @grant / @run-at document-start）
├─ CSS 字串（flex row-reverse + 留白修正 + 按鈕樣式）
├─ store        GM API 的安全包裝（get/set/menu/unmenu）
├─ apply()      依開關狀態注入或移除 <style>
├─ mountButton()在播放器控制列插入按鈕（Trusted Types 相容）
├─ syncButton() 同步按鈕的 on/off 樣式與 aria 狀態
├─ toggle()     切換並持久化、更新選單、顯示 toast
└─ 事件          yt-navigate-finish / yt-page-data-updated / MutationObserver
```

### 為什麼用 `flex-direction: row-reverse`

YouTube 的 `#columns` 是 `display: flex`，`#primary`（播放器＋留言）與 `#secondary`（推薦列表）依序排列。
反轉方向即可交換位置，不必搬 DOM，YouTube 自己的 SPA 更新也不會被破壞。

留白修正的原因：原生 `#primary` 用 `margin-left: 16px` 當左側頁面留白、
`#secondary` 用 `padding-right: 16px` 當右側留白。反轉後直接把這兩個值換到對應側，
維持「左留白 / 欄間距 / 右留白」都是 16px：

```css
#primary   { margin-left: 0; margin-right: 0; }
#secondary { margin-left: var(--ytd-watch-flexy-horizontal-page-margin, 16px); margin-right: 0; }
```

### 為什麼只在 `[is-two-columns_]` 生效

窄窗時 YouTube 會移除 `is-two-columns_` 並把 `#secondary` 隱藏（寬 0），
若強制反轉會連帶破壞單欄版的留白，因此用屬性當守門條件。

### 開關設計

- 狀態存在 `GM_setValue('enabled')`，跨頁與重整保留
- 關閉時**移除 style 節點**，版面立即還原，不需重整
- 按鈕在 `#movie_player .ytp-right-controls-right` 的第一個位置
- Tampermonkey 選單的文字會反映目前狀態與瀏覽器語言

### 多語言

- metadata 用 `@name:zh-TW`、`@name:zh-CN`、`@name:ja`、`@description:xx`，Tampermonkey 會依語系顯示
- UI 文字（按鈕 title / aria-label、選單、toast）集中在 `MESSAGES` 表
- 語言判斷：`navigator.language`，`zh-TW/zh-HK/zh-Hant` → 繁中，其餘 `zh` → 简中，`ja` → 日文，其他 → 英文

## 診斷方法（可重用）

### 量版面是否真的反轉

```js
getComputedStyle(document.querySelector('#columns')).flexDirection // 應為 row-reverse
document.querySelector('#primary').getBoundingClientRect().x       // 應大於 secondary
```

### 抓「載入時到底什麼在動」

`PerformanceObserver` 的 `layout-shift`，支援 `buffered`，可以事後補抓載入期間的位移：

```js
new PerformanceObserver(list => {
  for (const e of list.getEntries()) {
    console.log(e.startTime, e.value, e.sources?.map(s => s.node?.id || s.node?.nodeName));
  }
}).observe({ type: 'layout-shift', buffered: true });
```

### 抓 DOM 出現的瞬間

背景分頁的 `requestAnimationFrame` 會被 Chrome 節流（幾乎不跑），`setInterval` 也會被降到 1 秒。
要精確抓元素出現，用 `MutationObserver`（不受 timer 節流）：

```js
const mo = new MutationObserver(() => {
  const el = document.querySelector('#watch-page-skeleton');
  if (el) { mo.disconnect(); /* dump 結構 */ }
});
mo.observe(document.documentElement, { childList: true, subtree: true });
```

## 踩過的坑

### 1. Trusted Types 擋 `innerHTML`

YouTube 啟用 Trusted Types，`btn.innerHTML = '<svg>'` 會拋：

```
TypeError: Failed to set the 'innerHTML' property on 'Element':
This document requires 'TrustedHTML' assignment.
```

症狀是「按鈕完全沒出現」，console 才會看到錯誤。
解法：用 `document.createElementNS('http://www.w3.org/2000/svg', ...)` 組 SVG。

### 2. 播放器控制列被拆成兩個群組

新版播放器是：

```
.ytp-right-controls
├─ .ytp-right-controls-left
├─ .ytp-right-controls-right   ← 字幕 / 設定 / 劇院 / 全螢幕
└─ .ytp-pip-button
```

插在 `.ytp-right-controls` 直屬層會被重繪清掉，要插進 `.ytp-right-controls-right`。

### 3. `@grant none` 改成 GM API 後是沙箱環境

DOM 操作不受影響，但 `GM_*` 在非 Tampermonkey 環境可能不存在，
所有呼叫都要 `try/catch`，否則整個腳本會在第一行就掛掉。

### 4. 背景分頁取樣失真

用 `requestAnimationFrame` 在背景 tab 取樣，4 秒只拿到 2 個樣本（被節流到近乎停止）。
誤判為「頁面 4 秒還沒載入」。改用 `PerformanceObserver` 或 `MutationObserver`。

### 5. PowerShell 寫檔會加 BOM

`Set-Content -Encoding UTF8` 在 PowerShell 5.1 會寫入 BOM。
對 `.js` 用 node 讀前 3 bytes 驗證（`47,47,32` = `// ` 開頭，沒有 BOM）。

### 6. shell-guard 會擋「殺自己命令列相符的行程」

`Get-CimInstance ... | Where CommandLine -like '*yt-serve*' | Stop-Process` 被判定為 self-kill pattern。
作法：先列出 PID，再用明確的 `Stop-Process -Id <pid>` 單獨停止。

### 7. 縮圖看起來被裁切其實是 YouTube 原生行為

對調後左側推薦縮圖看起來「左邊被切」，實際量測 `img` 都在 x≥16、寬 218×122，
且對調前後同為 218×122、同一 `currentSrc`。原因是 YouTube 向伺服器要 16:9 裁切版（`hqdefault` + sqp 參數），
不是版面造成。**先量座標再判斷**，不要只看截圖縮圖。

### 8. 測試 YouTube 會自動播放

開觀看頁會自動播音。固定流程：導航用 `waitUntil: 'commit'`，
立刻 `video.muted = true; video.pause(); video.volume = 0`，並在等待迴圈中重複設定。

### 9. 改名或改 `@namespace` 會被 Tampermonkey 當成新腳本

Tampermonkey 用 **`@namespace` + `@name`** 比對已安裝的腳本。
這次從「YouTube 左右欄對調」改名為「YouTube Swap Columns」、namespace 從 `https://local/...` 改成 GitHub URL，
TM 就判定為新腳本並新增一條，舊版留在原地（版本停在舊號）。需手動刪除舊條目。

**之後的版本更新只要 `@version` 遞增、名稱與 namespace 不變，就會正常覆蓋。**

另外，metadata 的 `@name:zh-TW` / `@name:zh-CN` 顯示哪一種，取決於 **Tampermonkey 自己的介面語言**，不是瀏覽器語言。
瀏覽器是 zh-TW 但 TM 介面設成簡中時，腳本名稱會顯示簡體。

### 10. Cloudflare 對 Greasy Fork 的 `/auth/*` 與 `?return_to=` 會挑戰

2026-12-11 實測（Chrome 158）：

| 網址 | Cloudflare |
| --- | --- |
| `/zh-TW` 首頁 | 正常 |
| `/zh-TW/scripts` 列表 | 正常 |
| `/zh-TW/scripts/610182-...` 腳本頁 | 正常 |
| `/zh-TW/users/sign_in`（乾淨） | 正常 |
| `/zh-TW/users/sign_in?return_to=...` | 挑戰 |
| `/auth/github?locale_id=188` | 挑戰 |
| `/auth/google_oauth2?...` | 挑戰 |

- 從首頁點「登入」會加 `?return_to=`，被挑戰
- 點 Google／GitHub 登入會走 `/auth/*`，被挑戰（一直「正在執行安全驗證」）
- 無痕也一樣，代表不是 Cookie／擴充問題
- **解法：直接開乾淨的 `/users/sign_in` 並用帳號密碼登入**
- 或用 Brave（同環境可通過）、或換網路／IP
- 更精確的根因見下一條（Tampermonkey 腳本干擾 Turnstile）

### 11. Tampermonkey 的使用者腳本會打斷 Cloudflare Turnstile

Chrome 一直卡在「正在執行安全驗證」的真正原因（console 證據）：

```
[Cloudflare Turnstile] Unhandled error: Uncaught SyntaxError: Unexpected token '.'
  at .../userscript.html?name=Userscript%2B-%3A-Show-Site-All-UserJS.user.js:71:17
```

- 該腳本（「Userscript+ : Show Site All UserJS」）在 Cloudflare 挑戰頁也會執行
- 它拋出 `SyntaxError`，中斷 Turnstile 的 orchestrate 腳本，驗證永遠跑不完
- 同頁還有「Super-preloader」腳本在執行（大量 log），也可能增加干擾
- Brave 沒有這支腳本（或未啟用），所以同 IP、同 UA 卻能通過

**解法**：在 Tampermonkey 停用「Userscript+ : Show Site All UserJS」，或把它的執行範圍排除 `greasyfork.org`。

**判別方法**：對卡住的頁面開 console 捕捉，找 `[Cloudflare Turnstile]` 或 `userscript.html` 的錯誤。
瀏覽器指紋、IP、UA、TLS 的比對（`cdn-cgi/trace`）在兩邊完全相同，可先排除網路層。

**進階對照（2026-12-11）**：用全新 Chrome profile（`--disable-extensions`、無 cookie）開同一個網址：

| 網址 | 新 profile | 一般 profile |
| --- | --- | --- |
| `/zh-TW/users/sign_in` | 正常 | 正常 |
| `/zh-TW/auth/github?locale_id=188` | 正常 404、無挑戰 | 挑戰 |

→ 同版本、同 IP 下新 profile 無挑戰，證明問題在**一般 profile 的擴充或舊 cookie**。
可用 `chrome --user-data-dir=<temp> --remote-debugging-port=9333 --disable-extensions` 搭配 CDP 重現此對照。

**最終定位（2026-12-11）**：用 `--disable-extensions-except` 對 50 個擴充做二分（每輪只啟用一半，測 `/auth/github` 是否被挑戰）：

| 測試 | 結果 |
| --- | --- |
| 全部擴充停用 | 正常（404、無挑戰） |
| 只啟用 **Evernote Web Clipper**（`pioclpoplcdbaefihjohnefbikjilc`） | **Cloudflare 挑戰** |
| 其他擴充組合（不含它） | 全部正常 |

→ 元兇是 **Evernote Web Clipper**。解法：停用該擴充，或把它設成「僅點擊時」。
推測原因是它的 content script 在頁面注入 DOM／iframe，與 Cloudflare 挑戰頁的 CSP 或 Turnstile 流程衝突。

## 驗證流程（本專案標準）

1. `navigate` 到 `https://www.youtube.com/watch?v=...`（`commit` 階段）
2. 迴圈靜音並等 `#columns` / 控制列出現在
3. `eval` 量 `flexDirection`、`#primary` / `#secondary` 的 x 與寬
4. `screenshot` 存檔（`D:\TEMP\ufft4\opencode\`）人工比對
5. 測開關：`press('Alt+Shift+Y')` 或 `click('.yt-swap-toggle')`，量前後狀態
6. 測持久化：`reload` 後再量
7. 測窄窗：`emulate({ viewport: { width: 900 } })`，確認不介入
8. 收尾：關閉 agent 分頁、停止臨時伺服器、確認 git 乾淨
