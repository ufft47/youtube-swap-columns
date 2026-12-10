// ==UserScript==
// @name         YouTube 左右欄對調（推薦列表在左 / 播放器與留言在右）
// @namespace    https://local/youtube-swap-columns
// @version      1.2.4
// @description  在 YouTube 觀看頁把右側推薦影片列表移到左邊，播放器與下方留言移到右邊。播放器下方控制列有開關按鈕（另有 Alt+Shift+Y），狀態會記住。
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
  // 快捷鍵：Alt+Shift+Y 切換開關（按鈕之外的另一種方式）。
  const HOTKEY = { alt: true, shift: true, key: 'y' };
  // 第一次使用的預設狀態。
  const DEFAULT_ENABLED = true;
  // --------------------------------------------------------------

  const STYLE_ID = 'yt-swap-columns-style';
  const SETTING_KEY = 'enabled';
  const BUTTON_CLASS = 'yt-swap-toggle';
  const BUTTON_ON_CLASS = 'yt-swap-toggle-on';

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
    /* 載入期間 YouTube 會先把播放器掛在 body 或 watch-flexy 直屬的 #player，
       等 #columns 建立後才搬進 #primary。這段過渡期先隱藏，避免看到
       「主畫面在左、之後跳到右」。搬進 #primary 後才視為就緒。 */
    html.yt-swap-watch:not(.yt-swap-ready) #player {
      visibility: hidden !important;
    }

    /* 寬螢幕先套用，不等 YouTube 加上 is-two-columns_ 屬性。
       YouTube 在 JS 升級元件後才加屬性，在那之前會先用原生方向繪製一帧，
       造成 F5 後「先左邊、再跳到右邊」的閃爍。用媒體查詢覆蓋同一個斷點即可避免。 */
    @media (min-width: 1008px) {
      ytd-watch-flexy #columns {
        flex-direction: row-reverse !important;
      }
      ytd-watch-flexy #primary {
        margin-left: 0 !important;
        margin-right: 0 !important;
      }
      ytd-watch-flexy #secondary {
        margin-left: ${GAP} !important;
        margin-right: 0 !important;
      }
    }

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
    const label = enabled ? '左右對調：已開啟（點此關閉）' : '左右對調：已關閉（點此開啟）';
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }

  function mountButton() {
    // 新版播放器把右側控制列拆成 left / right 兩組，插進 right 群組才不会在重繪時被清掉。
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
      // 播器還沒準備好或結構又改了，交給 debounce 重試。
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

  // ---- 載入期隱藏暫存播放器 ------------------------------------

  // YouTube 載入時會先把播放器放進 body 直屬的 #player，等 #columns 出現才搬走。
  // 用 html class 控制：watch 頁尚未就緒時隱藏，就緒後顯示。
  const WATCH_PATH = /^\/(watch|live)(\/|$)/;

  function syncPageClass() {
    const root = document.documentElement;
    if (!root) return;
    const isWatch = WATCH_PATH.test(location.pathname);
    root.classList.toggle('yt-swap-watch', isWatch);
    if (!isWatch) {
      root.classList.remove('yt-swap-ready');
      return;
    }
    if (document.querySelector('ytd-watch-flexy #columns #player')) root.classList.add('yt-swap-ready');
  }

  // ---- 啟動 ----------------------------------------------------

  apply();
  syncPageClass();
  refreshMenu();
  mountButton();

  // 保險：正常情況會由 #columns 出現觸發；若頁面異常也別讓播放器一直被藏著。
  setTimeout(() => document.documentElement.classList.add('yt-swap-ready'), 6000);

  // YouTube 是 SPA，換頁時重新套用目前狀態並確保按鈕還在。
  document.addEventListener('yt-navigate-finish', () => { apply(); syncPageClass(); mountButton(); }, true);
  document.addEventListener('yt-page-data-updated', () => { apply(); syncPageClass(); mountButton(); }, true);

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

  // DOM 變動很頻繁（YouTube 一直在重繪），用 debounce 降低查詢成本；
  // 同時負責把樣式節點與控制列按鈕補回來。
  let pending = null;
  const scheduleCheck = () => {
    if (pending) return;
    pending = setTimeout(() => {
      pending = null;
      if (enabled && !document.getElementById(STYLE_ID)) ensureStyle();
      syncPageClass();
      mountButton();
    }, 250);
  };

  new MutationObserver(scheduleCheck).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();



