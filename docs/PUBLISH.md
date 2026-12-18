# 發佈資訊（PUBLISH）

> 集中記錄對外發佈用的名稱、簡介、步驟與注意事項。要貼到 Greasy Fork／GitHub 時直接複製本檔內容。

## 腳本名稱

| 語系 | 名稱 |
| --- | --- |
| English | YouTube Swap Columns |
| 繁體中文 | YouTube 左右欄對調 |
| 简体中文 | YouTube 左右栏对调 |
| 日本語 | YouTube 左右入れ替え |

## 發佈用簡介（繁中，可直接貼）

```
把 YouTube 觀看頁的推薦影片列表移到左邊、播放器與留言移到右邊，可左右互換。
播放器控制列有開關按鈕與 0.5x～4x 播放速度滑桿（快捷鍵 [ ]），面板內有 ±5 秒與 ±1 分鐘跳轉按鈕。
狀態會記住。支援繁中／简中／日文／英文介面。
```

## 簡體中文版簡介

```
把 YouTube 观看页的推荐视频列表移到左边、播放器与留言移到右边，可左右互换。
播放器控制栏有开关按钮与 0.5x～4x 播放速度滑块（快捷键 [ ]），面板内有 ±5 秒与 ±1 分钟跳转按钮，状态会记住。
支持繁中／简中／日文／英文界面。
```

## 英文簡介

```
Move YouTube watch page recommendations to the left and the player with comments to the right, toggleable from the player controls.
Playback speed 0.5x-4x with a slider (hotkeys [ ]), plus ±5-second and ±1-minute skip buttons in the panel.
The choice is remembered.
UI in Traditional Chinese, Simplified Chinese, Japanese and English.
```

## Greasy Fork 發佈步驟

Greasy Fork 目前沒有「從 URL 匯入」，要用**檔案匯入**：

1. 登入 https://greasyfork.org/zh-TW
   - **用帳號密碼登入**：直接開 `https://greasyfork.org/zh-TW/users/sign_in`
   - **不要**點首頁的「登入」（會帶 `?return_to=`，Cloudflare 會挑戰）
   - **不要**用 Google／GitHub OAuth（`/auth/*` 路徑會被 Cloudflare 挑戰，一直轉圈）
2. 右上頭像 →「發佈腳本」
3. 選 **「檔案匯入 / Import from file」**
4. 檔案選 `D:\dev\YoutubePlug\youtube-swap-columns.user.js`
5. 語言選「中文（繁體）」
6. 簡介貼上上面「發佈用簡介（繁中）」
7. 按「發佈」

> 發佈後把網址補進本檔的「發佈紀錄」與 README。

## 自動更新流程（給 AI 用，已實測）

前提：Chrome 已登入 Greasy Fork（帳號密碼），且 Cloudflare 沒有卡住。

1. 開新版本頁：`https://greasyfork.org/zh-TW/script_versions/new?script_id=610182`
2. 先把要上傳的檔案**複製到 `D:\TEMP\ufft4\opencode\`**（browse 的檔案根目錄只允許這裡）
3. `browse.upload` → selector `#code-upload` → 上傳該檔案
4. **上傳不會自動覆蓋 textarea**，要在頁面內讀取並填入：
   ```js
   const file = document.querySelector('#code-upload').files[0];
   const text = await file.text();
   const ta = document.querySelector('textarea[name="script_version[code]"]');
   ta.value = text;
   ta.dispatchEvent(new Event('input', { bubbles: true }));
   ```
5. 填描述：`#script-version-additional-info-0`
6. 填更新紀錄：`#script_version_changelog`
7. 點 `input[name="commit"]`（發佈新版本）
8. 成功後會導向 `/scripts/610182-youtube-swap-columns`，頁面版本應為新號

**注意**：`browse.eval` 的函式**不會**收到 `arg` 以外的參數；要傳字串就用 `JSON.stringify` 內嵌進 expression。

## GitHub

| 項目 | 值 |
| --- | --- |
| Repo | https://github.com/ufft47/youtube-swap-columns |
| Raw（直接安裝） | https://raw.githubusercontent.com/ufft47/youtube-swap-columns/main/youtube-swap-columns.user.js |
| Issues | https://github.com/ufft47/youtube-swap-columns/issues |
| License | MIT |

## 更新來源注意

- Greasy Fork 會接管 `@updateURL` / `@downloadURL`，指向 Greasy Fork。
- 同一支腳本（相同 `@namespace` + `@name`）不要同時裝「GitHub raw 版」與「Greasy Fork 版」：
  Tampermonkey 會視為同一支，但更新來源不同，容易版本互蓋。
- 建議只保留一個來源（推薦 Greasy Fork，會自動更新）。
- 每次改 `@name` 或 `@namespace` 都會被 TM 視為新腳本，舊條目要手動刪除。

## 發佈紀錄

| 日期 | 平台 | 版本 | 網址／備註 |
| --- | --- | --- | --- |
| 2026-12-10 | GitHub | 1.3.0 | https://github.com/ufft47/youtube-swap-columns （public） |
| 2026-12-11 | Greasy Fork | 1.3.1 | https://greasyfork.org/zh-TW/scripts/610182-youtube-swap-columns |
| 2026-12-11 | Greasy Fork | 1.4.5 | 同上（自動更新流程已記錄在本檔） |
| 2026-12-18 | Greasy Fork | 1.4.10 | 同上（±1m / ±5s / +5s / +1m 同列） |
