// ==UserScript==
// @name         YouTube Swap Columns
// @name:en      YouTube Swap Columns
// @name:zh-TW   YouTube 左右欄對調
// @name:zh-CN   YouTube 左右栏对调
// @name:ja      YouTube 左右入れ替え
// @namespace    https://github.com/ufft47/youtube-swap-columns
// @version      1.4.8
// @description  Move YouTube watch page recommendations to the left and the player with comments to the right, toggleable from the player controls, with a 0.5x-4x playback speed slider.
// @description:en  Move YouTube watch page recommendations to the left and the player with comments to the right, toggleable from the player controls. Playback speed slider 0.5x-4x with hotkeys, plus 5-second and 1-minute skip buttons. The choice is remembered. UI in Traditional Chinese, Simplified Chinese, Japanese and English.
// @description:zh-TW  把 YouTube 觀看頁的推薦影片列表移到左邊、播放器與留言移到右邊，可左右互換。播放器控制列有開關按鈕、0.5x～4x 播放速度滑桿（快捷鍵 [ ]）與 ±5 秒、±1 分鐘快轉按鈕。狀態會記住。支援繁中／简中／日文／英文介面。
// @description:zh-CN  把 YouTube 观看页的推荐视频列表移到左边、播放器与留言移到右边，可左右互换。播放器控制栏有开关按钮、0.5x～4x 播放速度滑块（快捷键 [ ]）与 ±5 秒、±1 分钟快进按钮。状态会记住。支持繁中／简中／日文／英文界面。
// @description:ja  おすすめ動画を左に、プレーヤーとコメントを右に移動します。コントロールバーで切り替え可能。0.5x～4x の再生速度スライダー（ホットキー [ ]）と ±5 秒・±1 分スキップボタン付き。設定は保存されます。繁体字中国語・簡体字中国語・日本語・英語に対応。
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
  // 播放速度範圍與階梯（上限 4x）。
  const SPEED_MIN = 0.5;
  const SPEED_MAX = 4;
  const SPEED_STEP = 0.25;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4];
  const PRESETS = [1, 1.5, 2, 3, 4];
  const DEFAULT_SPEED = 1;
  // --------------------------------------------------------------

  const STYLE_ID = 'yt-swap-columns-style';
  const UI_STYLE_ID = 'yt-swap-columns-ui';
  const SETTING_KEY = 'enabled';
  const SPEED_KEY = 'speed';
  const BUTTON_CLASS = 'yt-swap-toggle';
  const BUTTON_ON_CLASS = 'yt-swap-toggle-on';
  const SPEED_BTN_CLASS = 'yt-speed-toggle';
  const PANEL_ID = 'yt-speed-panel';
  const PANEL_OPEN_CLASS = 'open';

  // ---- i18n ----------------------------------------------------

  const MESSAGES = {
    en: {
      on: 'Swap columns: ON (click to turn off)',
      off: 'Swap columns: OFF (click to turn on)',
      toastOn: 'Swap columns: ON',
      toastOff: 'Swap columns: OFF',
      speedLabel: 'Playback speed',
      speedMenu: 'Playback speed (click to reset to 1x):',
      speedToast: 'Playback speed',
      speedOpen: 'Playback speed (open slider)',
      speedClose: 'Close',
      back5: 'Back 5 seconds',
      forward5: 'Forward 5 seconds',
      back1m: 'Back 1 minute',
      forward1m: 'Forward 1 minute',
    },
    'zh-TW': {
      on: '左右對調：已開啟（點此關閉）',
      off: '左右對調：已關閉（點此開啟）',
      toastOn: '左右對調：已開啟',
      toastOff: '左右對調：已關閉',
      speedLabel: '播放速度',
      speedMenu: '播放速度（點此重設 1x）：',
      speedToast: '播放速度',
      speedOpen: '播放速度（開啟滑桿）',
      speedClose: '關閉',
      back5: '往後 5 秒',
      forward5: '往前 5 秒',
      back1m: '往後 1 分鐘',
      forward1m: '往前 1 分鐘',
    },
    'zh-CN': {
      on: '左右对调：已开启（点此关闭）',
      off: '左右对调：已关闭（点此开启）',
      toastOn: '左右对调：已开启',
      toastOff: '左右对调：已关闭',
      speedLabel: '播放速度',
      speedMenu: '播放速度（点此重置 1x）：',
      speedToast: '播放速度',
      speedOpen: '播放速度（打开滑块）',
      speedClose: '关闭',
      back5: '后退 5 秒',
      forward5: '前进 5 秒',
      back1m: '后退 1 分钟',
      forward1m: '前进 1 分钟',
    },
    ja: {
      on: '左右入れ替え：オン（クリックでオフ）',
      off: '左右入れ替え：オフ（クリックでオン）',
      toastOn: '左右入れ替え：オン',
      toastOff: '左右入れ替え：オフ',
      speedLabel: '再生速度',
      speedMenu: '再生速度（クリックで 1x に戻す）：',
      speedToast: '再生速度',
      speedOpen: '再生速度（スライダーを開く）',
      speedClose: '閉じる',
      back5: '5 秒戻る',
      forward5: '5 秒進む',
      back1m: '1 分戻る',
      forward1m: '1 分進む',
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

  const LAYOUT_CSS = `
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

  // 按鈕與滑桿面板的樣式與版面開關無關，永遠注入。
  const UI_CSS = `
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

    /* 播放速度按鈕（顯示目前倍率） */
    button.${SPEED_BTN_CLASS} {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 52px !important;
      font: 600 13px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
      color: #eee;
      line-height: 1 !important;
      text-align: center !important;
    }

    /* 播放速度滑桿面板 */
    #${PANEL_ID} {
      position: absolute;
      right: 12px;
      bottom: 64px;
      z-index: 2147483000;
      display: none;
      width: 220px;
      box-sizing: border-box;
      padding: 10px 12px 12px;
      border-radius: 10px;
      background: rgba(28, 28, 28, 0.95);
      color: #fff;
      font: 12px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    #${PANEL_ID}.${PANEL_OPEN_CLASS} {
      display: block;
    }
    #${PANEL_ID} .yt-speed-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    #${PANEL_ID} .yt-speed-value {
      font-weight: 700;
      font-size: 13px;
    }
    #${PANEL_ID} input[type="range"] {
      width: 100%;
      margin: 0;
      accent-color: #f33;
      cursor: pointer;
    }
    #${PANEL_ID} .yt-seek-row {
      display: flex;
      gap: 6px;
      margin-top: 8px;
    }
    #${PANEL_ID} .yt-seek-row button {
      flex: 1;
      padding: 5px 0;
      border: 0;
      border-radius: 4px;
      background: #3a3a3a;
      color: #eee;
      font: 600 12px system-ui, sans-serif;
      cursor: pointer;
    }
    #${PANEL_ID} .yt-seek-row button:hover {
      background: #505050;
    }
    #${PANEL_ID} .yt-speed-presets {
      display: flex;
      gap: 4px;
      margin-top: 8px;
    }
    #${PANEL_ID} .yt-speed-presets button {
      flex: 1;
      padding: 4px 0;
      border: 0;
      border-radius: 4px;
      background: #3a3a3a;
      color: #eee;
      font: 11px system-ui, sans-serif;
      cursor: pointer;
    }
    #${PANEL_ID} .yt-speed-presets button:hover {
      background: #505050;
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
  let speed = Number(store.get(SPEED_KEY, DEFAULT_SPEED));
  if (!Number.isFinite(speed) || speed < SPEED_MIN || speed > SPEED_MAX) speed = DEFAULT_SPEED;

  let menuId = null;
  let speedMenuId = null;
  let panel = null;
  let rangeInput = null;
  let valueLabel = null;

  // ---- 版面樣式 ------------------------------------------------

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = LAYOUT_CSS;
    // document-start 時 <head> 可能還不存在；掛到 <html> 一樣有效。
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureUiStyle() {
    if (document.getElementById(UI_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = UI_STYLE_ID;
    style.textContent = UI_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function removeStyle() {
    document.getElementById(STYLE_ID)?.remove();
  }

  function apply() {
    if (enabled) ensureStyle();
    else removeStyle();
    ensureUiStyle();
    syncButton();
    syncSpeedButton();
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

  // ---- 播放速度 ------------------------------------------------

  function formatSpeed(value) {
    return (Math.round(value * 100) / 100) + 'x';
  }

  function findVideo() {
    return document.querySelector('video.html5-main-video') || document.querySelector('video');
  }

  function applySpeed() {
    const video = findVideo();
    if (video && Math.abs(video.playbackRate - speed) > 0.01) {
      try { video.playbackRate = speed; } catch { /* 少數直播不支援 */ }
    }
    syncSpeedButton();
  }

  // 往前／往後 5 秒。
  function seekBy(seconds) {
    const video = findVideo();
    if (!video) return;
    const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
    const next = Math.max(0, Math.min(duration, video.currentTime + seconds));
    try { video.currentTime = next; } catch { /* 尚無可 seek 的片段 */ }
  }

  function setSpeed(next, options = {}) {
    const value = Math.round(Number(next) / SPEED_STEP) * SPEED_STEP;
    if (!Number.isFinite(value)) return;
    speed = Math.min(SPEED_MAX, Math.max(SPEED_MIN, value));
    store.set(SPEED_KEY, speed);
    applySpeed();
    refreshMenu();
    if (!options.silent) toast(T.speedToast + ' ' + formatSpeed(speed));
  }

  function stepSpeed(direction) {
    const current = SPEEDS.indexOf(speed);
    const base = current === -1 ? SPEEDS.indexOf(DEFAULT_SPEED) : current;
    const nextIndex = Math.max(0, Math.min(SPEEDS.length - 1, base + direction));
    if (nextIndex === base) {
      toast(T.speedToast + ' ' + formatSpeed(speed));
      return;
    }
    setSpeed(SPEEDS[nextIndex]);
  }

  function syncSpeedButton() {
    const btn = document.querySelector('.' + SPEED_BTN_CLASS);
    if (btn) {
      btn.textContent = formatSpeed(speed);
      const label = T.speedLabel + ' ' + formatSpeed(speed);
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
    if (rangeInput && document.activeElement !== rangeInput) {
      rangeInput.value = String(speed);
    }
    if (valueLabel) valueLabel.textContent = formatSpeed(speed);
  }

  function mountSpeedButton() {
    const group =
      document.querySelector('#movie_player .ytp-right-controls-right') ||
      document.querySelector('#movie_player .ytp-right-controls');
    if (!group) return;
    ensureSpeedPanel();
    if (group.querySelector('.' + SPEED_BTN_CLASS)) {
      syncSpeedButton();
      return;
    }
    try {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ytp-button ' + SPEED_BTN_CLASS;
      btn.title = T.speedOpen;
      btn.setAttribute('aria-label', T.speedOpen);
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleSpeedPanel();
      });
      group.insertBefore(btn, group.firstChild);
      syncSpeedButton();
    } catch (error) {
      // 播放器還沒準備好，交給 debounce 重試。
    }
  }

  // ---- 滑桿面板 ------------------------------------------------

  function ensureSpeedPanel() {
    const existing = document.getElementById(PANEL_ID);
    if (existing) {
      panel = existing;
      rangeInput = existing.querySelector('input[type="range"]');
      valueLabel = existing.querySelector('.yt-speed-value');
      return existing;
    }
    const player = document.querySelector('#movie_player');
    if (!player) return null;

    const box = document.createElement('div');
    box.id = PANEL_ID;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', T.speedLabel);

    const head = document.createElement('div');
    head.className = 'yt-speed-head';
    const title = document.createElement('span');
    title.textContent = T.speedLabel;
    const value = document.createElement('span');
    value.className = 'yt-speed-value';
    value.textContent = formatSpeed(speed);
    head.append(title, value);

    const range = document.createElement('input');
    range.type = 'range';
    range.min = String(SPEED_MIN);
    range.max = String(SPEED_MAX);
    range.step = String(SPEED_STEP);
    range.value = String(speed);
    range.setAttribute('aria-label', T.speedLabel);
    range.addEventListener('input', () => {
      setSpeed(Number(range.value), { silent: true });
    });

    const makeSeekRow = (items) => {
      const row = document.createElement('div');
      row.className = 'yt-seek-row';
      for (const item of items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = item.label;
        btn.title = item.title;
        btn.setAttribute('aria-label', item.title);
        btn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          seekBy(item.delta);
        });
        row.appendChild(btn);
      }
      return row;
    };
    const seekRow5 = makeSeekRow([
      { label: '−5s', title: T.back5, delta: -5 },
      { label: '+5s', title: T.forward5, delta: 5 },
    ]);
    const seekRow1m = makeSeekRow([
      { label: '−1m', title: T.back1m, delta: -60 },
      { label: '+1m', title: T.forward1m, delta: 60 },
    ]);

    const presets = document.createElement('div');
    presets.className = 'yt-speed-presets';
    for (const preset of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = formatSpeed(preset);
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        setSpeed(preset);
      });
      presets.appendChild(btn);
    }

    box.append(head, range, seekRow5, seekRow1m, presets);
    player.appendChild(box);

    rangeInput = range;
    valueLabel = value;
    panel = box;
    return box;
  }

  function toggleSpeedPanel(force) {
    const box = ensureSpeedPanel();
    if (!box) return;
    const open = typeof force === 'boolean' ? force : !box.classList.contains(PANEL_OPEN_CLASS);
    box.classList.toggle(PANEL_OPEN_CLASS, open);
    if (open) {
      rangeInput.value = String(speed);
      valueLabel.textContent = formatSpeed(speed);
    }
  }

  // 點面板外或按 Esc 關閉。
  document.addEventListener('click', (event) => {
    if (!panel || !panel.classList.contains(PANEL_OPEN_CLASS)) return;
    if (panel.contains(event.target)) return;
    if (event.target.closest && event.target.closest('.' + SPEED_BTN_CLASS)) return;
    toggleSpeedPanel(false);
  }, true);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel && panel.classList.contains(PANEL_OPEN_CLASS)) {
      toggleSpeedPanel(false);
    }
  }, true);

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
    store.unmenu(speedMenuId);
    menuId = store.menu(enabled ? T.on : T.off, toggle);
    speedMenuId = store.menu(T.speedMenu + ' ' + formatSpeed(speed), () => setSpeed(DEFAULT_SPEED));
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
  mountSpeedButton();
  applySpeed();

  // YouTube 是 SPA，換頁時重新套用目前狀態並確保按鈕還在。
  document.addEventListener('yt-navigate-finish', () => {
    apply();
    mountButton();
    mountSpeedButton();
    applySpeed();
  }, true);
  document.addEventListener('yt-page-data-updated', () => {
    apply();
    mountButton();
    mountSpeedButton();
    applySpeed();
  }, true);

  // 新影片載入後套用速度（YouTube 換片會把 playbackRate 重設為 1）。
  document.addEventListener('loadeddata', (event) => {
    if (event.target && event.target.tagName === 'VIDEO') applySpeed();
  }, true);

  // 快捷鍵：[ 降速、] 加速（輸入框內不觸發）。
  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
    if (event.key === ']' || event.key === '】') {
      event.preventDefault();
      event.stopPropagation();
      stepSpeed(1);
    } else if (event.key === '[' || event.key === '【') {
      event.preventDefault();
      event.stopPropagation();
      stepSpeed(-1);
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
      ensureUiStyle();
      mountButton();
      mountSpeedButton();
    }, 250);
  };

  new MutationObserver(scheduleCheck).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
