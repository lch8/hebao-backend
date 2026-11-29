/**
 * Hebao PWA helper:
 * - Registers root /sw.js for instant standalone app-shell & offline audio caching
 * - Captures native Chromium beforeinstallprompt for 1-tap Android/Desktop install
 * - Renders tailored, zero-clutter 2-step guide modal for iOS Safari / WeChat / other browsers
 * - Never nags first-time visitors; exposes quiet triggers in Mine, Footer, and Daily Pulse result card
 */

const DISMISS_KEY = 'hebao_pwa_nudge_dismiss_v1';
const DISMISS_DAYS = 30;

let deferredPrompt = null;
let installedNow = false;
let listeners = new Set();

export function isStandalonePwa() {
  if (installedNow) return true;
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
    if (window.navigator?.standalone === true) return true;
  } catch {}
  return false;
}

export function detectInstallPlatform() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isWeChat = /MicroMessenger/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator?.platform === 'MacIntel' && navigator?.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  return { isWeChat, isIOS, isAndroid, hasNativePrompt: Boolean(deferredPrompt) };
}

export function shouldShowResultInstallNudge() {
  if (isStandalonePwa()) return false;
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (until && Date.now() < until) return false;
  } catch {}
  return true;
}

export function dismissResultInstallNudge() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 86400 * 1000));
  } catch {}
}

function notifyPwaChange() {
  for (const fn of listeners) {
    try { fn(); } catch {}
  }
}

export function subscribePwaState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function openInstallGuideModal() {
  document.getElementById('pwaGuideModal')?.remove();
  const { isWeChat, isIOS, isAndroid } = detectInstallPlatform();
  const overlay = document.createElement('div');
  overlay.id = 'pwaGuideModal';
  overlay.className = 'overlay pwa-overlay';

  let title = '把「荷包」添加到手机桌面';
  let lead = '无需下载安装包，添到主屏幕后像 App 一样全屏秒开，每天 30 秒打卡更顺手。';
  let stepsHtml = '';

  if (isWeChat) {
    stepsHtml = `
      <ol class="pwa-steps">
        <li><b>第 1 步</b>：点击右上角 <strong>···</strong> 菜单，选择 <strong>「在默认浏览器中打开」</strong>（Safari 或 Chrome）。</li>
        <li><b>第 2 步</b>：在浏览器中点击 <strong>「添加到主屏幕」</strong>（iPhone 点底部分享图标 ⎋，安卓点右上角 ⋮）。</li>
      </ol>`;
  } else if (isIOS) {
    stepsHtml = `
      <ol class="pwa-steps">
        <li><b>第 1 步</b>：点击 Safari 底部工具栏中间的 <strong>分享图标 ⎋</strong>（方框带向上箭头）。</li>
        <li><b>第 2 步</b>：向下滑动找到并点击 <strong>「添加到主屏幕」</strong>，右上角点「添加」即可。</li>
      </ol>`;
  } else if (isAndroid) {
    stepsHtml = `
      <ol class="pwa-steps">
        <li><b>第 1 步</b>：点击浏览器右上角 <strong>⋮ 菜单</strong>。</li>
        <li><b>第 2 步</b>：选择 <strong>「添加到主屏幕」</strong> 或 <strong>「安装应用」</strong> 即可在桌面生成图标。</li>
      </ol>`;
  } else {
    title = '将「荷包」安装为桌面快捷应用';
    stepsHtml = `
      <ol class="pwa-steps">
        <li><b>Chrome / Edge</b>：点击地址栏右侧的 <strong>安装图标</strong>（或右上角菜单 →「安装荷包」）。</li>
        <li><b>Safari (Mac)</b>：顶部菜单栏点 <strong>文件 → 添加到程序坞</strong>。</li>
      </ol>`;
  }

  overlay.innerHTML = `<div class="modal pwa-guide-modal" role="dialog" aria-modal="true" aria-labelledby="pwaGuideTitle">
    <button type="button" class="modal-x" data-pwa-close aria-label="关闭添加桌面指引">✕</button>
    <div class="pwa-guide-head">
      <img src="/delft/icon-192.png" alt="荷包图标" width="44" height="44" class="pwa-guide-icon" />
      <div>
        <h2 id="pwaGuideTitle">${title}</h2>
        <p>${lead}</p>
      </div>
    </div>
    ${stepsHtml}
    <button type="button" class="primary-btn wide" data-pwa-close>我知道了</button>
  </div>`;

  const close = () => overlay.remove();
  overlay.addEventListener('click', e => {
    if (e.target === overlay || e.target.closest('[data-pwa-close]')) close();
  });
  const onKey = e => {
    if (e.key === 'Escape') {
      document.removeEventListener('keydown', onKey);
      close();
    }
  };
  document.addEventListener('keydown', onKey);
  document.body.appendChild(overlay);
}

export async function triggerPwaInstall({ toast = () => {} } = {}) {
  if (isStandalonePwa()) {
    toast('你已经在桌面版「荷包」里啦');
    return 'standalone';
  }
  if (deferredPrompt) {
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice?.outcome === 'accepted') {
        installedNow = true;
        toast('已添加到桌面，明天点图标就能秒开！');
        notifyPwaChange();
        return 'accepted';
      }
      notifyPwaChange();
      return 'dismissed';
    } catch {
      deferredPrompt = null;
    }
  }
  openInstallGuideModal();
  return 'guide';
}

export function initPwa({ mineCardEl, footerBtnEl, toast = () => {} } = {}) {
  // Register Service Worker on load so first paint is never delayed
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    const reg = () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
    };
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg, { once: true });
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    notifyPwaChange();
  });

  window.addEventListener('appinstalled', () => {
    installedNow = true;
    deferredPrompt = null;
    notifyPwaChange();
  });

  function syncButtons() {
    const standalone = isStandalonePwa();
    const { hasNativePrompt } = detectInstallPlatform();
    if (footerBtnEl) {
      footerBtnEl.hidden = standalone;
      footerBtnEl.textContent = hasNativePrompt ? '安装到桌面' : '添加到手机桌面';
    }
    if (mineCardEl) {
      if (standalone) {
        mineCardEl.hidden = true;
      } else {
        mineCardEl.hidden = false;
        mineCardEl.innerHTML = `
          <div class="pwa-mine-copy">
            <img src="/delft/icon-192.png" alt="" width="34" height="34" class="pwa-mine-icon" />
            <div>
              <strong>添加到手机桌面 · 像 App 一样打开</strong>
              <span>免下载安装，明天 1 秒听今日荷语、看欧元汇率</span>
            </div>
          </div>
          <button type="button" class="outline-btn pwa-mine-btn" data-pwa-install-btn>${hasNativePrompt ? '一键安装' : '查看添加方式'}</button>
        `;
      }
    }
  }

  footerBtnEl?.addEventListener('click', () => triggerPwaInstall({ toast }));
  mineCardEl?.addEventListener('click', e => {
    if (e.target.closest('[data-pwa-install-btn]')) {
      triggerPwaInstall({ toast });
    }
  });

  subscribePwaState(syncButtons);
  syncButtons();
}
