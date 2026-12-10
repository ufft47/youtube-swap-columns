// ==UserScript==
// @name         YouTube 左右欄對調（推薦列表在左 / 播放器與留言在右）
// @namespace    https://local/youtube-swap-columns
// @version      1.0.0
// @description  在 YouTube 觀看頁把右側推薦影片列表移到左邊，播放器與下方留言移到右邊。窄窗、Shorts、首頁等其他頁面維持原樣。
// @author       local
// @match        https://www.youtube.com/watch*
// @match        https://www.youtube.com/live/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // ---- 可調參數 ------------------------------------------------
  // 兩欄之間的間距。YouTube 原生左右留白用 16px，這裡沿用同一個變數。
  const GAP = 'var(--ytd-watch-flexy-horizontal-page-margin, 16px)';
  // --------------------------------------------------------------

  const STYLE_ID = 'yt-swap-columns-style';

  const CSS = `
    /* 只作用在「兩欄」狀態：窄窗時 YouTube 會移除 is-two-columns_，此時不介入，
       避免把已經堆疊的單欄版面攪亂。 */
    ytd-watch-flexy[is-two-columns_] #columns {
      flex-direction: row-reverse !important;
    }

    /* 原本 #primary 用 margin-left 當左側頁面留白，對調後要拿掉；
       右側留白由 #primary 自己的 padding-right 保留。 */
    ytd-watch-flexy[is-two-columns_] #primary {
      margin-left: 0 !important;
      margin-right: 0 !important;
    }

    /* 左側頁面留白改由 #secondary 的 margin-left 提供；
       #secondary 的 padding-right 則是兩欄之間的間距。 */
    ytd-watch-flexy[is-two-columns_] #secondary {
      margin-left: ${GAP} !important;
      margin-right: 0 !important;
    }
  `;

  function install() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    // document-start 時 <head> 可能還不存在；掛到 <html> 一樣有效。
    (document.head || document.documentElement).appendChild(style);
  }

  install();

  // YouTube 是 SPA，換頁時不動 <head> 的樣式，但保險起見在換頁事件後補一次。
  document.addEventListener('yt-navigate-finish', install, true);
  document.addEventListener('yt-page-data-updated', install, true);

  // 極端情況：樣式節點被移除時補回（低頻檢查，成本可忽略）。
  new MutationObserver(() => {
    if (!document.getElementById(STYLE_ID)) install();
  }).observe(document.documentElement, { childList: true });
})();
