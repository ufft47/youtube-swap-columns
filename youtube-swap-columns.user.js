// ==UserScript==
// @name         YouTube 左右欄對調（推薦列表在左 / 播放器與留言在右）
// @namespace    https://local/youtube-swap-columns
// @version      1.1.0
// @description  在 YouTube 觀看頁把右側推薦影片列表移到左邊，播放器與下方留言移到右邊。用 Tampermonkey 選單或 Alt+Shift+Y 開關，設定會記住。
// @author       local
// @match        https://www.youtube.com/watch*
// @match        https://www.youtube.com/live/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // ---- 可調參數 ------------------------------------------------
  // 兩欄之間的間距；沿用 YouTube 自己的頁面留白變數。
  const GAP = 'var(--ytd-watch-flexy-horizontal-page-margin, 16px)';
  // 快捷鍵：Alt+Shift+Y 切換開關。
  const HOTKEY = { alt: true, shift: true, key: 'y' };
  // 第一次使用的預設狀態。
  const DEFAULT_ENABLED = true;
  // --------------------------------------------------------------

  const STYLE_ID = 'yt-swap-columns-style';
  const SETTING_KEY = 'enabled';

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

  // GM API 在非 Tampermonkey 環境（或權限未授予）可能不存在，全部包起來避免腳本整個掛掉。
  const store = {
    get(key, fallback) {
      try { return GM_getValue(key, fallback); } catch { return fallback; }
    },
    set(key, value) {
      try { GM_setValue(key, value); } catch { /* 無法持久化時只影響本次 */ }
    },
    menu(label, fn) {
      try { return GM_registerMenuCommand(label, fn); } catch { return null; }
    },
    unmenu(id) {
      try { if (id != null) GM_unregisterMenuCommand(id); } catch { /* 舊版 TM 沒有 */ }
    },
  };

  let enabled = store.get(SETTING_KEY, DEFAULT_ENABLED) !== false;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    // document-start 時 <head> 可能還不存在；掛到 <html> 一樣有效。
    (document.head || document.documentElement).appendChild(style);
  }

  function removeStyle() {
    document.getElementById(STYLE_ID)?.remove();
  }

  // 關閉時直接移除樣式，版面立刻還原，不需要重新整理。
  function apply() {
    if (enabled) ensureStyle();
    else removeStyle();
  }

  function toast(message) {
    if (!document.body) return;
    const id = 'yt-swap-columns-toast';
    document.getElementById(id)?.remove();
    const el = document.createElement('div');
    el.id = id;
    el.textContent = message;
    Object.assign(el.style, {
      position: 'fixed',
      right: '16px',
      bottom: '16px',
      zIndex: '2147483647',
      background: 'rgba(20, 20, 20, 0.92)',
      color: '#fff',
      font: '13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif',
      padding: '8px 12px',
      borderRadius: '8px',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.15s ease',
    });
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; });
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 250);
    }, 1600);
  }

  let menuId = null;

  function refreshMenu() {
    store.unmenu(menuId);
    const label = enabled
      ? '✅ 左右對調：已開啟（點此關閉）'
      : '⛔ 左右對調：已關閉（點此開啟）';
    menuId = store.menu(label, toggle);
  }

  function toggle() {
    enabled = !enabled;
    store.set(SETTING_KEY, enabled);
    apply();
    refreshMenu();
    toast(enabled ? '左右對調：已開啟' : '左右對調：已關閉');
  }

  apply();
  refreshMenu();

  // YouTube 是 SPA，換頁時重新套用目前狀態。
  document.addEventListener('yt-navigate-finish', apply, true);
  document.addEventListener('yt-page-data-updated', apply, true);

  // 快捷鍵：Alt+Shift+Y
  window.addEventListener('keydown', (event) => {
    if (
      event.altKey === HOTKEY.alt &&
      event.shiftKey === HOTKEY.shift &&
      !event.ctrlKey &&
      !event.metaKey &&
      String(event.key).toLowerCase() === HOTKEY.key
    ) {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    }
  }, true);

  // 極端情況：樣式節點被移除時補回（低頻檢查，成本可忽略）。
  new MutationObserver(() => {
    if (enabled && !document.getElementById(STYLE_ID)) ensureStyle();
  }).observe(document.documentElement, { childList: true });
})();
