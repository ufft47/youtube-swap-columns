// ==UserScript==
// @name         YouTube Swap Columns
// @name:en      YouTube Swap Columns
// @name:zh-TW   YouTube 左右欄對調
// @name:zh-CN   YouTube 左右栏对调
// @name:ja      YouTube 左右入れ替え
// @namespace    https://github.com/ufft47/youtube-swap-columns
// @version      1.3.1
// @description  Move YouTube watch page recommendations to the left and the player with comments to the right, toggleable from the player controls.
// @description:en  Move YouTube watch page recommendations to the left and the player with comments to the right, toggleable from the player controls. The choice is remembered. UI in Traditional Chinese, Simplified Chinese, Japanese and English.
// @description:zh-TW  把 YouTube 觀看頁的推薦影片列表移到左邊、播放器與留言移到右邊，可左右互換。播放器控制列有開關按鈕，狀態會記住。支援繁中／简中／日文／英文介面。
// @description:zh-CN  把 YouTube 观看页的推荐视频列表移到左边、播放器与留言移到右边，可左右互换。播放器控制栏有开关按钮，状态会记住。支持繁中／简中／日文／英文界面。
// @description:ja  おすすめ動画を左に、プレーヤーとコメントを右に移動します。プレーヤー下部のコントロールバーで左右を切り替えられ、設定は保存されます。繁体字中国語・簡体字中国語・日本語・英語に対応。
// @author       ufft47
// @match        https://www.youtube.com/watch*
// @match        https://www.youtube.com/live/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @homepageURL  https://github.com/ufft47/youtube-swap-columns
// @supportURL   https://github.com/ufft47/youtube-swap-columns/issues
// @updateURL    https://raw.githubusercontent.com/ufft47/youtube-swap-columns/main/youtube-swap-columns.user.js
// @downloadURL  https://raw.githubusercontent.com/ufft47/youtube-swap-columns/main/youtube-swap-columns.user.js
// @license      MIT
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  // ---- 可調參數 ------------------------------------------------
  // 兩欄之間的間距；沿用 YouTube 自己的頁面留白變數。
  const GAP = 'var(--ytd-watch-flexy-horizontal-page-margin, 16px)';
  // 第一次使用的預設狀態。
  const DEFAULT_ENABLED = true;
  // --------------------------------------------------------------

  const STYLE_ID = 'yt-swap-columns-style';
  const SETTING_KEY = 'enabled';
  const BUTTON_CLASS = 'yt-swap-toggle';
  const BUTTON_ON_CLASS = 'yt-swap-toggle-on';

  // ---- i18n ----------------------------------------------------

  const MESSAGES = {
    en: {
      on: 'Swap columns: ON (click to turn off)',
      off: 'Swap columns: OFF (click to turn on)',
      toastOn: 'Swap columns: ON',
      toastOff: 'Swap columns: OFF',
    },
    'zh-TW': {
      on: '左右對調：已開啟（點此關閉）',
      off: '左右對調：已關閉（點此開啟）',
      toastOn: '左右對調：已開啟',
      toastOff: '左右對調：已關閉',
    },
    'zh-CN': {
      on: '左右对调：已开启（点此关闭）',
      off: '左右对调：已关闭（点此开启）',
      toastOn: '左右对调：已开启',
      toastOff: '左右对调：已关闭',
    },
    ja: {
      on: '左右入れ替え：オン（クリックでオフ）',
      off: '左右入れ替え：オフ（クリックでオン）',
      toastOn: '左右入れ替え：オン',
      toastOff: '左右入れ替え：オフ',
    },
  };

  function detectLocale() {
    const lang = String(navigator.language || 'en').toLowerCase();
    if (lang.startsWith('zh-tw') || lang.startsWith('zh-hk') || lang.startsWith('zh-hant')) return 'zh-TW';
    if (lang.startsWith('zh')) return 'zh-CN';
    if (lang.startsWith('ja')) return 'ja';
    return 'en';
  }

  const T = MESSAGES[detectLocale()] || MESSAGES.en;

  // YouTube 啟用了 Trusted Types，不能用 innerHTML 建 SVG，只能用 DOM API 組。
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function buildIcon() {
    const makePath = (d) => {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '2');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      return path;
    };
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.append(
      makePath('M4 8h12M12 4l4 4-4 4'),
      makePath('M20 16H8M12 12l-4 4 4 4'),
    );
    return svg;
  }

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

    /* 播放器控制列上的開關按鈕 */
    .${BUTTON_CLASS} {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
    }
    .${BUTTON_CLASS} svg {
      width: 22px;
      height: 22px;
      pointer-events: none;
    }
    .${BUTTON_CLASS}:not(.${BUTTON_ON_CLASS}) {
      opacity: 0.45;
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
  let menuId = null;

  // ---- 版面樣式 ------------------------------------------------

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
    syncButton();
  }

  // ---- 播放器控制列按鈕 ----------------------------------------

  function syncButton() {
    const btn = document.querySelector('.' + BUTTON_CLASS);
    if (!btn) return;
    btn.classList.toggle(BUTTON_ON_CLASS, enabled);
    btn.setAttribute('aria-pressed', String(enabled));
    const label = enabled ? T.on : T.off;
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }

  function mountButton() {
    // 新版播放器把右側控制列拆成 left / right 兩組，插進 right 群組才不會在重繪時被清掉。
    const group =
      document.querySelector('#movie_player .ytp-right-controls-right') ||
      document.querySelector('#movie_player .ytp-right-controls');
    if (!group) return;
    if (group.querySelector('.' + BUTTON_CLASS)) {
      syncButton();
      return;
    }
    try {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ytp-button ' + BUTTON_CLASS;
      btn.appendChild(buildIcon());
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle();
      });
      group.insertBefore(btn, group.firstChild);
      syncButton();
    } catch (error) {
      // 播放器還沒準備好或結構又改了，交給 debounce 重試。
    }
  }

  // ---- 提示與選單 ----------------------------------------------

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

  function refreshMenu() {
    store.unmenu(menuId);
    menuId = store.menu(enabled ? T.on : T.off, toggle);
  }

  function toggle() {
    enabled = !enabled;
    store.set(SETTING_KEY, enabled);
    apply();
    refreshMenu();
    toast(enabled ? T.toastOn : T.toastOff);
  }

  // ---- 啟動 ----------------------------------------------------

  apply();
  refreshMenu();
  mountButton();

  // YouTube 是 SPA，換頁時重新套用目前狀態並確保按鈕還在。
  document.addEventListener('yt-navigate-finish', () => { apply(); mountButton(); }, true);
  document.addEventListener('yt-page-data-updated', () => { apply(); mountButton(); }, true);

  // DOM 變動很頻繁（YouTube 一直在重繪），用 debounce 降低查詢成本；
  // 同時負責把樣式節點與控制列按鈕補回來。
  let pending = null;
  const scheduleCheck = () => {
    if (pending) return;
    pending = setTimeout(() => {
      pending = null;
      if (enabled && !document.getElementById(STYLE_ID)) ensureStyle();
      mountButton();
    }, 250);
  };

  new MutationObserver(scheduleCheck).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
