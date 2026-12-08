// Hebao frontend: zero framework bloat, GDPR-friendly first-party funnel, WeChat WebView ready.
import { readDraft, writeDraft, deleteDraft } from './draft-store.js';
import { createPoster, createEventPoster, createStudyPoster, createActivityPoster, activityShareCopy, createTavernPoster, createPolicy2027Poster } from './poster.js';
import { sanitizeRoomCode } from './tavern-rules.js';
import { downloadCalendarIcs } from './ics.js';
import { marketProducts, itemPrice, favoriteKey } from './market-view.js';
import {
  cities, cityLabels, cityEvents, CITY_EVENTS_CHECKED, CITY_AGENDA_URL,
  HELP_CATEGORIES, BUDDY_CATEGORIES, isHelpEvent,
  upcomingCityEvents, amsterdamInput, amsterdamInstant, cityEventDraft,
  eventPlace, eventScheduleText, filterCommunityBuddies, discoveryFilters, citySelection, weekendLabel
} from './city-events.js';
import { escapeHtml as esc, activityCard, activityDetailContent, isFreeActivity } from './activity-view.js';
import {
  activityLink, eventShareLink, listingShareLink, pageFromLocation, legalModalFromLocation,
  resolveSiteOrigin, tabPath, SITE_TABS
} from './site-config.js';
import {
  ICON_CHAT, ICON_SPARK,
  fetchEngagementBatch, getCachedEngagement, toggleReaction,
  formatRelativeTime, mountCommentThread,
} from './engage.js';
import { mountNlStatusBar } from './nl-status-bar.js';
import { initPwa } from './pwa.js';
import { mountGuides } from './guides.js';

const $ = id => document.getElementById(id);
const isWeChat = /MicroMessenger/i.test(navigator.userAgent || '');
const FAVS_KEY = 'hebao_market_favs_v1';
const HOME_CITY_KEY = 'hebao_home_city';
const profileCityNames = {
  ...cities,
  leiden: 'Leiden',
  groningen: 'Groningen',
  other: '荷兰其他',
};

function loadFavorites() {
  try {
    const raw = JSON.parse(localStorage.getItem(FAVS_KEY) || '[]');
    if (!Array.isArray(raw)) return new Set();
    return new Set(raw.filter(v => typeof v === 'string' && v.includes(':')).slice(0, 200));
  } catch { return new Set(); }
}

function saveFavorites(set) {
  try { localStorage.setItem(FAVS_KEY, JSON.stringify([...set].slice(0, 200))); } catch {}
}

const itemGalleryUrls = item => {
  if (Array.isArray(item?.photos) && item.photos.length) return item.photos.filter(Boolean).slice(0, 4);
  return item?.photo ? [item.photo] : [];
};

const state = {
  photos: [], listings: [], myListings: [], events: [], myEvents: [], interactions: [],
  profile: { nickname: '', homeCity: localStorage.getItem(HOME_CITY_KEY) || '', dealCount: 0 },
  openBuddyQa: new Set(),
  currentListing: null, currentProduct: null, currentEvent: null, coordEvent: null,
  editingEventId: null, reportTarget: null,
  publishedId: null, editingId: null, editVersion: null,
  dirty: false, activeTab: null, category: '', priceFilter: '', eventCategory: '', buddyMode: 'all', helpDirection: '', eventTags: [], marketCity: 'all',
  favorites: loadFavorites(),
  saving: false, unreadCount: 0, isAdmin: false,
};

const itemCategories = ['家具', '自行车', '数码', '生活用品', '书籍', '其他'];
const statusNames = { available: '在售', reserved: '已预订', sold: '已售出' };
const siteTitle = document.title;
const uuid = () => crypto.randomUUID();
const normalizeDraftItem = raw => ({
  id: raw?.id || uuid(),
  name: String(raw?.name || ''),
  price: raw?.price ?? '',
  condition: String(raw?.condition || ''),
  category: raw?.category || '其他',
  dataUrl: String(raw?.dataUrl || ''),
  photo: String(raw?.photo || ''),
  extraPhotos: Array.isArray(raw?.extraPhotos)
    ? raw.extraPhotos
        .filter(p => p && (p.dataUrl || p.photo))
        .slice(0, 3)
        .map(p => ({ dataUrl: String(p.dataUrl || ''), photo: String(p.photo || ''), uploadFailed: Boolean(p.uploadFailed) }))
    : [],
  status: raw?.status || 'available',
  uploadFailed: Boolean(raw?.uploadFailed),
});
const token = () => localStorage.getItem('hebao_token') || '';
const nickname = () => localStorage.getItem('delft_nickname') || localStorage.getItem('hp_name') || '';
const savedCity = () => {
  const c = localStorage.getItem('hebao_city') || '';
  return c === 'all' || c === 'zuid-holland' || Object.hasOwn(cities, c) ? c : '';
};
const rememberCity = city => {
  if (city === 'all' || city === 'zuid-holland' || Object.hasOwn(cities, city)) {
    try { localStorage.setItem('hebao_city', city); } catch {}
  }
};

function resolveTrafficSource() {
  try {
    const params = new URLSearchParams(location.search);
    const paramSrc = String(params.get('from') || params.get('utm_source') || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
    if (paramSrc) {
      sessionStorage.setItem('hb_src', paramSrc);
      return paramSrc;
    }
    const existing = sessionStorage.getItem('hb_src');
    if (existing) return existing;
    let derived = isWeChat ? 'wechat' : 'direct';
    if (document.referrer) {
      try {
        const host = new URL(document.referrer).hostname.toLowerCase();
        if (host && host !== location.hostname.toLowerCase()) {
          if (host.includes('xiaohongshu') || host.includes('xhslink')) derived = 'xiaohongshu';
          else if (host.includes('google.')) derived = 'google';
          else if (host.includes('wechat') || host.includes('weixin')) derived = 'wechat';
          else if (host.includes('reddit')) derived = 'reddit';
          else derived = host.replace(/^www\./, '').replace(/[^a-z0-9_-]/g, '_').slice(0, 32) || 'referral';
        }
      } catch {}
    }
    sessionStorage.setItem('hb_src', derived);
    return derived;
  } catch { return ''; }
}
const trafficSource = resolveTrafficSource();

function trackEvent(eventName) {
  try {
    const payload = JSON.stringify({ event: eventName, ...(trafficSource ? { source: trafficSource } : {}) });
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      if (navigator.sendBeacon('/api/delft?action=track', blob)) return;
    }
    fetch('/api/delft?action=track', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true
    }).catch(() => {});
  } catch {}
}

const api = async (action, method = 'GET', body, authorized = true, params = {}) => {
  const response = await fetch(`/api/delft?${new URLSearchParams({ action, ...params })}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(authorized && token() ? { Authorization: `Bearer ${token()}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({ error: `服务器返回异常 (${response.status})` }));
  if (response.status === 401 && authorized) {
    ['hebao_token', 'hebao_logged_in', 'hebao_email'].forEach(key => localStorage.removeItem(key));
    refreshLoginUI();
  }
  if (!response.ok || data.error) {
    const error = new Error(data.error || `请求失败 ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
};

let toastTimer;
function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

function setBusy(button, busy, label) {
  button.disabled = busy;
  if (busy) {
    button.dataset.oldLabel = button.textContent;
    button.textContent = label || '处理中…';
  } else if (button.dataset.oldLabel) {
    button.textContent = button.dataset.oldLabel;
    delete button.dataset.oldLabel;
  }
}

let resumeAfterLogin = null, cancelAfterLogin = null;
function requireAuth(resume) {
  if (token()) return true;
  if (cancelAfterLogin) { const prev = cancelAfterLogin; cancelAfterLogin = null; prev(); }
  resumeAfterLogin = resume || null;
  showModal('loginModal');
  return false;
}
function ensureAuth() {
  if (token()) return Promise.resolve(true);
  return new Promise(resolve => {
    if (cancelAfterLogin) { const prev = cancelAfterLogin; cancelAfterLogin = null; prev(); }
    resumeAfterLogin = () => { cancelAfterLogin = null; resolve(true); };
    cancelAfterLogin = () => resolve(false);
    showModal('loginModal');
  });
}

const modalFocus = new Map();
let modalLayer = 1000;
let dutchView, dutchLoading, guidesView;

function ensureGuidesView() {
  if (guidesView) return guidesView;
  const host = $('guidesSection');
  if (!host) return null;
  guidesView = mountGuides(host, {
    requireAuth: resume => requireAuth(resume),
    onReport: target => openReportModal(target),
    toast: msg => toast(msg),
    onCopyText: (text, msg) => copyTextWithFallback(text, msg),
    getOrigin: () => resolveSiteOrigin(location),
    onTrackOpen: () => trackEvent('guide_open'),
    onTrackCopy: () => trackEvent('guide_copy'),
    onOpenGuide: guideId => {
      const next = new URL('/guides', location.origin);
      next.searchParams.set('id', guideId);
      if (next.href !== location.href) history.pushState(null, '', next);
    },
    onCloseGuide: () => {
      const cleanPath = location.pathname.replace(/\/+$/, '');
      if (cleanPath === '/guides' && new URLSearchParams(location.search).get('id')) {
        history.pushState(null, '', '/guides');
      }
    },
    onOpenSpeakScenario: async scenarioId => {
      await tab('dutch', { updateUrl: false });
      history.pushState(null, '', '/speak');
      dutchView?.openSpeakScenario?.(scenarioId);
    },
    onOpenPolicyVote: async () => {
      await tab('dutch', { updateUrl: false });
      history.pushState(null, '', '/2027?focus=vote');
      dutchView?.openView?.('news', { silent: true });
      dutchView?.openPolicy2027?.({ focus: 'vote' });
    },
    onOpenHelpDraft: prefill => {
      openEventForm(null, prefill);
    },
  });
  return guidesView;
}

async function openGuidesSection(guideId = '', { updateUrl = true } = {}) {
  state.buddyMode = 'guides';
  state.helpDirection = '';
  syncDiscoveryControls();
  await tab('events', { updateUrl: false });
  const view = ensureGuidesView();
  view?.show();
  if (guideId) {
    view?.openGuide(guideId, { updateUrl });
  } else if (updateUrl) {
    const next = new URL('/guides', location.origin);
    if (next.href !== location.href) history.pushState(null, '', next);
  }
}

let dialogResolver = null, dialogHasInput = false;

function showModal(id) {
  modalFocus.set(id, document.activeElement);
  $(id).hidden = false;
  $(id).style.zIndex = ++modalLayer;
  document.body.style.overflow = 'hidden';
  $(id).querySelector('input:not([hidden]),textarea:not([hidden]),select:not([hidden]),button:not(.modal-x)')?.focus();
}

function hideModal(id, { updateUrl = true } = {}) {
  const modal = $(id);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = document.querySelector('.overlay:not([hidden])') ? 'hidden' : '';
  modalFocus.get(id)?.focus?.();
  if (id === 'loginModal') {
    resumeAfterLogin = null;
    if (cancelAfterLogin) { const cancel = cancelAfterLogin; cancelAfterLogin = null; cancel(); }
  }
  if (id === 'createEventBox') state.editingEventId = null;
  if (id === 'actionDialogModal' && dialogResolver) {
    const resolve = dialogResolver;
    dialogResolver = null;
    resolve(dialogHasInput ? null : false);
  }
  if (id === 'detailModal' && updateUrl && new URL(location.href).searchParams.has('item')) {
    if (history.state?.listingModal) history.back();
    else {
      const url = new URL('/market', location.origin);
      history.replaceState(null, '', url);
    }
  }
  if ((id === 'privacyModal' || id === 'termsModal') && updateUrl) {
    const clean = location.pathname.replace(/\/+$/, '');
    if (clean === '/privacy' || clean === '/terms') {
      history.replaceState(null, '', tabPath(state.activeTab || 'dutch'));
    }
  }
}

function askDialog({
  title = '请确认',
  message = '',
  confirmText = '确认',
  cancelText = '取消',
  danger = false,
  inputLabel = '',
  inputPlaceholder = '',
  inputValue = '',
} = {}) {
  if (dialogResolver) {
    const prev = dialogResolver;
    dialogResolver = null;
    prev(dialogHasInput ? null : false);
  }
  dialogHasInput = Boolean(inputLabel);
  $('dialogHeading').textContent = title;
  $('dialogMessage').textContent = message;
  $('dialogConfirmBtn').textContent = confirmText;
  $('dialogCancelBtn').textContent = cancelText;
  $('dialogConfirmBtn').classList.toggle('danger-solid', Boolean(danger));
  $('dialogInputWrap').hidden = !dialogHasInput;
  if (dialogHasInput) {
    $('dialogInputLabel').textContent = inputLabel;
    $('dialogInput').placeholder = inputPlaceholder;
    $('dialogInput').value = inputValue;
  } else {
    $('dialogInput').value = '';
  }
  return new Promise(resolve => {
    dialogResolver = resolve;
    showModal('actionDialogModal');
    if (dialogHasInput) $('dialogInput').focus();
    else $('dialogConfirmBtn').focus();
  });
}

$('dialogCancelBtn').addEventListener('click', () => hideModal('actionDialogModal'));
$('dialogForm').addEventListener('submit', e => {
  e.preventDefault();
  const resolve = dialogResolver;
  const val = dialogHasInput ? $('dialogInput').value : true;
  dialogResolver = null;
  hideModal('actionDialogModal');
  resolve?.(val);
});

function renderSkeletonEvents() {
  return `<div class="skeleton-card" aria-hidden="true"><div class="skeleton-line short"></div><div class="skeleton-line tall"></div><div class="skeleton-line medium"></div><div class="skeleton-line short"></div></div>
    <div class="skeleton-card" aria-hidden="true"><div class="skeleton-line short"></div><div class="skeleton-line tall"></div><div class="skeleton-line medium"></div><div class="skeleton-line short"></div></div>`;
}

function renderSkeletonMarket() {
  return Array.from({ length: 4 }, () => `<div class="skeleton-card" aria-hidden="true"><div class="skeleton-photo"></div><div class="skeleton-line short"></div><div class="skeleton-line medium"></div></div>`).join('');
}

function updateUnreadBadges(count) {
  state.unreadCount = Math.max(0, Number(count) || 0);
  const navBadge = $('mineTabBadge');
  const inboxBadge = $('inboxCountBadge');
  if (navBadge) {
    navBadge.hidden = !token() || state.unreadCount === 0;
    navBadge.textContent = state.unreadCount > 99 ? '99+' : String(state.unreadCount);
  }
  if (inboxBadge) {
    inboxBadge.hidden = state.unreadCount === 0;
    inboxBadge.textContent = String(state.unreadCount);
  }
}

async function refreshUnreadBadge() {
  if (!token()) { updateUnreadBadges(0); return; }
  try {
    const res = await api('unread');
    updateUnreadBadges(res.unreadCount);
  } catch {}
}

function updateWeChatBanner() {
  const banner = $('wechatDraftBanner');
  if (!banner) return;
  if (!isWeChat) { banner.hidden = true; return; }
  banner.hidden = false;
  const btn = $('wechatCloudSaveBtn');
  if (token()) {
    banner.querySelector('span').textContent = '当前在微信内置浏览器中打开：已开启登录账号云端草稿备份，换系统浏览器登录同一邮箱即可继续编辑。';
    if (btn) btn.hidden = true;
  } else {
    banner.querySelector('span').textContent = '微信内置浏览器缓存易被系统回收。建议先登录邮箱开启云端备份，或点右上角「⋯」在系统浏览器打开编辑。';
    if (btn) btn.hidden = false;
  }
}

async function tab(name, { updateUrl = true } = {}) {
  if (!SITE_TABS.includes(name)) return;
  if (name !== 'dutch') dutchView?.pauseMedia();
  if (name !== 'events') guidesView?.closeGuide?.({ updateUrl: false });
  state.activeTab = name;
  document.title = siteTitle;
  const navTab = name === 'sell' ? 'market' : name;
  for (const button of document.querySelectorAll('.tabs .tab')) {
    const selected = button.dataset.tab === navTab;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === `panel-${name}`));
  document.body.classList.toggle('is-mine-guest', name === 'mine' && !token());
  document.body.classList.toggle('is-dialog-page', name === 'dutch' && dutchView?.getView?.() === 'dialog');
  if (name === 'sell') updateWeChatBanner();
  if (updateUrl) {
    activeActivity = '';
    const url = name === 'events' ? discoveryUrl() : new URL(tabPath(name), location.origin);
    if (name === 'market' && state.marketCity && state.marketCity !== 'all') {
      url.searchParams.set('city', state.marketCity);
    }
    if (url.href !== location.href) history.pushState(null, '', url);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'market') await loadListings();
  if (name === 'events') {
    if (state.buddyMode === 'guides') loadEvents();
    else await loadEvents();
  }
  if (name === 'mine') await loadMine();
  if (name === 'dutch') {
    try {
      if (!dutchView) {
        dutchLoading ??= import('./dutch.js').then(({ mountDutch }) => {
          dutchView = mountDutch($('dutchApp'), {
            isSignedIn: () => Boolean(token()),
            requestLogin: resume => requireAuth(resume),
            requireAuth: resume => requireAuth(resume),
            onReport: target => openReportModal(target),
            toast: msg => toast(msg),
            onFeedbackQuestion: q => {
              $('feedbackCategory').value = '问题反馈';
              $('feedbackContent').value = `[A2题库 ${q.id}${q.subject ? ` · ${q.subject}` : ''}] 题干：${String(q.prompt || '').slice(0, 60)}\n问题描述：`;
              $('feedbackContact').value = localStorage.getItem('hebao_email') || '';
              showModal('feedbackModal');
              $('feedbackContent').focus();
            },
            onPulseCompleted: () => trackEvent('daily_pulse'),
            onSuggestPhrase: () => {
              $('feedbackCategory').value = '功能建议';
              $('feedbackContent').value = '[每日荷兰通投稿] 我在荷兰常听到的地道表达/冷知识：\n';
              $('feedbackContact').value = localStorage.getItem('hebao_email') || '';
              showModal('feedbackModal');
              $('feedbackContent').focus();
            },
            onOpenStudyBuddy: subj => {
              const label = subj === 'write' ? '写作互评' : '口语对练';
              tab('events').then(() => openEventForm(null, {
                mode: 'online',
                scheduleType: 'flexible',
                category: '荷语学习',
                title: `DUO A2 ${label} 15 分钟线上互练搭子`,
                scheduleNote: '晚间 20:00 后或周末（可商量）',
                place: '微信语音 / Zoom',
                capacity: 2,
                tags: ['荷语A2', '长期搭子', '新手友好'],
              }));
            },
            loadCloudProgress: async () => (await api('studyProgress')).progress,
            saveCloudProgress: async payload => api('saveStudyProgress', 'POST', payload),
            loadDailyNews: async () => {
              const editions = (await api('dailyNews', 'GET', null, false)).editions || [];
              const first = editions[0]?.items?.[0];
              if (first?.titleZh && $('eventsNewsHeadline')) {
                $('eventsNewsHeadline').textContent = `今日精读：${first.titleZh}`;
              }
              return editions;
            },
            onPractice: () => trackEvent('a2_practice'),
            onNewsRead: () => trackEvent('news_read'),
            onProgressChange: () => renderMineStudySummary(),
            onCopyText: (text, msg) => copyTextWithFallback(text, msg),
            onViewChange: (v, newsMode) => {
              if (state.activeTab !== 'dutch' || activeActivity) return;
              if (v === 'news' && newsMode === 'city') return;
              let nextUrl;
              if (v === 'news') {
                nextUrl = newsMode === 'vocab' ? new URL('/news?view=vocab', location.origin) : new URL('/', location.origin);
              } else if (v === 'rights') {
                nextUrl = new URL('/rights', location.origin);
              } else if (v === 'dialog') {
                nextUrl = new URL('/speak', location.origin);
              } else if (['prepare', 'today', 'exam'].includes(v)) {
                nextUrl = new URL(`/dutch-a2?view=${v}`, location.origin);
              }
              if (nextUrl && nextUrl.href !== location.href) {
                history.pushState({ dutchView: v }, '', nextUrl);
              }
            },
            onDialogActive: active => {
              document.body.classList.toggle('is-dialog-page', Boolean(active) && state.activeTab === 'dutch');
            },
            onNewsModeChange: mode => {
              const showCity = mode === 'city';
              if ($('cityInfoSection')) $('cityInfoSection').hidden = !showCity;
              if (!showCity && activeActivity) {
                activeActivity = '';
                if ($('dutchBrowse')) $('dutchBrowse').hidden = false;
                if ($('officialActivity')) $('officialActivity').hidden = true;
              }
              if (showCity) {
                if (!activeActivity) {
                  const url = discoveryUrl({ city: cityFeedCity, period: cityFeedPeriod, source: 'city' });
                  if (url.href !== location.href) history.replaceState(history.state, '', url);
                }
                syncCityFeedControls();
                renderCityEvents();
                if (!feedReady) loadCityFeed();
              } else if (dutchView && state.activeTab === 'dutch') {
                const curView = new URLSearchParams(location.search).get('view');
                if (mode === 'vocab' && curView !== 'vocab') {
                  history.pushState({ dutchView: 'vocab' }, '', '/news?view=vocab');
                } else if (mode === 'feed' && (curView === 'city' || curView === 'vocab')) {
                  history.replaceState(history.state, '', '/');
                }
              }
            },
            onSharePoster: async spec => {
              try {
                const { canvas } = await createStudyPoster(spec);
                trackEvent('study_poster');
                $('posterHeading').textContent = '荷兰语学习打卡图';
                $('eventShareText').value = spec.shareCopy || '';
                $('eventShareText').hidden = true;
                $('copyEventShare').textContent = '复制打卡文案';
                $('copyEventShare').hidden = !spec.shareCopy;
                await presentPosterModal(canvas, {
                  fileName: spec.fileName || '荷包-荷兰语打卡图.jpg',
                  altText: spec.title || '荷兰语学习打卡图',
                  isListingPoster: false,
                  hintText: '可保存图片或复制文字，记录你的荷语学习进度。',
                });
              } catch (error) {
                toast(error?.message || '打卡图生成失败，请重试');
              }
            },
            getNickname: () => localStorage.getItem('hebao_nickname') || '',
            onTavernCreate: () => trackEvent('tavern_create'),
            onTavernStart: () => trackEvent('tavern_start'),
            onShareTavernPoster: async spec => {
              try {
                const { canvas } = await createTavernPoster(spec);
                trackEvent('tavern_poster');
                const isResult = spec.mode === 'result';
                $('posterHeading').textContent = isResult ? '运河骗子酒馆战报海报' : '运河骗子酒馆开房邀请海报';
                $('eventShareText').value = spec.shareCopy || '';
                $('eventShareText').hidden = true;
                $('copyEventShare').textContent = isResult ? '复制战报发群' : '复制邀请链接';
                $('copyEventShare').hidden = !spec.shareCopy;
                await presentPosterModal(canvas, {
                  fileName: isResult ? `荷包-骗子酒馆战报-${spec.code}.jpg` : `荷包-骗子酒馆开房-${spec.code}.jpg`,
                  altText: isResult ? '运河骗子酒馆战报海报与进房二维码' : `运河骗子酒馆房间 ${spec.code} 邀请海报`,
                  isListingPoster: false,
                  shareTitle: isResult
                    ? `👑 ${spec.winnerName} 拿下《运河骗子酒馆》赌神！· 荷包`
                    : `🃏 邀你进《运河骗子酒馆》房间 ${spec.code} 开打！· 荷包`,
                  hintText: isResult
                    ? '保存战报海报甩进微信群，好友扫码即可进房开下一局！'
                    : '保存海报发进微信群，好友长按识别二维码 3 秒入座开打！',
                });
              } catch (error) {
                toast(error?.message || '海报生成失败，请重试');
              }
            },
            onPolicyOpen: () => trackEvent('policy_open'),
            onPolicySubmit: () => trackEvent('policy_submit'),
            onVoteReminder: subscribed => { if (subscribed) trackEvent('vote_reminder'); },
            onOpenGuides: id => openGuidesSection(id),
            onOpenEvents: async mode => {
              state.buddyMode = mode || 'all';
              syncDiscoveryControls();
              await tab('events');
            },
            getOrigin: () => resolveSiteOrigin(location),
            onSharePolicyPoster: async spec => {
              try {
                const { canvas } = await createPolicy2027Poster(spec);
                trackEvent('policy_poster');
                $('posterHeading').textContent = '2027 荷兰新规分享图';
                $('eventShareText').value = spec.shareCopy || '';
                $('eventShareText').hidden = true;
                $('copyEventShare').textContent = '复制分享文案';
                $('copyEventShare').hidden = !spec.shareCopy;
                await presentPosterModal(canvas, {
                  fileName: '荷包-2027荷兰新规清单.jpg',
                  altText: '2027 荷兰新规清单与匿名统计分享图',
                  isListingPoster: false,
                  shareTitle: '2027 荷兰新规清单与 3.17 投票提醒 · 荷包',
                  hintText: '不含具体收入，保存图片或复制文字即可转发到群里。',
                });
              } catch (error) {
                toast(error?.message || '分享图生成失败，请重试');
              }
            },
            gradeWriting: async payload => {
              if (!(await ensureAuth())) return null;
              const resp = await fetch('/api/delft-ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
                body: JSON.stringify({ mode: 'a2_write', ...payload }),
              });
              const data = await resp.json().catch(() => ({}));
              if (resp.status === 401) {
                ['hebao_token', 'hebao_logged_in', 'hebao_email'].forEach(k => localStorage.removeItem(k));
                refreshLoginUI();
                throw new Error('登录已过期，请重新登录后使用 AI 批改');
              }
              if (!resp.ok || !data.grade) throw new Error(data.error || 'AI 批改暂时不可用，可先对照范文自查');
              trackEvent('a2_ai_grade');
              return data.grade;
            },
            roleplayTurn: async payload => {
              if (!(await ensureAuth())) return null;
              const resp = await fetch('/api/delft-ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
                body: JSON.stringify({ mode: 'dutch_roleplay', ...payload }),
              });
              const data = await resp.json().catch(() => ({}));
              if (resp.status === 401) {
                ['hebao_token', 'hebao_logged_in', 'hebao_email'].forEach(k => localStorage.removeItem(k));
                refreshLoginUI();
                throw new Error('登录已过期，请重新登录后继续情景对话');
              }
              if (!resp.ok || !data.turn) throw new Error(data.error || 'AI 对话暂时不可用，请稍后重试');
              trackEvent('dutch_roleplay');
              return data.turn;
            },
          });
        });
        await dutchLoading;
      } else {
        dutchView.syncCloud?.();
      }
      if (!feedReady) loadCityFeed();
      else renderCityEvents();
    } catch {
      dutchLoading = null;
      $('dutchApp').innerHTML = '<div class="empty-state error-state"><p>内容暂未载入，请刷新页面重试。</p><a href="https://www.inburgeren.nl/examen-doen/oefenen.jsp" target="_blank" rel="noopener noreferrer">先做 DUO 官方练习 ↗</a></div>';
    }
  }
}

document.addEventListener('click', e => {
  const brand = e.target.closest('[data-brand-home]');
  if (brand && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    tab('dutch').then(() => dutchView?.openView?.('news'));
    return;
  }
  const nav = e.target.closest('[data-tab]');
  if (nav) tab(nav.dataset.tab);
  const close = e.target.closest('[data-close]');
  if (close) hideModal(close.dataset.close);
  const legal = e.target.closest('[data-open-legal]');
  if (legal) {
    const kind = legal.dataset.openLegal;
    showModal(kind === 'privacy' ? 'privacyModal' : 'termsModal');
  }
  const invite = e.target.closest('[data-create-event]');
  if (invite) openEventForm(null, meetupIdeas[invite.dataset.createEvent]);
  if (e.target.closest('[data-retry-events]')) loadEvents();
  if (e.target.closest('[data-retry-market]')) loadListings();
  if (e.target.closest('[data-clear-market]')) {
    $('marketSearch').value = '';
    state.marketCity = 'all';
    state.priceFilter = '';
    $('marketCity').value = 'all';
    syncQuickFiltersUI();
    updateMarketHeading();
    $('marketCategories').querySelector('[data-category=""]').click();
  }
  if (e.target.classList.contains('overlay')) hideModal(e.target.id);
});

document.addEventListener('keydown', e => {
  const top = [...document.querySelectorAll('.overlay:not([hidden])')].sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
  if (!top) return;
  if (e.key === 'Escape') { hideModal(top.id); return; }
  if (top.id === 'photoLightboxModal' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    stepLightbox(e.key === 'ArrowRight' ? 1 : -1);
    return;
  }
  if (e.key === 'Tab') {
    const items = [...top.querySelectorAll('button,input,textarea,select,a[href],summary')].filter(el => !el.disabled && el.getClientRects().length);
    const first = items[0], last = items.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  }
});

// ---- User sign-in (compatible with existing email OTP and JWT). ----
function readStudyOverview() {
  if (dutchView?.getSummary) return dutchView.getSummary();
  try {
    const raw = JSON.parse(localStorage.getItem('hebao_a2_prep_v1') || 'null') || {};
    const newsRead = Array.isArray(raw.newsRead) ? raw.newsRead.length : 0;
    const newsWords = Array.isArray(raw.newsWords) ? raw.newsWords.length : 0;
    const savedWords = Array.isArray(raw.savedWords) ? raw.savedWords.length : 0;
    const drillsDone = raw.drills ? Object.keys(raw.drills).length : 0;
    const mistakesCount = raw.mistakes ? Object.values(raw.mistakes).filter(m => m && !m.resolved).length : 0;
    return { newsRead, newsWords, savedWords, drillsDone, drillsTotal: 15, mocksDone: 0, mocksTotal: 10, mistakesCount };
  } catch {
    return { newsRead: 0, newsWords: 0, savedWords: 0, drillsDone: 0, drillsTotal: 15, mocksDone: 0, mocksTotal: 10, mistakesCount: 0 };
  }
}

function renderMineStudySummary() {
  const box = $('myStudySummary');
  if (!box) return;
  if (!token()) { box.hidden = true; box.innerHTML = ''; return; }
  const s = readStudyOverview();
  const vocabTotal = (s.newsWords || 0) + (s.savedWords || 0);
  box.hidden = false;
  box.innerHTML = `<div class="mine-study-head">
      <strong>荷语学习同步</strong>
      <button type="button" class="text-btn" data-mine-jump="a2">去备考 →</button>
    </div>
    <div class="mine-study-stats">
      <button type="button" class="mine-stat-tile" data-mine-jump="news"><strong>${s.newsRead || 0}</strong><span>已读简报</span></button>
      <button type="button" class="mine-stat-tile" data-mine-jump="vocab"><strong>${vocabTotal}</strong><span>收藏生词</span></button>
      <button type="button" class="mine-stat-tile" data-mine-jump="a2"><strong>${s.drillsDone || 0}/${s.drillsTotal || 15}</strong><span>A2 专项</span></button>
      <button type="button" class="mine-stat-tile ${s.mistakesCount ? 'has-warn' : ''}" data-mine-jump="a2"><strong>${s.mistakesCount || 0}</strong><span>待攻错题</span></button>
    </div>`;
}

$('myStudySummary')?.addEventListener('click', e => {
  const jump = e.target.closest('[data-mine-jump]')?.dataset.mineJump;
  if (!jump) return;
  tab('dutch', { updateUrl: false }).then(() => dutchView?.openView?.(jump));
});

function refreshLoginUI() {
  const signedIn = Boolean(token());
  const email = localStorage.getItem('hebao_email') || '';
  const shortLabel = nickname() || (email ? email.split('@')[0] : '已登录');
  const triggerBtn = $('loginTrigger');
  triggerBtn.classList.toggle('signed-in', signedIn);
  triggerBtn.textContent = signedIn ? shortLabel : '登录';
  document.body.classList.toggle('is-mine-guest', state.activeTab === 'mine' && !signedIn);
  const profile = $('profileArea');
  profile.classList.toggle('signed-in', signedIn);
  $('mineSwitch').hidden = !signedIn;
  $('accountDataBox').hidden = !signedIn;
  renderMineStudySummary();
  updateWeChatBanner();
  if (!signedIn) updateUnreadBadges(0);
  if (signedIn) {
    const emailHint = email ? `（${esc(email)}）` : '';
    const displayNick = state.profile.nickname || nickname() || '你好';
    const cityLabel = state.profile.homeCity ? (profileCityNames[state.profile.homeCity] || state.profile.homeCity) : '';
    const dealBadge = state.profile.dealCount > 0 ? `<span class="pill news-read-pill">✓ 已成交 ${state.profile.dealCount} 单</span>` : '';
    const initial = esc((displayNick || email || '荷').trim().charAt(0).toUpperCase());
    profile.innerHTML = `<span class="profile-avatar" aria-hidden="true">${initial}</span>
      <div class="profile-meta">
        <p><strong>${esc(displayNick)}</strong>${cityLabel ? ` <span class="pill gray">${esc(cityLabel)}</span>` : ''} ${dealBadge}</p>
        ${emailHint ? `<small class="hint">${emailHint.slice(1, -1)}</small>` : ''}
      </div>
      <div class="profile-actions">
        <button id="editProfileBtn" class="outline-btn" type="button">编辑名片</button>
        <button id="logout" class="text-btn" type="button">退出登录</button>
      </div>`;
  } else {
    profile.innerHTML = `<img class="profile-art" src="/delft/mine-hello.webp?v=20261128e" alt="" width="760" height="680" loading="lazy" /><div class="profile-copy"><h2>一个账号，管好在荷日常</h2><p>邮箱验证码免密登录，无需记密码</p><ul class="profile-perks"><li><strong>荷语同步</strong>新闻生词、A2 进度与错题云备份</li><li><strong>找搭子</strong>解锁线上房间 / 同城联络与留言</li><li><strong>闲置管理</strong>实时改价、标已售与生成海报</li><li><strong>私信提醒</strong>买家咨询即时邮件直达</li></ul><button id="mineLogin" class="primary-btn" type="button">邮箱验证码登录</button></div>`;
  }
  const trigger = $('mineLogin');
  if (trigger) trigger.onclick = openLogin;
  $('editProfileBtn')?.addEventListener('click', () => {
    $('profileNickname').value = state.profile.nickname || nickname() || '';
    $('profileHomeCity').value = state.profile.homeCity || '';
    showModal('profileModal');
    $('profileNickname').focus();
  });
  $('logout')?.addEventListener('click', async () => {
    if (state.saving) { toast('正在保存商品，请稍后退出'); return; }
    if (state.photos.length && state.dirty) {
      const ok = await askDialog({
        title: '退出登录？',
        message: '当前有未发布的闲置草稿，退出登录会清除本机草稿。',
        confirmText: '退出登录',
        danger: true,
      });
      if (!ok) return;
    }
    ['hebao_token', 'hebao_logged_in', 'hebao_email', HOME_CITY_KEY].forEach(k => localStorage.removeItem(k));
    state.profile = { nickname: '', homeCity: '', dealCount: 0 };
    resetDraft();
    refreshLoginUI();
    dutchView?.syncCloud?.();
    loadMine();
    toast('已退出登录');
  });
}

$('profileForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  if (!requireAuth()) return;
  const btn = $('saveProfileBtn');
  setBusy(btn, true, '保存中…');
  try {
    const nick = $('profileNickname').value.trim();
    const homeCity = $('profileHomeCity').value;
    const res = await api('updateProfile', 'POST', { nickname: nick, homeCity });
    if (res.profile) {
      state.profile = {
        nickname: res.profile.nickname || '',
        homeCity: res.profile.homeCity || '',
        dealCount: Number(res.profile.dealCount || 0),
      };
      if (state.profile.nickname) localStorage.setItem('delft_nickname', state.profile.nickname);
      localStorage.setItem(HOME_CITY_KEY, state.profile.homeCity);
      if (state.profile.homeCity && state.profile.homeCity !== 'other') nlStatusBar.setCity(state.profile.homeCity);
    }
    hideModal('profileModal');
    refreshLoginUI();
    toast('社区名片已更新');
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(btn, false);
  }
});

const nlStatusBar = mountNlStatusBar({
  topbarEl: $('siteTopbar'),
  pillEl: $('nlLivePill'),
  fxEl: $('nlFxText'),
  wxEl: $('nlWxText'),
  popoverEl: $('nlLivePopover'),
  getPreferredCity: () => state.profile.homeCity || '',
});

initPwa({
  mineCardEl: $('pwaInstallCard'),
  footerBtnEl: $('footerInstallBtn'),
  toast,
});

function syncLoginButtonPriority(codeReady = false) {
  const sendBtn = $('sendCode');
  const verifyBtn = $('verifyCode');
  if (!sendBtn || !verifyBtn) return;
  const ready = codeReady || /^\d{6}$/.test(($('authCode')?.value || '').trim());
  sendBtn.classList.toggle('primary-btn', !ready);
  sendBtn.classList.toggle('outline-btn', ready);
  verifyBtn.classList.toggle('primary-btn', ready);
  verifyBtn.classList.toggle('outline-btn', !ready);
}

$('authCode')?.addEventListener('input', () => syncLoginButtonPriority());

function openLogin() {
  if (cancelAfterLogin) { const prev = cancelAfterLogin; cancelAfterLogin = null; prev(); }
  resumeAfterLogin = null;
  syncLoginButtonPriority(false);
  showModal('loginModal');
  $('authEmail').focus();
}
$('loginTrigger').addEventListener('click', () => token() ? tab('mine') : openLogin());
$('wechatCloudSaveBtn')?.addEventListener('click', () => requireAuth(() => { syncCloudDraft(); toast('已登录，草稿将自动云端备份'); }));

let codeCountdown;
$('sendCode').addEventListener('click', async () => {
  const email = $('authEmail').value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('请输入正确的邮箱地址'); return; }
  const button = $('sendCode');
  setBusy(button, true, '发送中…');
  let sent = false;
  trackEvent('auth_request');
  try {
    const r = await fetch('/api/send-auth-email', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email })
    });
    const data = await r.json();
    if (!r.ok || !data.success) throw new Error(data.error || '发送失败');
    sent = true;
    $('authStatus').textContent = '验证码已发送！若 1 分钟内未收到，请检查垃圾邮件/广告邮件箱。';
    syncLoginButtonPriority(true);
    $('authCode').focus();
  } catch (error) {
    $('authStatus').textContent = error.message;
  } finally {
    setBusy(button, false);
  }
  if (sent) {
    let seconds = 60;
    button.disabled = true;
    button.textContent = `${seconds} 秒后重发`;
    clearInterval(codeCountdown);
    codeCountdown = setInterval(() => {
      seconds--;
      button.textContent = seconds ? `${seconds} 秒后重发` : '重新发送';
      button.disabled = seconds > 0;
      if (!seconds) clearInterval(codeCountdown);
    }, 1000);
  }
});

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('authEmail').value.trim().toLowerCase(), code = $('authCode').value.trim();
  if (!email || !/^[0-9]{6}$/.test(code)) { toast('请填写邮箱和 6 位数字验证码'); return; }
  const button = $('verifyCode');
  setBusy(button, true, '验证中…');
  try {
    let userId = localStorage.getItem('hebao_uuid');
    if (!userId) { userId = uuid(); localStorage.setItem('hebao_uuid', userId); }
    const r = await fetch('/api/verify-auth-code', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code, userId })
    });
    const data = await r.json();
    if (!r.ok || !data.success) throw new Error(data.error || '验证失败');
    localStorage.setItem('hebao_token', data.token);
    localStorage.setItem('hebao_logged_in', 'true');
    localStorage.setItem('hebao_uuid', data.userId);
    localStorage.setItem('hebao_email', email);
    trackEvent('auth_success');
    const resume = resumeAfterLogin;
    resumeAfterLogin = null;
    cancelAfterLogin = null;
    refreshLoginUI();
    refreshUnreadBadge();
    dutchView?.syncCloud?.();
    restoreOrSyncCloudDraft();
    hideModal('loginModal');
    toast('已成功登录');
    if (state.activeTab === 'mine') loadMine();
    if (state.activeTab === 'events') loadEvents();
    resume?.();
  } catch (error) {
    $('authStatus').textContent = error.message;
  } finally {
    setBusy(button, false);
  }
});

// ---- Image compression (memory-safe for 12 iPhone photos in mobile WebView) & listing draft ----
const draftFields = ['listingTitle', 'listingCity', 'sellerName', 'pickup', 'listingNote'];
let draftTimer, cloudDraftTimer, draftQueue = Promise.resolve(), draftRevision = 0;

const draftSnapshot = () => ({
  version: 1,
  photos: state.photos.map(item => ({ ...item, extraPhotos: (item.extraPhotos || []).map(p => ({ ...p })) })),
  fields: Object.fromEntries(draftFields.map(id => [id, $(id).value])),
  editingId: state.editingId,
  editVersion: state.editVersion,
  publishedId: state.publishedId,
  dirty: state.dirty,
  owner: token() ? localStorage.getItem('hebao_uuid') : null,
});

const cloudDraftPayload = () => ({
  version: 1,
  photos: state.photos.map(item => ({
    ...item,
    dataUrl: '',
    extraPhotos: (item.extraPhotos || []).filter(p => p.photo).map(p => ({ dataUrl: '', photo: p.photo })),
  })),
  fields: Object.fromEntries(draftFields.map(id => [id, $(id).value])),
  editingId: state.editingId,
  editVersion: state.editVersion,
  publishedId: state.publishedId,
  dirty: state.dirty,
});

function syncCloudDraft() {
  if (!token()) return;
  clearTimeout(cloudDraftTimer);
  cloudDraftTimer = setTimeout(() => {
    if (!token()) return;
    if (!state.photos.length && !state.editingId) {
      api('deleteCloudDraft', 'POST', {}).catch(() => {});
      return;
    }
    api('saveCloudDraft', 'POST', { draft: cloudDraftPayload() }).catch(() => {});
  }, 900);
}

async function restoreOrSyncCloudDraft() {
  if (!token()) return;
  if (state.photos.length) { syncCloudDraft(); return; }
  try {
    const res = await api('cloudDraft');
    const saved = res.draft;
    if (saved?.version === 1 && Array.isArray(saved.photos) && saved.photos.length) {
      state.photos = saved.photos.slice(0, 12).map(item => normalizeDraftItem({ ...item, dataUrl: '' }));
      state.editingId = saved.editingId || null;
      state.editVersion = saved.editVersion || null;
      state.publishedId = saved.publishedId || null;
      state.dirty = Boolean(saved.dirty);
      draftFields.forEach(id => { if (typeof saved.fields?.[id] === 'string') $(id).value = saved.fields[id]; });
      renderItems();
      renderDraftMode();
      $('draftStatus').textContent = '已恢复云端备份草稿';
    }
  } catch {}
}

function renderDraftMode() {
  $('editBanner').hidden = !state.editingId;
  $('btnPublish').textContent = state.editingId ? '保存修改' : '发布到集市';
  $('newDraft').hidden = !state.photos.length && !state.editingId;
  $('newDraft').textContent = state.editingId ? '退出编辑' : '清空草稿';
  const isPublishedClean = Boolean(state.publishedId && !state.dirty);
  const shareBox = $('wechatShareDisclosure');
  if (shareBox) {
    shareBox.open = isPublishedClean;
    $('shareDisclosureTag').textContent = isPublishedClean ? '二维码已绑定实时库存' : '可选 · 发布后解锁实时库存二维码';
    $('shareDisclosureHint').textContent = isPublishedClean
      ? '生成海报图片或复制文案发到微信群，群友扫码即可看实时在售与已售状态。'
      : '建议先点上方「发布到集市」：生成的海报二维码会自动指向实时在售状态。';
  }
  const availLabel = $('posterAvailableOnlyLabel');
  if (availLabel) {
    const total = state.photos.length;
    const avail = state.photos.filter(i => i.status === 'available').length;
    availLabel.textContent = total > 0 && avail < total
      ? `仅包含仍在售商品（当前 ${avail}/${total} 件在售，重发清仓海报更清爽）`
      : '仅包含仍在售商品（卖掉一半后重发清仓海报）';
  }
}

function persistDraft() {
  clearTimeout(draftTimer);
  const snapshot = draftSnapshot(), revision = draftRevision;
  draftQueue = draftQueue.catch(() => {}).then(() => writeDraft(snapshot)).then(() => {
    if (revision === draftRevision) $('draftStatus').textContent = state.dirty ? (token() ? '草稿已保存（含云端备份）' : '草稿已保存在本机') : '已保存到集市';
  }).catch(() => {
    if (revision === draftRevision) $('draftStatus').textContent = token() ? '本机存储受限，已备份文字草稿到云端' : '此浏览器无法保存照片草稿，建议直接发布';
  });
  syncCloudDraft();
  return draftQueue;
}

function markDraftChanged() {
  state.dirty = true;
  draftRevision++;
  $('shareResult').hidden = true;
  renderDraftMode();
  renderListPreview();
  $('draftStatus').textContent = '保存中…';
  $('sellValidation').hidden = true;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(persistDraft, 350);
}

function resetDraft() {
  clearTimeout(draftTimer);
  draftRevision++;
  state.photos = []; state.editingId = null; state.editVersion = null; state.publishedId = null; state.dirty = false;
  $('listingTitle').value = '';
  $('listingCity').value = cities[selectedCity] ? selectedCity : 'delft';
  $('sellerName').value = nickname();
  $('pickup').value = '';
  $('listingNote').value = '';
  $('shareResult').hidden = true;
  $('draftStatus').textContent = '草稿自动保存';
  renderItems(); renderDraftMode(); setSellStep(1);
  draftQueue = draftQueue.catch(() => {}).then(deleteDraft).catch(() => {});
  if (token()) api('deleteCloudDraft', 'POST', {}).catch(() => {});
}

$('newDraft').addEventListener('click', async () => {
  if (state.photos.length || state.editingId) {
    const ok = await askDialog({
      title: state.editingId ? '退出编辑并新建？' : '清空当前草稿？',
      message: state.editingId
        ? '退出编辑后将回到空白发布页（已发布的闲置清单本身不受影响）。'
        : '清空后当前未发布的照片与文字将被移除。',
      confirmText: state.editingId ? '退出编辑' : '清空草稿',
      danger: !state.editingId,
    });
    if (!ok) return;
  }
  resetDraft();
});

let sellStep = 1;
function setSellStep(step) {
  if (step === 2) {
    try { validateDraft(); }
    catch (error) {
      $('sellValidation').textContent = error.message;
      $('sellValidation').hidden = false;
      $('itemEditor').querySelector('[aria-invalid=true]')?.focus();
      return;
    }
  }
  sellStep = step;
  $('sellItemsPanel').hidden = step !== 1;
  $('sellSharePanel').hidden = step !== 2;
  for (const [id, active] of [['sellItemsStep', step === 1], ['sellShareStep', step === 2]]) {
    $(id).classList.toggle('active', active);
    $(id).setAttribute('aria-pressed', String(active));
  }
  $('sellValidation').hidden = true;
  if (step === 2) $('listingTitle').focus({ preventScroll: true });
}

$('sellItemsStep').addEventListener('click', () => setSellStep(1));
$('sellShareStep').addEventListener('click', () => setSellStep(2));
$('sellNext').addEventListener('click', () => { setSellStep(2); if (sellStep === 2) $('panel-sell').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('sellBack').addEventListener('click', () => setSellStep(1));
$('choosePhotos').addEventListener('click', () => $('photoInput').click());
window.addEventListener('pagehide', () => { if (state.photos.length) persistDraft(); });

function drawScaledJpeg(source, srcWidth, srcHeight, maxEdge, quality) {
  const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(srcWidth * scale));
  canvas.height = Math.max(1, Math.round(srcHeight * scale));
  try {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    // Release WebKit/WeChat GPU canvas memory immediately so 12 consecutive iPhone photos never OOM.
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function asJpeg(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        let dataUrl = drawScaledJpeg(bitmap, bitmap.width, bitmap.height, 1200, 0.75);
        if (dataUrl.length > 720000) dataUrl = drawScaledJpeg(bitmap, bitmap.width, bitmap.height, 960, 0.58);
        if (dataUrl.length > 1000000) dataUrl = drawScaledJpeg(bitmap, bitmap.width, bitmap.height, 800, 0.5);
        return dataUrl;
      } finally {
        bitmap.close?.();
      }
    } catch {}
  }
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        let dataUrl = drawScaledJpeg(img, img.naturalWidth, img.naturalHeight, 1200, 0.75);
        if (dataUrl.length > 720000) dataUrl = drawScaledJpeg(img, img.naturalWidth, img.naturalHeight, 960, 0.58);
        if (dataUrl.length > 1000000) dataUrl = drawScaledJpeg(img, img.naturalWidth, img.naturalHeight, 800, 0.5);
        resolve(dataUrl);
      } catch (e) { reject(e); }
      finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('无法读取图片（如为 HEIC 原图请在相册转为兼容格式）')); };
    img.src = url;
  });
}

$('photoInput').addEventListener('change', async e => {
  const files = [...e.target.files].filter(f => !f.type || f.type.startsWith('image/'));
  if (!files.length) return;
  if (files.length + state.photos.length > 12) { toast(`一次最多发布 12 件商品，还能再加 ${Math.max(0, 12 - state.photos.length)} 件`); e.target.value = ''; return; }
  $('btnPublish').disabled = true;
  $('choosePhotos').disabled = true;
  try {
    let failed = 0, lastError = '';
    for (let idx = 0; idx < files.length; idx++) {
      $('uploadLabel').textContent = `正在压缩照片 ${idx + 1} / ${files.length}…`;
      try {
        const dataUrl = await asJpeg(files[idx]);
        state.photos.push(normalizeDraftItem({ dataUrl }));
      } catch (error) { failed++; lastError = error.message; }
    }
    if (failed) toast(`${failed} 张照片无法读取：${lastError}`);
  } finally {
    e.target.value = '';
    $('choosePhotos').disabled = false;
    renderItems();
    markDraftChanged();
    $('btnPublish').disabled = false;
  }
});

let pendingExtraItemId = null;
$('extraPhotoInput')?.addEventListener('change', async e => {
  const targetId = pendingExtraItemId;
  pendingExtraItemId = null;
  const files = [...e.target.files].filter(f => !f.type || f.type.startsWith('image/'));
  e.target.value = '';
  if (!targetId || !files.length) return;
  const item = state.photos.find(i => i.id === targetId);
  if (!item) return;
  item.extraPhotos ||= [];
  const hasCover = Boolean(item.dataUrl || item.photo);
  const currentTotal = (hasCover ? 1 : 0) + item.extraPhotos.length;
  const slots = Math.max(0, 4 - currentTotal);
  if (!slots) { toast('每件商品最多 4 张照片（1 张封面 + 3 张细节图）'); return; }
  const picked = files.slice(0, slots);
  if (files.length > slots) toast(`每件商品最多 4 张照片，已自动选取前 ${slots} 张`);
  $('btnPublish').disabled = true;
  try {
    let failed = 0, lastError = '';
    for (const file of picked) {
      try {
        const dataUrl = await asJpeg(file);
        if (!item.dataUrl && !item.photo) {
          item.dataUrl = dataUrl;
          item.photo = '';
          item.uploadFailed = false;
        } else {
          item.extraPhotos.push({ dataUrl, photo: '', uploadFailed: false });
        }
      } catch (error) { failed++; lastError = error.message; }
    }
    if (failed) toast(`${failed} 张细节图无法读取：${lastError}`);
  } finally {
    renderItems();
    markDraftChanged();
    $('btnPublish').disabled = false;
  }
});

$('addManualItem').addEventListener('click', () => {
  if (state.photos.length >= 12) { toast('最多 12 件商品'); return; }
  state.photos.push(normalizeDraftItem({}));
  renderItems();
  markDraftChanged();
});

const EMPTY_BOX_SVG = '<svg class="box-fallback-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z"/><path d="M4 7l8 4 8-4M12 11v10"/></svg>';
const ADD_PHOTO_SVG = '<svg class="box-fallback-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3.5l1.5-2h6l1.5 2H20v12H4V7Z"/><circle cx="12" cy="13" r="3.2"/></svg>';

function renderItems() {
  const count = state.photos.length;
  const hasAnyPhoto = state.photos.some(p => Boolean(p.dataUrl || p.photo));
  $('photoCount').textContent = `${count} / 12 件`;
  $('photoTools').hidden = !count;
  if ($('btnAnalyze')) $('btnAnalyze').hidden = !hasAnyPhoto;
  $('sellNext').disabled = !count;
  $('sellShareStep').disabled = !count;
  $('uploadLabel').textContent = count ? '继续添加照片' : '添加商品照片';
  document.querySelector('.upload-card').classList.toggle('has-items', Boolean(count));
  $('itemEditor').innerHTML = state.photos.map((item, i) => {
    const extras = item.extraPhotos || [];
    const hasCover = Boolean(item.dataUrl || item.photo);
    const totalPhotos = (hasCover ? 1 : 0) + extras.length;
    const anyFailed = item.uploadFailed || extras.some(p => p.uploadFailed);
    return `<div class="item-card" data-id="${esc(item.id)}">
    ${hasCover ? `<img class="item-thumb" src="${esc(item.dataUrl || item.photo)}" alt="商品 ${i + 1}" />` : `<button type="button" class="item-thumb image-fallback item-thumb-add" data-add-extra="${esc(item.id)}" aria-label="给第 ${i + 1} 件商品添加照片">${ADD_PHOTO_SVG}<span>传图</span></button>`}
    <div class="item-fields">${anyFailed ? '<span class="upload-failed">有照片未上传成功，下次保存时会自动重试</span>' : ''}<div class="item-main-fields"><label>商品名称<input aria-label="第 ${i + 1} 件商品名称" data-field="name" maxlength="70" placeholder="例如：宜家台灯" value="${esc(item.name)}" /></label><label>价格 €<input aria-label="第 ${i + 1} 件商品价格" type="number" min="0" max="10000" step="0.01" data-field="price" value="${esc(item.price)}" placeholder="待议" /></label><button type="button" class="remove-btn" data-remove="${esc(item.id)}" aria-label="删除第 ${i + 1} 件商品" title="删除商品">×</button></div>
    <div class="item-extra-photos">${extras.map((p, idx) => `<div class="extra-thumb-wrap"><button type="button" class="extra-thumb-btn" data-promote-extra="${esc(item.id)}" data-extra-index="${idx}" title="点击设为封面图" aria-label="将第 ${idx + 2} 张图设为封面"><img src="${esc(p.dataUrl || p.photo)}" alt="细节图 ${idx + 1}" /></button><button type="button" class="extra-remove-btn" data-remove-extra="${esc(item.id)}" data-extra-index="${idx}" aria-label="删除细节图 ${idx + 1}" title="删除此图">×</button></div>`).join('')}${totalPhotos < 4 ? `<button type="button" class="add-extra-btn" data-add-extra="${esc(item.id)}">＋ ${hasCover ? `细节图 (${totalPhotos}/4)` : '添加照片'}</button>` : '<span class="hint">已满 4 张</span>'}</div>
    <details class="item-more"><summary>分类与成色<span>${esc(item.category || '其他')}${item.condition ? ' · 已填写成色' : ''}</span>${item.status !== 'available' ? ` <span class="pill gray">${statusNames[item.status] || ''}</span>` : ''}</summary><div class="field-grid"><label>分类<select data-field="category" aria-label="第 ${i + 1} 件商品分类">${itemCategories.map(c => `<option ${c === item.category ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label>成色或说明<input data-field="condition" aria-label="第 ${i + 1} 件商品成色" maxlength="140" value="${esc(item.condition)}" placeholder="例如：九成新，送车锁" /></label></div></details></div></div>`;
  }).join('');
  renderListPreview();
}

function renderListPreview() {
  const items = state.photos;
  const cityName = cities[$('listingCity')?.value] || 'Delft';
  $('listPreview').innerHTML = `<div class="preview-cover"><span>${esc($('sellerName').value.trim() || '我的')} · ${esc(cityName)}</span><h3>${esc($('listingTitle').value.trim() || autoTitle() || `${cityName} 闲置`)}</h3><p>${esc($('pickup').value.trim() || '自取区域待填写')}</p></div><div class="preview-items">${items.length ? items.slice(0, 4).map(item => `<div class="preview-item">${item.dataUrl || item.photo ? `<img src="${esc(item.dataUrl || item.photo)}" alt="" />` : `<span class="preview-placeholder" aria-hidden="true">${EMPTY_BOX_SVG}</span>`}<span>${esc(item.name || '待填写商品名')}<small>${item.status === 'available' ? '在售' : statusNames[item.status] || '在售'}${(item.extraPhotos?.length || 0) ? ` · ${(item.dataUrl || item.photo ? 1 : 0) + item.extraPhotos.length} 图` : ''}</small></span><strong>${item.price === '' || item.price == null ? '待议' : Number(item.price) === 0 ? '免费' : '€' + esc(Number(item.price))}</strong></div>`).join('') : '<div class="preview-empty"><svg viewBox="0 0 80 80" aria-hidden="true"><path d="m15 22 25-12 25 12v35L40 70 15 57Z M15 22l25 13 25-13 M40 35v35 M28 16l25 13v15"/></svg>添加商品后，这里实时预览你的闲置清单</div>'}${items.length > 4 ? `<p class="hint">还有 ${items.length - 4} 件 · 生成的海报将包含全部商品</p>` : ''}</div><div class="preview-signature"><strong>荷包 · ${esc(cityName)}</strong><span>扫码看实时库存状态</span></div>`;
}

$('itemEditor').addEventListener('input', e => {
  const card = e.target.closest('[data-id]'), field = e.target.dataset.field;
  if (!card || !field) return;
  const item = state.photos.find(i => i.id === card.dataset.id);
  if (item) { item[field] = e.target.value; e.target.removeAttribute('aria-invalid'); markDraftChanged(); }
});
$('itemEditor').addEventListener('click', e => {
  const addExtra = e.target.closest('[data-add-extra]');
  if (addExtra) {
    pendingExtraItemId = addExtra.dataset.addExtra;
    $('extraPhotoInput')?.click();
    return;
  }
  const removeExtra = e.target.closest('[data-remove-extra]');
  if (removeExtra) {
    const item = state.photos.find(i => i.id === removeExtra.dataset.removeExtra);
    const idx = Number(removeExtra.dataset.extraIndex);
    if (item && Array.isArray(item.extraPhotos) && idx >= 0 && idx < item.extraPhotos.length) {
      item.extraPhotos.splice(idx, 1);
      markDraftChanged();
      renderItems();
    }
    return;
  }
  const promoteExtra = e.target.closest('[data-promote-extra]');
  if (promoteExtra) {
    const item = state.photos.find(i => i.id === promoteExtra.dataset.promoteExtra);
    const idx = Number(promoteExtra.dataset.extraIndex);
    if (item && Array.isArray(item.extraPhotos) && idx >= 0 && idx < item.extraPhotos.length) {
      const picked = item.extraPhotos[idx];
      const prevCover = { dataUrl: item.dataUrl || '', photo: item.photo || '', uploadFailed: Boolean(item.uploadFailed) };
      item.dataUrl = picked.dataUrl || '';
      item.photo = picked.photo || '';
      item.uploadFailed = Boolean(picked.uploadFailed);
      if (prevCover.dataUrl || prevCover.photo) item.extraPhotos[idx] = prevCover;
      else item.extraPhotos.splice(idx, 1);
      markDraftChanged();
      renderItems();
      toast('已切换为商品封面图');
    }
    return;
  }
  const id = e.target.closest('[data-remove]')?.dataset.remove;
  if (!id) return;
  state.photos = state.photos.filter(i => i.id !== id);
  markDraftChanged();
  renderItems();
});
draftFields.forEach(id => {
  const el = $(id);
  el.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); markDraftChanged(); });
  el.addEventListener('change', e => { e.target.removeAttribute('aria-invalid'); markDraftChanged(); });
});

$('btnAnalyze').addEventListener('click', async () => {
  const photos = state.photos.filter(p => p.dataUrl && !p.name.trim());
  if (!photos.length) { toast('所有已传照片都已有名称；新增照片后可一键识别'); return; }
  if (!requireAuth(() => $('btnAnalyze').click())) return;
  const button = $('btnAnalyze');
  setBusy(button, true, 'AI 识别中…');
  $('btnPublish').disabled = true;
  try {
    // Batch in groups of 4 to stay well below Vercel's 4.5MB serverless body ceiling.
    for (let start = 0; start < photos.length; start += 4) {
      const batch = photos.slice(start, start + 4);
      button.textContent = `识别中 (${Math.min(start + batch.length, photos.length)}/${photos.length})…`;
      const resp = await fetch('/api/delft-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ photos: batch.map(x => x.dataUrl.split(',')[1]) }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.status === 401) {
        ['hebao_token', 'hebao_logged_in', 'hebao_email'].forEach(k => localStorage.removeItem(k));
        refreshLoginUI();
        throw new Error('登录已过期，请重新登录后使用 AI 识图');
      }
      if (!resp.ok) throw new Error(data.error || '识别暂时不可用，可继续手动填写');
      data.items?.forEach(result => {
        const item = batch[result.index];
        if (!item) return;
        if (!item.name.trim()) item.name = result.name;
        if (!item.condition) item.condition = result.condition;
      });
    }
    toast('已自动补全名称和成色，请核对价格');
  } catch (error) {
    toast(error.message);
  } finally {
    renderItems();
    markDraftChanged();
    setBusy(button, false);
    $('btnPublish').disabled = false;
  }
});

function validateDraft() {
  if (!state.photos.length) throw new Error('请先添加至少一件商品');
  let firstError = '';
  for (const [index, item] of state.photos.entries()) {
    const card = $('itemEditor').querySelector(`[data-id="${CSS.escape(item.id)}"]`);
    const missing = !item.name.trim();
    const invalid = item.price !== '' && item.price !== null && (!Number.isFinite(Number(item.price)) || Number(item.price) < 0 || Number(item.price) > 10000);
    card?.querySelector('[data-field="name"]')?.setAttribute('aria-invalid', String(missing));
    card?.querySelector('[data-field="price"]')?.setAttribute('aria-invalid', String(invalid));
    if (!firstError && missing) firstError = `第 ${index + 1} 件商品还没有填写名称`;
    if (!firstError && invalid) firstError = `第 ${index + 1} 件商品的价格须在 €0–10,000 之间`;
  }
  if (firstError) throw new Error(firstError);
}

function shareableItems() {
  const onlyAvail = Boolean($('posterAvailableOnly')?.checked);
  const list = onlyAvail ? state.photos.filter(i => i.status === 'available') : state.photos;
  if (!list.length) throw new Error('当前没有「在售」状态的商品，请取消勾选或调整商品状态');
  return list;
}

function listingCopy() {
  validateDraft();
  const items = shareableItems();
  const city = $('listingCity').value || 'delft';
  const cityName = cities[city] || 'Delft';
  const title = $('listingTitle').value.trim() || autoTitle() || `${cityName} 二手闲置`;
  const pickup = $('pickup').value.trim() || `${cityName}（具体地点私聊）`;
  const lines = [
    `📦 ${title}`,
    '',
    ...items.map(i => `• ${i.name} ${i.price === '' || i.price == null ? '价格私聊' : Number(i.price) === 0 ? '免费赠送' : `€${Number(i.price)}`}${i.status !== 'available' ? `【${statusNames[i.status]}】` : ''}${i.condition ? `｜${i.condition}` : ''}`),
    '',
    `📍 自取：${cityName} · ${pickup}`,
  ];
  const note = $('listingNote').value.trim();
  if (note) lines.push(`💬 ${note}`);
  if (state.publishedId && !state.dirty) {
    lines.push('', `🔗 实时在售状态与高清大图：${listingShareLink(state.publishedId)}`);
    lines.push('售出商品会在链接内实时标为「已售出」，可直接点链接询问或微信私聊。');
  } else {
    lines.push('欢迎私信确认商品状态与自取时间。');
  }
  return lines.join('\n');
}

async function copyTextWithFallback(value, okMsg) {
  try {
    await navigator.clipboard.writeText(value);
    toast(okMsg);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = value;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand?.('copy');
    area.remove();
    if (ok) { toast(okMsg); return true; }
    toast('浏览器限制自动复制，请手动长按选择复制');
    return false;
  }
}

$('btnCopy').addEventListener('click', () => {
  try { copyTextWithFallback(listingCopy(), '已复制分享文案，打开聊天窗口粘贴即可'); }
  catch (error) { toast(error.message); }
});
$('copyPosterCopy')?.addEventListener('click', () => {
  try { copyTextWithFallback(listingCopy(), '已复制配套文案，打开聊天窗口粘贴即可'); }
  catch (error) { toast(error.message); }
});

let posterUrl = '', posterFile, posterShareTitle = '荷包 · 分享海报';
function presentPosterModal(canvas, { fileName, altText, isListingPoster, hintText, shareTitle }) {
  posterShareTitle = shareTitle || '荷包 · 分享海报';
  // In WeChat WebView, data:image/jpeg guarantees native long-press "Save Image / Forward to Chat",
  // whereas blob: URLs and <a download> are frequently blocked by XWeb/WKWebView.
  if (isWeChat) {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.91);
    $('posterImage').src = dataUrl;
    $('posterImage').alt = altText;
    $('downloadPoster').hidden = true;
    $('sharePoster').hidden = true;
    $('copyPosterCopy').hidden = !isListingPoster;
    const hasCopyBtn = isListingPoster || !$('copyEventShare').hidden;
    $('posterHint').textContent = '长按上方海报即可保存或转发到微信群' + (hasCopyBtn ? '，也可点下方复制配套文案。' : '。');
    showModal('posterModal');
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) { reject(new Error('图片生成失败，请重试')); return; }
      if (posterUrl) URL.revokeObjectURL(posterUrl);
      posterUrl = URL.createObjectURL(blob);
      posterFile = new File([blob], fileName, { type: 'image/jpeg' });
      $('posterImage').src = posterUrl;
      $('posterImage').alt = altText;
      $('downloadPoster').href = posterUrl;
      $('downloadPoster').download = fileName;
      $('downloadPoster').hidden = false;
      $('copyPosterCopy').hidden = !isListingPoster;
      $('sharePoster').hidden = !navigator.canShare?.({ files: [posterFile] });
      $('posterHint').textContent = hintText;
      showModal('posterModal');
      resolve();
    }, 'image/jpeg', 0.92);
  });
}

$('btnPoster').addEventListener('click', async () => {
  const button = $('btnPoster');
  const city = $('listingCity').value || 'delft';
  const cityName = cities[city] || 'Delft';
  $('posterHeading').textContent = '闲置库存海报';
  $('eventShareText').hidden = true;
  $('copyEventShare').hidden = true;
  try {
    validateDraft();
    const selectedItems = shareableItems();
    setBusy(button, true, '海报生成中…');
    const draft = {
      city,
      title: $('listingTitle').value.trim(),
      pickup: $('pickup').value.trim(),
      seller: $('sellerName').value.trim(),
      items: selectedItems.map(item => ({ ...item })),
      publishedId: state.publishedId,
      dirty: state.dirty,
    };
    const { canvas, missingPhotos, destination } = await createPoster(draft);
    trackEvent('poster_generate');
    const hint = (missingPhotos ? `${missingPhotos} 张照片暂未载入，可关闭后重试。` : '下载图片即可分享，手机也可直接长按图片保存。') +
      (destination.published ? ' 海报二维码已绑定这份清单的实时库存状态。' : ' 提示：先点「发布到集市」再生成海报，二维码才能实时同步已售状态。');
    await presentPosterModal(canvas, {
      fileName: `荷包-${cityName}-闲置海报.jpg`,
      altText: '闲置分享海报',
      isListingPoster: true,
      hintText: hint,
    });
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(button, false);
  }
});

$('sharePoster').addEventListener('click', async () => {
  if (!posterFile) return;
  try { await navigator.share({ files: [posterFile], title: posterShareTitle }); }
  catch (error) { if (error.name !== 'AbortError') toast('当前环境不支持直接拉起分享，请长按图片或下载保存'); }
});

function autoTitle() {
  const named = state.photos.map(item => item.name.trim()).filter(Boolean);
  if (!named.length) return '';
  return named.length === 1 ? named[0].slice(0, 100) : `${named[0].slice(0, 60)} 等 ${named.length} 件闲置`;
}

class UploadError extends Error {
  constructor(message, { auth = false, status = 0 } = {}) { super(message); this.auth = auth; this.status = status; }
}

async function uploadPhoto(slot) {
  let resp;
  try {
    resp = await fetch('/api/delft-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ imageBase64: slot.dataUrl.split(',')[1] }),
    });
  } catch { throw new UploadError('网络连接中断'); }
  // Vercel timeouts / 413s return HTML, so never assume a JSON body.
  const data = await resp.json().catch(() => ({}));
  if (resp.status === 401) {
    ['hebao_token', 'hebao_logged_in', 'hebao_email'].forEach(k => localStorage.removeItem(k));
    refreshLoginUI();
    throw new UploadError('登录已过期，请重新登录后再发布', { auth: true, status: 401 });
  }
  if (!resp.ok || !data.url) {
    throw new UploadError(data.error || (resp.status === 413 ? '照片太大' : resp.status >= 500 ? '图片服务暂时不可用' : '图片上传失败'), { status: resp.status });
  }
  return data.url;
}

/** Uploads pending cover & detail photos (3 at a time). Returns the failures instead of aborting the whole publish. */
async function uploadPendingPhotos(onProgress) {
  const pending = [];
  for (const it of state.photos) {
    if (it.dataUrl && !it.photo) pending.push({ target: it, item: it });
    for (const extra of it.extraPhotos || []) {
      if (extra.dataUrl && !extra.photo) pending.push({ target: extra, item: it });
    }
  }
  const failures = [];
  let done = 0, cursor = 0;
  const worker = async () => {
    while (cursor < pending.length) {
      const slot = pending[cursor++];
      try { slot.target.photo = await uploadPhoto(slot.target); slot.target.uploadFailed = false; }
      catch (error) {
        if (error.auth) throw error;
        slot.target.uploadFailed = true;
        failures.push({ item: slot.item, error });
      }
      onProgress(++done, pending.length);
    }
  };
  if (pending.length) await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker));
  return failures;
}

$('btnPublish').addEventListener('click', async () => {
  if (state.saving) return;
  let controls = [];
  try {
    validateDraft();
    const city = $('listingCity').value || 'delft';
    if (!$('listingTitle').value.trim()) $('listingTitle').value = autoTitle();
    const seller = $('sellerName').value.trim(), pickup = $('pickup').value.trim(), title = $('listingTitle').value.trim();
    if (!seller || !pickup || !title) {
      const missing = !title ? 'listingTitle' : !seller ? 'sellerName' : 'pickup';
      $(missing).setAttribute('aria-invalid', 'true');
      $(missing).focus();
      toast(!seller ? '请填写昵称，方便买家称呼你' : !pickup ? '请填写自取区域（街区或地标即可）' : '请填写标题');
      return;
    }
    if (!requireAuth(() => $('btnPublish').click())) return;
    const button = $('btnPublish');
    setBusy(button, true, '发布中…');
    state.saving = true;
    controls = [...document.querySelectorAll('#panel-sell button,#panel-sell input,#panel-sell textarea,#panel-sell select')].map(el => ({ el, disabled: el.disabled }));
    controls.forEach(({ el }) => { el.disabled = true; });
    const failures = await uploadPendingPhotos((done, total) => { button.textContent = `上传照片 ${done}/${total}…`; });
    if (failures.length) {
      renderItems();
      const reason = failures[0].error.message;
      const proceed = await askDialog({
        title: `${failures.length} 张照片暂时未能上传`,
        message: `原因：${reason}。\n\n可以先发布商品文字信息（未成功的照片保存在草稿中，之后点「保存修改」会自动重传），或留在本页稍后重试。`,
        confirmText: '先不带失败照片发布',
        cancelText: '留在本页稍后再试',
      });
      if (!proceed) { toast('照片已保留在草稿中，稍后可再次点击发布'); return; }
    }
    button.textContent = '保存清单…';
    const items = state.photos.map(it => {
      const photos = [it.photo, ...(it.extraPhotos || []).map(p => p.photo)].filter(Boolean).slice(0, 4);
      return {
        id: it.id, name: it.name, price: it.price, condition: it.condition,
        category: it.category, photo: photos[0] || '', photos, status: it.status
      };
    });
    const published = await api(state.editingId ? 'updateListing' : 'createListing', 'POST', {
      city, seller, title, pickup, note: $('listingNote').value, items,
      ...(state.editingId ? { listingId: state.editingId, expectedUpdatedAt: state.editVersion } : {}),
    });
    const wasEditing = Boolean(state.editingId);
    state.publishedId = published.id;
    state.editingId = published.id;
    state.editVersion = published.updatedAt;
    // Keep failed photos marked dirty so the next save retries them.
    state.dirty = failures.length > 0;
    draftRevision++;
    await persistDraft();
    trackEvent('listing_publish');
    const shareLink = listingShareLink(published.id);
    const localHref = `/market?item=${encodeURIComponent(published.id)}`;
    $('shareResult').hidden = false;
    $('shareResult').innerHTML = `<strong>${wasEditing ? '修改已保存' : '已发布到集市！'}</strong>${failures.length ? `（${failures.length} 张照片未上传，可稍后再点「保存修改」重试）` : ''}<br>买家咨询会邮件通知你。现在可以直接点下方「生成微信海报」或「复制群文案」，二维码已绑定实时在售状态。<div class="result-actions"><a class="text-btn" href="${esc(localHref)}" target="_blank" rel="noopener">查看发布页 ↗</a><button type="button" class="text-btn" data-copy-share="${esc(shareLink)}">复制链接</button><button type="button" class="text-btn" data-tab="mine">去「我的」管理</button></div>`;
    localStorage.setItem('delft_nickname', seller);
    toast(wasEditing ? '修改已保存' : '发布成功！买家发消息会邮件通知你');
    if (state.activeTab === 'market' || state.listings.length) loadListings();
  } catch (error) {
    if (error.auth) { requireAuth(() => $('btnPublish').click()); }
    toast(error.message);
  } finally {
    controls.forEach(({ el, disabled }) => { el.disabled = disabled; });
    state.saving = false;
    setBusy($('btnPublish'), false);
    renderDraftMode();
  }
});
$('shareResult').addEventListener('click', e => {
  const link = e.target.closest('[data-copy-share]')?.dataset.copyShare;
  if (link) copyTextWithFallback(link, '链接已复制，发到微信会自动显示预览卡片');
});

// ---- Marketplace ----
let marketRequest = 0, searchTimer;
function updateMarketHeading() {
  const c = state.marketCity;
  $('marketHeading').textContent = !c || c === 'all'
    ? '在荷闲置'
    : c === 'zuid-holland'
      ? '南荷兰省闲置'
      : `${cities[c] || '在荷'} 闲置`;
}

$('marketCategories').innerHTML = ['', ...itemCategories].map(category =>
  `<button type="button" class="category-chip ${category ? '' : 'active'}" data-category="${category}" aria-pressed="${!category}">${category || '全部'}</button>`
).join('');

function syncQuickFiltersUI() {
  const badge = $('favCountBadge');
  if (badge) {
    badge.hidden = state.favorites.size === 0;
    badge.textContent = String(state.favorites.size);
  }
  $('marketQuickFilters')?.querySelectorAll('[data-price-filter]').forEach(el => {
    const active = el.dataset.priceFilter === state.priceFilter;
    el.classList.toggle('active', active);
    el.setAttribute('aria-pressed', String(active));
  });
}
syncQuickFiltersUI();

function toggleFavorite(key) {
  const existed = state.favorites.has(key);
  if (existed) state.favorites.delete(key);
  else state.favorites.add(key);
  saveFavorites(state.favorites);
  syncQuickFiltersUI();
  return !existed;
}

$('marketQuickFilters')?.addEventListener('click', e => {
  const button = e.target.closest('[data-price-filter]');
  if (!button) return;
  state.priceFilter = button.dataset.priceFilter;
  syncQuickFiltersUI();
  renderMarket();
});

$('marketCategories').addEventListener('click', e => {
  const button = e.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  $('marketCategories').querySelectorAll('button').forEach(el => {
    const active = el.dataset.category === state.category;
    el.classList.toggle('active', active);
    el.setAttribute('aria-pressed', String(active));
  });
  clearTimeout(searchTimer);
  loadListings();
});

$('marketCity').addEventListener('change', () => {
  state.marketCity = $('marketCity').value;
  rememberCity(state.marketCity);
  updateMarketHeading();
  const url = new URL('/market', location.origin);
  if (state.marketCity !== 'all') url.searchParams.set('city', state.marketCity);
  history.replaceState(null, '', url);
  loadListings();
});

async function loadListings() {
  const request = ++marketRequest;
  $('marketSummary').textContent = '正在同步在售库存…';
  $('marketGrid').setAttribute('aria-busy', 'true');
  if (!state.listings.length) $('marketGrid').innerHTML = renderSkeletonMarket();
  try {
    const result = await api('listings', 'GET', null, false, {
      q: $('marketSearch').value.trim(),
      category: state.category,
      city: state.marketCity,
    });
    if (request !== marketRequest) return;
    state.listings = result.listings || [];
    renderMarket();
    if (state.listings.length) {
      fetchEngagementBatch('listing', state.listings.map(l => l.id)).then(() => {
        if (request === marketRequest) renderMarket();
      });
    }
  } catch {
    if (request === marketRequest) {
      $('marketSummary').textContent = '商品加载失败';
      $('marketGrid').innerHTML = '<div class="empty-state error-state"><h2>暂时没能加载商品</h2><p>请检查网络后重试。</p><button type="button" class="outline-btn" data-retry-market>重新加载</button></div>';
    }
  } finally {
    if (request === marketRequest) $('marketGrid').setAttribute('aria-busy', 'false');
  }
}

const priceLabel = item => {
  const price = itemPrice(item);
  return price === null ? '价格待议' : price === 0 ? '免费赠送' : `€${price}`;
};

const DEMO_LISTINGS = [
  {
    id: 'demo-delft-bike',
    isDemo: true,
    city: 'delft',
    seller: '阿明（示范）',
    title: 'Gazelle 城市通勤自行车（含双锁与车灯）',
    pickup: 'TU Delft 图书馆旁',
    note: '示范清单：展示多图与自取信息排版，真实卖家发布后此卡片会自动隐藏。',
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'demo-bike-1',
        name: 'Gazelle 城市通勤车（带 ABUS 链条锁）',
        price: 115,
        category: '自行车',
        condition: '刹车与车灯完好 · 含原装后锁与链条锁',
        photo: '/delft/demo-bike.webp',
        photos: ['/delft/demo-bike.webp'],
        status: 'reserved',
      },
    ],
  },
  {
    id: 'demo-delft-desk',
    isDemo: true,
    city: 'delft',
    seller: '小林（示范）',
    title: 'Delft 毕业清仓 · 简约书桌与台灯',
    pickup: 'Delft 火车站附近',
    note: '示范清单：单件与多件均可一键生成实时库存清仓海报。',
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'demo-desk-1',
        name: '宜家简约白色书桌 + 暖光台灯',
        price: 45,
        category: '家具',
        condition: '九成新稳固 · 桌面无划痕，可帮拆桌腿',
        photo: '/delft/demo-desk.webp',
        photos: ['/delft/demo-desk.webp'],
        status: 'reserved',
      },
    ],
  },
];

function renderMarket() {
  const sortMode = $('marketSort').value;
  const pf = state.priceFilter;
  const products = marketProducts(state.listings, {
    query: $('marketSearch').value,
    category: state.category,
    city: state.marketCity,
    sort: sortMode,
    freeOnly: pf === 'free',
    maxPrice: pf === '20' ? 20 : pf === '50' ? 50 : null,
    favoritesOnly: pf === 'fav',
    favoriteKeys: state.favorites,
  });
  const root = $('marketGrid');
  const hasNegotiable = products.some(p => p.price === null);
  const filterTag = pf === 'free' ? ' · 免费赠送' : pf === '20' ? ' · ≤ €20' : pf === '50' ? ' · ≤ €50' : pf === 'fav' ? ' · 我的收藏' : '';
  const showCityTag = !state.marketCity || state.marketCity === 'all' || state.marketCity === 'zuid-holland';
  const hasFilter = Boolean(state.category || state.priceFilter || $('marketSearch').value.trim() || (state.marketCity && state.marketCity !== 'all'));

  if (!products.length) {
    if (pf === 'fav' && state.favorites.size === 0) {
      $('marketSummary').textContent = '0 件在售闲置 · 我的收藏';
      root.innerHTML = `<div class="empty-state"><h2>还没有收藏的商品</h2><p>浏览闲置时点卡片右上角 ☆ 即可收藏，方便对比价格和自取地点。</p><button type="button" class="outline-btn" data-clear-market>回到全部闲置</button></div>`;
      return;
    }
    if (!hasFilter && state.listings.length === 0) {
      $('marketSummary').textContent = '示例预览 · 真实闲置发布后自动替换';
      root.innerHTML = DEMO_LISTINGS.map(l => {
        const item = l.items[0];
        const cityTag = cities[l.city] || 'Delft';
        return `<article class="listing-card is-demo-card" role="button" tabindex="0" data-listing="${esc(l.id)}" data-product="${esc(item.id)}" aria-label="示范闲置：${esc(item.name)}，${esc(priceLabel(item))}">
          <div class="listing-media"><img loading="lazy" class="listing-photo" src="${esc(item.photo)}" alt="${esc(item.name)}" /><span class="demo-corner-badge">示例</span></div>
          <div class="listing-details"><div class="product-price">${esc(priceLabel(item))}</div><h2>${esc(item.name)}</h2><p class="product-condition">${esc(item.condition)}</p><div class="listing-bottom"><span><b class="city-badge">${esc(cityTag)}</b>${esc(l.pickup)}</span><span>${esc(l.seller)}</span></div></div></article>`;
      }).join('');
      return;
    }
    $('marketSummary').textContent = `0 件在售闲置${filterTag}`;
    root.innerHTML = `<div class="empty-state"><h2>${hasFilter ? '没有找到匹配的在售闲置' : '这一带闲置正在陆续上架'}</h2><p>${hasFilter ? '试试切换「全部城市」、清除价格或分类筛选，或换个关键词。' : '有用不上的东西？拍张照 1 分钟就能发布，搬家清仓还能一键生成库存海报。'}</p>${hasFilter ? '<button type="button" class="outline-btn" data-clear-market>查看全部在荷闲置</button>' : '<button type="button" class="primary-btn" data-tab="sell">＋ 发布闲置</button>'}</div>`;
    return;
  }

  $('marketSummary').textContent = `${products.length} 件在售闲置${filterTag}${sortMode === 'price' && hasNegotiable ? ' · 待议商品已排在最后' : ''}`;
  root.innerHTML = products.map(({ listing: l, item, price }) => {
    const cityTag = cities[l.city || 'delft'] || 'Delft';
    const gallery = itemGalleryUrls(item);
    const cover = gallery[0] || '';
    const fKey = favoriteKey(l.id, item.id);
    const isFav = state.favorites.has(fKey);
    const eng = l.isDemo ? null : getCachedEngagement('listing', l.id);
    const wantCount = eng ? Number(eng.reactions?.want || 0) : 0;
    const dealBadge = !l.isDemo && l.sellerDealCount > 0 ? `<b class="deal-trust-tag" title="买家确认顺利面交次数">✓${l.sellerDealCount}单</b>` : '';
    return `<article class="listing-card" role="button" tabindex="0" data-listing="${esc(l.id)}" data-product="${esc(item.id)}" aria-label="${esc(item.name)}，${esc(priceLabel(item))}，${esc(cityTag)} ${esc(l.pickup)}">
      <div class="listing-media">${cover ? `<img loading="lazy" class="listing-photo" src="${esc(cover)}" alt="${esc(item.name)}" />` : '<div class="listing-photo image-fallback" aria-hidden="true"><svg viewBox="0 0 80 80"><path d="m15 22 25-12 25 12v35L40 70 15 57Z M15 22l25 13 25-13 M40 35v35 M28 16l25 13v15"/></svg></div>'}${gallery.length > 1 ? `<span class="photo-count-badge" aria-label="共 ${gallery.length} 张照片">${gallery.length} 图</span>` : ''}${wantCount > 0 ? `<span class="want-count-badge">${wantCount} 人想要</span>` : ''}<button type="button" class="fav-btn ${isFav ? 'active' : ''}" data-toggle-fav="${esc(fKey)}" aria-pressed="${isFav}" aria-label="${isFav ? '取消收藏' : '收藏'} ${esc(item.name)}" title="${isFav ? '已收藏' : '收藏'}">${isFav ? '★' : '☆'}</button></div>
      <div class="listing-details"><div class="product-price ${price === null ? 'negotiable' : ''}">${esc(priceLabel(item))}</div><h2>${esc(item.name)}</h2><p class="product-condition">${esc(item.condition || item.category || '其他')}</p><div class="listing-bottom"><span>${showCityTag ? `<b class="city-badge">${esc(cityTag)}</b>` : ''}${esc(l.pickup)}</span><span>${esc(l.seller)}${dealBadge}</span></div></div></article>`;
  }).join('');
}

$('marketGrid').addEventListener('click', e => {
  const favBtn = e.target.closest('[data-toggle-fav]');
  if (favBtn) {
    e.stopPropagation();
    const fKey = favBtn.dataset.toggleFav;
    const added = toggleFavorite(fKey);
    const lid = String(fKey || '').split(':')[0];
    if (lid && !lid.startsWith('demo-')) {
      const anyFav = [...state.favorites].some(k => k.startsWith(`${lid}:`));
      toggleReaction('listing', lid, 'want', { force: anyFav }).then(() => renderMarket()).catch(() => {});
    }
    toast(added ? '已加入「★ 我的收藏」' : '已取消收藏');
    renderMarket();
    return;
  }
  const card = e.target.closest('[data-listing]');
  if (card) openListing(card.dataset.listing, { itemId: card.dataset.product });
});
$('marketGrid').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-listing]')) {
    e.preventDefault();
    openListing(e.target.dataset.listing, { itemId: e.target.dataset.product });
  }
});
$('marketGrid').addEventListener('error', e => {
  if (!e.target.matches('img.listing-photo')) return;
  const fallback = document.createElement('div');
  fallback.className = 'listing-photo image-fallback';
  fallback.setAttribute('aria-hidden', 'true');
  fallback.innerHTML = '<svg viewBox="0 0 80 80"><path d="m15 22 25-12 25 12v35L40 70 15 57Z M15 22l25 13 25-13 M40 35v35 M28 16l25 13v15"/></svg>';
  e.target.replaceWith(fallback);
}, true);
$('detailContent').addEventListener('error', e => {
  if (!e.target.matches('img')) return;
  const mini = e.target.closest('.detail-thumb-btn');
  if (mini) { mini.remove(); return; }
  const btn = e.target.closest('.detail-photo-zoom');
  if (!btn) return;
  const fallback = document.createElement('div');
  fallback.className = btn.classList.contains('detail-hero-photo') ? 'detail-hero-fallback image-fallback' : 'item-thumb image-fallback';
  fallback.setAttribute('aria-hidden', 'true');
  fallback.innerHTML = EMPTY_BOX_SVG;
  btn.replaceWith(fallback);
}, true);
$('marketSort').addEventListener('change', renderMarket);
$('marketSearch').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadListings, 250); });

let lightboxState = { photos: [], index: 0, caption: '' };
function renderLightbox() {
  const { photos, index, caption } = lightboxState;
  if (!photos.length) return;
  $('lightboxImage').src = photos[index];
  $('lightboxImage').alt = caption || '商品照片';
  $('lightboxCaption').textContent = caption || '';
  const multi = photos.length > 1;
  $('lightboxPrev').hidden = !multi;
  $('lightboxNext').hidden = !multi;
  $('lightboxCounter').hidden = !multi;
  if (multi) $('lightboxCounter').textContent = `${index + 1} / ${photos.length}`;
}
function openLightbox(photos, index = 0, caption = '') {
  const clean = (photos || []).filter(Boolean);
  if (!clean.length) return;
  lightboxState = { photos: clean, index: Math.max(0, Math.min(clean.length - 1, index)), caption };
  renderLightbox();
  showModal('photoLightboxModal');
}
function stepLightbox(delta) {
  const len = lightboxState.photos.length;
  if (len <= 1) return;
  lightboxState.index = (lightboxState.index + delta + len) % len;
  renderLightbox();
}
$('lightboxPrev')?.addEventListener('click', () => stepLightbox(-1));
$('lightboxNext')?.addEventListener('click', () => stepLightbox(1));

async function openListing(id, { itemId = null, updateUrl = true } = {}) {
  const demo = DEMO_LISTINGS.find(d => d.id === id);
  let listing = demo || null;
  if (!listing) {
    try { listing = (await api('listing', 'GET', null, false, { id })).listing; }
    catch (error) { toast(error.message); return; }
  }
  state.currentListing = listing;
  state.currentProduct = itemId;
  const isDemo = Boolean(listing.isDemo);
  const cityTag = cities[listing.city || 'delft'] || 'Delft';
  const selected = listing.items.find(item => item.id === itemId);
  const items = selected ? [selected, ...listing.items.filter(item => item.id !== itemId)] : listing.items;
  $('inquirySentNote').hidden = true;
  $('inquirySentNote').innerHTML = '';
  const detailModalEl = $('detailModal');
  const inquiryBox = detailModalEl.querySelector('.inquiry-box');
  const actionRow = detailModalEl.querySelector('.line-actions');
  if (inquiryBox) inquiryBox.hidden = isDemo;
  if (actionRow) actionRow.hidden = isDemo;
  $('copyListingLink').textContent = selected ? '复制此商品链接' : '复制清单链接';

  const sellerDealBadge = !isDemo && listing.sellerDealCount > 0 ? ` <span class="pill news-read-pill">✓ 已成交 ${listing.sellerDealCount} 单</span>` : '';
  const engListing = isDemo ? null : getCachedEngagement('listing', listing.id);
  const wantCount = engListing ? Number(engListing.reactions?.want || 0) : 0;
  const metaLine = `${esc(listing.seller)}${sellerDealBadge} · 自取：${esc(cityTag)} · ${esc(listing.pickup)}`;
  const freshLine = isDemo ? '' : (listing.stale ? '超过 14 天未确认，请先发消息询问卖家是否仍在售' : '卖家最近确认：' + esc(dateText(listing.updatedAt)));

  if (items.length === 1) {
    const item = items[0];
    const gallery = itemGalleryUrls(item);
    const cover = gallery[0] || '';
    const fKey = favoriteKey(listing.id, item.id);
    const isFav = state.favorites.has(fKey);
    const showSubTitle = listing.title && listing.title.trim() !== item.name.trim();
    $('detailContent').innerHTML = `
      <div class="detail-hero-gallery">
        <div class="detail-hero-stage">
          ${cover
            ? `<button type="button" class="detail-photo-zoom detail-hero-photo" data-zoom-item="${esc(item.id)}" data-zoom-index="0" aria-label="点击放大查看「${esc(item.name)}」照片"><img src="${esc(cover)}" alt="${esc(item.name)}" /><span class="zoom-badge" aria-hidden="true">${gallery.length > 1 ? `1/${gallery.length} 查看大图` : '查看大图'}</span></button>`
            : `<div class="detail-hero-fallback image-fallback" aria-hidden="true">${EMPTY_BOX_SVG}<span>暂未上传商品照片</span></div>`}
        </div>
        ${gallery.length > 1 ? `<div class="detail-hero-thumbs">${gallery.map((url, idx) => `<button type="button" class="detail-thumb-btn" data-zoom-item="${esc(item.id)}" data-zoom-index="${idx}" aria-label="查看第 ${idx + 1} 张照片"><img src="${esc(url)}" alt="${esc(item.name)} 照片 ${idx + 1}" /></button>`).join('')}</div>` : ''}
      </div>
      <div class="detail-hero-head">
        <div class="detail-price-row">
          <strong class="detail-price detail-hero-price">${esc(priceLabel(item))}</strong>
          <span class="pill ${item.status === 'sold' || isDemo ? 'gray' : ''}">${isDemo ? '示例' : (statusNames[item.status] || '在售')}</span>
          ${wantCount > 0 ? `<span class="pill gray" id="detailWantPill">${wantCount} 人想要</span>` : '<span class="pill gray" id="detailWantPill" hidden></span>'}
          ${isDemo ? '' : `<button type="button" class="text-btn detail-fav-btn ${isFav ? 'active' : ''}" data-toggle-fav="${esc(fKey)}" aria-pressed="${isFav}">${isFav ? '★ 已收藏' : '☆ 收藏'}</button>`}
        </div>
        <h2 id="detailHeading">${esc(item.name)}</h2>
        ${showSubTitle ? `<p class="hint">清单：${esc(listing.title)}</p>` : ''}
        <p class="detail-meta-line">${metaLine}</p>
        ${item.condition ? `<p class="preserve-lines detail-condition-box">${esc(item.condition)}</p>` : ''}
        ${listing.note ? `<p class="preserve-lines hint">${esc(listing.note)}</p>` : ''}
        ${freshLine ? `<p class="hint detail-fresh-line">${freshLine}</p>` : ''}
      </div>
      ${isDemo ? `<div class="demo-preview-banner"><div><strong>示例清单（不可私信）</strong><p>真实闲置发布后自动替换。</p></div><button type="button" class="primary-btn" data-demo-sell>＋ 发布闲置</button></div>` : ''}`;
  } else {
    $('detailContent').innerHTML = `<h2 id="detailHeading">${esc(listing.title)}</h2><p class="hint">${metaLine}${wantCount > 0 ? ` · <span id="detailWantPill">${wantCount} 人想要</span>` : '<span id="detailWantPill" hidden></span>'}</p>${listing.note ? `<p class="preserve-lines hint">${esc(listing.note)}</p>` : ''}${freshLine ? `<p class="hint">${freshLine}</p>` : ''}
      ${items.map(item => {
        const gallery = itemGalleryUrls(item);
        const cover = gallery[0] || '';
        const fKey = favoriteKey(listing.id, item.id);
        const isFav = state.favorites.has(fKey);
        return `<div class="detail-item ${item.id === itemId ? 'selected' : ''} ${item.status === 'sold' ? 'sold' : ''}">
          <div class="detail-gallery">${cover ? `<button type="button" class="detail-photo-zoom" data-zoom-item="${esc(item.id)}" data-zoom-index="0" aria-label="点击放大查看「${esc(item.name)}」照片"><img src="${esc(cover)}" alt="${esc(item.name)}" /><span class="zoom-badge" aria-hidden="true">${gallery.length > 1 ? `1/${gallery.length} 放大` : '放大'}</span></button>` : `<div class="item-thumb image-fallback" aria-hidden="true">${EMPTY_BOX_SVG}</div>`}${gallery.length > 1 ? `<div class="detail-thumbs">${gallery.map((url, idx) => `<button type="button" class="detail-thumb-btn" data-zoom-item="${esc(item.id)}" data-zoom-index="${idx}" aria-label="查看第 ${idx + 1} 张照片"><img src="${esc(url)}" alt="${esc(item.name)} 照片 ${idx + 1}" /></button>`).join('')}</div>` : ''}</div>
          <div><h3>${esc(item.name)}</h3><strong class="detail-price">${esc(priceLabel(item))}</strong>${item.condition ? `<p class="preserve-lines">${esc(item.condition)}</p>` : ''}${isDemo ? '' : `<div class="detail-item-actions">${item.status === 'available' ? `<button type="button" class="text-btn" data-inquire="${esc(item.name)}">问问这件</button>` : ''}<button type="button" class="text-btn detail-fav-btn ${isFav ? 'active' : ''}" data-toggle-fav="${esc(fKey)}" aria-pressed="${isFav}">${isFav ? '★ 已收藏' : '☆ 收藏'}</button></div>`}</div><span class="pill ${item.status === 'sold' || isDemo ? 'gray' : ''}">${isDemo ? '示例' : `${item.id === itemId ? '当前 · ' : ''}${statusNames[item.status] || '在售'}`}</span></div>`;
      }).join('')}
      ${isDemo ? `<div class="demo-preview-banner"><div><strong>示例清单（不可私信）</strong><p>真实闲置发布后自动替换。</p></div><button type="button" class="primary-btn" data-demo-sell>＋ 发布闲置</button></div>` : ''}`;
  }
  const qaBox = $('detailQaBox');
  if (qaBox) {
    qaBox.hidden = isDemo;
    if (isDemo) {
      qaBox.innerHTML = '';
    } else {
      mountCommentThread(qaBox, {
        targetType: 'listing_q',
        targetId: listing.id,
        engagementType: 'listing',
        targetLabel: listing.title,
        title: '公开问卖家',
        hostBadge: '卖家',
        emptyText: '有尺寸、成色、自取地点等通用问题？公开问一句，方便大家参考',
        placeholder: '公开问卖家一句（回答全员可见）…',
        submitLabel: '提问',
        variant: 'section',
        requireAuth,
        onReport: openReportModal,
        toast,
      });
      fetchEngagementBatch('listing', [listing.id]).then(() => {
        const n = Number(getCachedEngagement('listing', listing.id).reactions?.want || 0);
        const pill = $('detailWantPill');
        if (pill) {
          pill.hidden = n <= 0;
          pill.textContent = n > 0 ? `${n} 人想要` : '';
        }
      });
    }
  }
  const askTarget = selected || (items.length === 1 ? items[0] : null);
  $('inquiryText').value = !isDemo && askTarget?.status === 'available' ? `你好，请问「${askTarget.name}」还在吗？什么时候方便在 ${cityTag} 自取？` : '';
  document.title = `${selected ? selected.name + ' · ' : ''}${listing.title} · 荷包`;
  if (updateUrl && !isDemo) {
    const url = new URL('/market', location.origin);
    url.searchParams.set('item', id);
    if (itemId) url.searchParams.set('product', itemId);
    if (url.href !== location.href) history.pushState({ listingModal: true }, '', url);
  }
  showModal('detailModal');
}

$('detailContent').addEventListener('click', e => {
  if (e.target.closest('[data-demo-sell]')) {
    hideModal('detailModal', { updateUrl: false });
    tab('sell');
    return;
  }
  const favBtn = e.target.closest('[data-toggle-fav]');
  if (favBtn) {
    const fKey = favBtn.dataset.toggleFav;
    const added = toggleFavorite(fKey);
    favBtn.classList.toggle('active', added);
    favBtn.setAttribute('aria-pressed', String(added));
    favBtn.textContent = added ? '★ 已收藏' : '☆ 收藏';
    const lid = String(fKey || '').split(':')[0];
    if (lid && !lid.startsWith('demo-')) {
      const anyFav = [...state.favorites].some(k => k.startsWith(`${lid}:`));
      toggleReaction('listing', lid, 'want', { force: anyFav }).then(res => {
        const pill = $('detailWantPill');
        if (pill) {
          pill.hidden = res.count <= 0;
          pill.textContent = res.count > 0 ? `${res.count} 人想要` : '';
        }
        if (state.listings.length) renderMarket();
      }).catch(() => {});
    }
    toast(added ? '已加入「★ 我的收藏」' : '已取消收藏');
    if (state.listings.length) renderMarket();
    return;
  }
  const zoom = e.target.closest('[data-zoom-item]');
  if (zoom && state.currentListing) {
    const item = state.currentListing.items.find(i => i.id === zoom.dataset.zoomItem);
    if (item) {
      openLightbox(itemGalleryUrls(item), Number(zoom.dataset.zoomIndex) || 0, `${item.name} · ${priceLabel(item)}`);
    }
    return;
  }
  const button = e.target.closest('[data-inquire]');
  if (!button) return;
  $('inquirySentNote').hidden = true;
  $('inquiryText').value = `你好，请问「${button.dataset.inquire}」还在吗？什么时候方便自取？`;
  $('inquiryText').focus();
});
$('copyListingLink').addEventListener('click', () => {
  if (!state.currentListing) return;
  copyTextWithFallback(
    listingShareLink(state.currentListing.id, undefined, state.currentProduct || ''),
    '链接已复制，可直接分享给朋友'
  );
});
$('reportListingBtn').addEventListener('click', () => {
  if (!state.currentListing) return;
  openReportModal({ targetType: 'listing', targetId: state.currentListing.id, label: `闲置清单「${state.currentListing.title}」` });
});
$('sendInquiry').addEventListener('click', async () => {
  if (!state.currentListing || !requireAuth(() => $('sendInquiry').click())) return;
  const content = $('inquiryText').value.trim();
  if (!content) { toast('请先输入想问卖家的内容'); return; }
  const button = $('sendInquiry');
  setBusy(button, true, '发送并通知卖家中…');
  try {
    await api('sendMessage', 'POST', { listingId: state.currentListing.id, content });
    trackEvent('inquiry_send');
    $('inquiryText').value = '';
    $('inquirySentNote').hidden = false;
    $('inquirySentNote').innerHTML = `<span><strong>✓ 已发送并邮件通知卖家</strong> · 卖家回复时也会邮件提醒你</span><button type="button" class="text-btn" id="gotoSentInbox">去「我的 → 私信」查看 →</button>`;
    $('gotoSentInbox').onclick = () => {
      hideModal('detailModal');
      mineView = 'messages';
      tab('mine');
    };
    toast('已发送并邮件通知卖家！');
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(button, false);
  }
});

// ---- Events & "Last-Mile" Coordination ----
const dateText = iso => new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Europe/Amsterdam', month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit'
}).format(new Date(iso));

let selectedCity = 'zuid-holland', cityPeriod = 'fortnight', eventSource = 'community', activeActivity = '';
let cityFeedCity = 'zuid-holland', cityFeedPeriod = 'fortnight';
let feedEvents = cityEvents, feedUpdated = CITY_EVENTS_CHECKED, feedFailed = false, feedReady = false, feedRequest = 0;
let eventsRequest = 0, eventDraftTouched = false, eventsFailed = false, eventsReady = false;
const periodNames = { weekend: '本周末', fortnight: '近期 & 长期', flexible: '长期可约', all: '全部' };

async function loadCityFeed() {
  const request = ++feedRequest;
  try {
    const feedUrl = new URL('./events-feed.json', import.meta.url).pathname;
    const response = await fetch(feedUrl, { cache: 'no-cache' });
    if (!response.ok) throw new Error();
    const data = await response.json(), ids = new Set();
    if (!Array.isArray(data.events) || !/^\d{4}-\d{2}-\d{2}$/.test(data.updatedAt)) throw new Error();
    for (const ev of data.events) {
      if (!Object.hasOwn(cities, ev.city) || !ev.id || ids.has(ev.id) || !ev.title || !Number.isFinite(Date.parse(ev.startsAt)) ||
        (ev.endsAt && !Number.isFinite(Date.parse(ev.endsAt))) || !/^https:\/\//.test(ev.sourceUrl)) throw new Error();
      ids.add(ev.id);
    }
    if (request !== feedRequest) return;
    feedEvents = data.events; feedUpdated = data.updatedAt; feedFailed = false;
  } catch {
    if (request !== feedRequest) return;
    feedFailed = true;
  }
  feedReady = true;
  renderCityEvents();
}

function discoveryUrl({ city = selectedCity, period = cityPeriod, source = 'community', mode = state.buddyMode, activity = '' } = {}) {
  if (source !== 'city' && !activity && mode === 'guides') {
    return new URL('/guides', location.origin);
  }
  const url = new URL(source === 'city' || activity ? '/news' : '/events', location.origin);
  if (activity) {
    url.searchParams.set('activity', activity);
    url.searchParams.set('city', city);
    url.searchParams.set('period', period);
    return url;
  }
  if (source === 'city') {
    url.searchParams.set('view', 'city');
    url.searchParams.set('city', city);
    url.searchParams.set('period', period);
    return url;
  }
  if (mode && mode !== 'all') url.searchParams.set('mode', mode);
  if (mode !== 'online') url.searchParams.set('city', city);
  url.searchParams.set('period', period);
  return url;
}

function renderEventCategoryBar() {
  const host = $('eventCategoryFilters');
  if (!host) return;
  if (state.buddyMode === 'guides') return;
  const isHelpTab = state.buddyMode === 'help';
  const isBuddyTab = state.buddyMode === 'buddy' || state.buddyMode === 'online' || state.buddyMode === 'offline';
  const cats = isHelpTab
    ? HELP_CATEGORIES
    : isBuddyTab
      ? BUDDY_CATEGORIES.filter(c => c !== '其他')
      : [...HELP_CATEGORIES, ...BUDDY_CATEGORIES.filter(c => c !== '其他')];
  if (state.eventCategory && !cats.includes(state.eventCategory)) state.eventCategory = '';
  const dirChips = isHelpTab
    ? `<span class="chip-sep" aria-hidden="true"></span>
       <button class="category-chip help-dir-chip is-ask ${state.helpDirection === 'ask' ? 'active' : ''}" type="button" data-help-dir="ask" aria-pressed="${state.helpDirection === 'ask'}">只看求助</button>
       <button class="category-chip help-dir-chip is-offer ${state.helpDirection === 'offer' ? 'active' : ''}" type="button" data-help-dir="offer" aria-pressed="${state.helpDirection === 'offer'}">只看可帮</button>`
    : '';
  host.innerHTML = [
    `<button class="category-chip ${!state.eventCategory ? 'active' : ''}" type="button" data-event-cat="" aria-pressed="${!state.eventCategory}">全部</button>`,
    ...cats.map(cat => `<button class="category-chip ${state.eventCategory === cat ? 'active' : ''}" type="button" data-event-cat="${esc(cat)}" aria-pressed="${state.eventCategory === cat}">${esc(cat)}</button>`),
    dirChips,
  ].join('');
}

function syncDiscoveryControls() {
  const isGuides = state.buddyMode === 'guides';
  if ($('citySelect')) $('citySelect').value = selectedCity;
  if ($('buddyPeriodSelect')) $('buddyPeriodSelect').value = cityPeriod;
  if ($('buddyToolsWrap')) $('buddyToolsWrap').hidden = isGuides;
  if ($('eventCategoryFilters')) $('eventCategoryFilters').hidden = isGuides;
  if ($('communitySection')) $('communitySection').hidden = isGuides;
  if ($('guidesSection')) $('guidesSection').hidden = !isGuides;
  if ($('buddyCityWrap')) $('buddyCityWrap').hidden = state.buddyMode === 'online';
  const visualMode = state.buddyMode === 'online' || state.buddyMode === 'offline' ? 'buddy' : state.buddyMode;
  for (const button of $('buddyModeSwitch')?.querySelectorAll('[data-buddy-mode]') || []) {
    const active = button.dataset.buddyMode === visualMode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  if (isGuides) {
    ensureGuidesView()?.show();
  } else {
    renderEventCategoryBar();
  }
}

function syncCityFeedControls() {
  if ($('cityFeedSelect')) $('cityFeedSelect').value = cityFeedCity;
  if ($('cityFeedPeriodSelect')) $('cityFeedPeriodSelect').value = cityFeedPeriod;
}

function changeDiscovery(updates) {
  if (updates.city && updates.city !== 'online') rememberCity(updates.city);
  if (updates.source === 'city') {
    cityFeedCity = updates.city || cityFeedCity;
    cityFeedPeriod = updates.period || cityFeedPeriod;
    activeActivity = '';
    syncCityFeedControls();
    const url = discoveryUrl({ city: cityFeedCity, period: cityFeedPeriod, source: 'city' });
    if (url.href !== location.href) history.pushState(null, '', url);
    renderCityEvents();
    return;
  }
  if (updates.mode) {
    state.buddyMode = updates.mode;
    if (updates.mode !== 'help') state.helpDirection = '';
    if (updates.mode === 'help' && selectedCity === 'online') selectedCity = 'zuid-holland';
  }
  selectedCity = updates.city || selectedCity;
  cityPeriod = updates.period || cityPeriod;
  eventSource = 'community';
  const url = discoveryUrl({ city: selectedCity, period: cityPeriod, source: 'community', mode: state.buddyMode });
  if (url.href !== location.href) history.pushState(null, '', url);
  syncDiscoveryControls();
  if (state.buddyMode !== 'guides') renderEvents();
}

function syncCityWantDom(eventId) {
  const eng = getCachedEngagement('city_event', eventId);
  const wantCount = Number(eng.reactions?.want || 0);
  const wanted = eng.mine.has('want');
  document.querySelectorAll(`[data-want-activity="${CSS.escape(eventId)}"]`).forEach(btn => {
    btn.classList.toggle('active', wanted);
    btn.setAttribute('aria-pressed', String(wanted));
    const inDetail = Boolean(btn.closest('.activity-buttons'));
    const label = inDetail
      ? (wantCount > 0 ? `${wanted ? '已标记想去' : '想去'} (${wantCount})` : (wanted ? '已标记想去' : '想去'))
      : (wantCount > 0 ? `想去 ${wantCount}` : '想去');
    btn.innerHTML = `${ICON_SPARK}<span>${label}</span>`;
  });
  if (activeActivity === eventId) {
    const nudge = $('activityWantNudge');
    if (nudge) {
      nudge.hidden = wantCount <= 0;
      const cnt = nudge.querySelector('[data-nudge-count]');
      if (cnt) cnt.textContent = String(wantCount);
    }
  }
}

function pickList(events, includeCity) {
  return `<div class="pick-list">${events.map((event, index) => {
    const eng = getCachedEngagement('city_event', event.id);
    return activityCard(event, {
      includeCity,
      eager: index === 0,
      href: discoveryUrl({ city: cityFeedCity, period: cityFeedPeriod, source: 'city', activity: event.id }).href,
      wantCount: Number(eng.reactions?.want || 0),
      wanted: eng.mine.has('want'),
    });
  }).join('')}</div>`;
}

function filterLink(text, updates, cls = 'outline-btn') {
  return `<a class="${cls}" data-discovery-link href="${esc(discoveryUrl({ city: cityFeedCity, period: cityFeedPeriod, source: 'city', ...updates }).href)}">${esc(text)}</a>`;
}

let cityQuickFilter = 'all';

function openActivityDetail(id, href) {
  if (!id) return;
  history.pushState({ fromActivityList: true }, '', href || discoveryUrl({ city: cityFeedCity, period: cityFeedPeriod, source: 'city', activity: id }).href);
  activeActivity = id;
  renderCityEvents();
  $('activityTitle')?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function renderCityQuickChips(events) {
  const wrap = $('cityQuickChips');
  if (!wrap) return;
  if (!events.length) {
    wrap.hidden = true;
    wrap.innerHTML = '';
    return;
  }
  const freeCount = events.filter(isFreeActivity).length;
  const catCounts = new Map();
  for (const ev of events) {
    if (ev.category) catCounts.set(ev.category, (catCounts.get(ev.category) || 0) + 1);
  }
  const chips = [{ key: 'all', label: `全部 ${events.length}` }];
  if (freeCount > 0 && freeCount < events.length) chips.push({ key: 'free', label: `免费 ${freeCount}` });
  for (const [cat, cnt] of catCounts.entries()) {
    chips.push({ key: `cat:${cat}`, label: `${cat} ${cnt}` });
  }
  if (!chips.some(c => c.key === cityQuickFilter)) cityQuickFilter = 'all';
  wrap.hidden = chips.length <= 1;
  wrap.innerHTML = chips.map(c =>
    `<button type="button" class="city-qchip ${cityQuickFilter === c.key ? 'active' : ''}" data-city-qchip="${esc(c.key)}" aria-pressed="${cityQuickFilter === c.key}">${esc(c.label)}</button>`
  ).join('');
}

function renderCityEvents() {
  const detail = $('officialActivity'), browse = $('dutchBrowse');
  if (browse) browse.hidden = Boolean(activeActivity);
  if (detail) detail.hidden = !activeActivity;
  $('panel-dutch')?.setAttribute('aria-labelledby', activeActivity ? 'activityTitle' : 'dutchHeading');
  const now = new Date();
  if (activeActivity) {
    const event = feedEvents.find(ev => ev.id === activeActivity);
    const returnUrl = discoveryUrl({ city: event?.city || cityFeedCity, period: cityFeedPeriod, source: 'city' });
    const eng = event ? getCachedEngagement('city_event', event.id) : null;
    const content = activityDetailContent(event, {
      ready: feedReady,
      failed: feedFailed,
      now,
      wantCount: eng ? Number(eng.reactions?.want || 0) : 0,
      wanted: eng ? eng.mine.has('want') : false,
    });
    if (state.activeTab === 'dutch') document.title = feedReady && event ? `${event.title} · 荷包` : siteTitle;
    if (detail) detail.innerHTML = `<a class="back-to-picks" data-activity-back href="${esc(returnUrl.href)}">← 返回城市活动</a>${content}`;
    if (event) {
      fetchEngagementBatch('city_event', [event.id]).then(() => syncCityWantDom(event.id));
      const slot = $('activityCommentsSlot');
      if (slot) {
        mountCommentThread(slot, {
          targetType: 'city_event',
          targetId: event.id,
          engagementType: 'city_event',
          targetLabel: event.title,
          title: '活动贴士与拼伴留言',
          emptyText: '去过这场活动或想找人拼车同行？留一句实用贴士吧',
          placeholder: '分享入场贴士、路线或问有没有人一起去…',
          submitLabel: '留言',
          variant: 'section',
          requireAuth,
          onReport: openReportModal,
          toast,
        });
      }
    }
    return;
  }
  if (state.activeTab === 'dutch') document.title = siteTitle;
  const cityPeriodNames = { weekend: '本周末', fortnight: '未来两周', all: '全部日期' };
  const dateSuffix = cityFeedPeriod === 'weekend' ? `${weekendLabel(now)} · ` : '';
  if ($('cityCheckedNote')) $('cityCheckedNote').textContent = feedReady ? `官方活动日程 · ${dateSuffix}${feedUpdated.slice(5).replace('-', '/')} 核对更新` : '';
  if (!feedReady) {
    if ($('cityEvents')) $('cityEvents').innerHTML = renderSkeletonEvents();
    return;
  }
  const { local, nearby, inPeriod } = citySelection(feedEvents, cityFeedPeriod, now, cityFeedCity);
  dutchView?.setCityCount?.(local.length);
  renderCityQuickChips(local);
  const filteredLocal = cityQuickFilter === 'free'
    ? local.filter(isFreeActivity)
    : cityQuickFilter.startsWith('cat:')
      ? local.filter(ev => ev.category === cityQuickFilter.slice(4))
      : local;

  const cityName = cityLabels[cityFeedCity] || '全部荷兰城市', scope = cityPeriodNames[cityFeedPeriod] || '未来两周';
  const multiCity = cityFeedCity === 'all' || cityFeedCity === 'zuid-holland';
  const dates = cityFeedPeriod === 'weekend' ? `<span class="list-dates">${esc(weekendLabel(now))}</span>` : '';
  const status = feedFailed ? '<p class="feed-status" role="status">更新暂不可用，当前显示上次载入的活动。 <button type="button" class="text-btn" data-retry-feed>重试</button></p>' : '';

  const visibleIds = (filteredLocal.length ? filteredLocal : nearby).map(ev => ev.id);
  if (filteredLocal.length) {
    $('cityEvents').innerHTML = status + pickList(filteredLocal, multiCity);
  } else if (local.length) {
    $('cityEvents').innerHTML = `${status}<div class="pick-empty"><div class="picks-heading"><h2>当前筛选下暂无活动</h2></div><div class="empty-actions"><button type="button" class="outline-btn" data-city-qchip="all">查看全部 ${local.length} 场</button></div></div>`;
  } else {
    const links = [];
    if (cityFeedPeriod !== 'all' && upcomingCityEvents(feedEvents, 'all', now, cityFeedCity).length) {
      links.push(filterLink(multiCity ? '看全部日期' : `看 ${cityName} 近期活动`, { period: 'all' }));
    }
    if (cityFeedCity !== 'all' && inPeriod.length) links.push(filterLink('看全部荷兰城市', { city: 'all' }));
    if (cityFeedCity === 'delft' && !links.length) links.push(`<a class="text-btn" href="${esc(CITY_AGENDA_URL)}" target="_blank" rel="noopener noreferrer">Delft 官方日历 ↗</a>`);
    if (!links.length) links.push('<button type="button" class="text-btn" data-create-event="coffee">自己发个邀约</button>');
    const empty = `<div class="pick-empty"><div class="picks-heading"><h2>${esc(cityName)} ${scope}暂无精选场次</h2>${dates}</div><div class="empty-actions">${links.join('')}</div></div>`;
    const suggestions = nearby.length ? `<section class="nearby-picks"><div class="picks-heading"><h2>周边城市推荐</h2><span class="list-dates">${nearby.length} 场</span></div>${pickList(nearby, true)}</section>` : '';
    $('cityEvents').innerHTML = status + empty + suggestions;
  }
  if (visibleIds.length) {
    fetchEngagementBatch('city_event', visibleIds).then(() => {
      for (const id of visibleIds) syncCityWantDom(id);
    });
  }
}

$('buddyModeSwitch')?.addEventListener('click', e => {
  const button = e.target.closest('[data-buddy-mode]');
  if (button) changeDiscovery({ mode: button.dataset.buddyMode });
});
$('buddyPeriodSelect')?.addEventListener('change', () => changeDiscovery({ period: $('buddyPeriodSelect').value }));
$('eventCategoryFilters')?.addEventListener('click', e => {
  const dirBtn = e.target.closest('[data-help-dir]');
  if (dirBtn) {
    const nextDir = dirBtn.dataset.helpDir;
    state.helpDirection = state.helpDirection === nextDir ? '' : nextDir;
    syncDiscoveryControls();
    renderEvents();
    return;
  }
  const button = e.target.closest('[data-event-cat]');
  if (!button) return;
  state.eventCategory = button.dataset.eventCat;
  syncDiscoveryControls();
  renderEvents();
});
$('citySelect')?.addEventListener('change', () => changeDiscovery({ city: $('citySelect').value }));

$('cityFeedSelect')?.addEventListener('change', () => {
  cityQuickFilter = 'all';
  changeDiscovery({ source: 'city', city: $('cityFeedSelect').value });
});
$('cityFeedPeriodSelect')?.addEventListener('change', () => {
  cityQuickFilter = 'all';
  changeDiscovery({ source: 'city', period: $('cityFeedPeriodSelect').value });
});

$('panel-events').addEventListener('click', e => {
  const tpl = e.target.closest('[data-buddy-template]');
  if (tpl && buddyTemplates[tpl.dataset.buddyTemplate]) {
    openEventForm(null, buddyTemplates[tpl.dataset.buddyTemplate]);
    return;
  }
  const link = e.target.closest('a');
  if (link?.matches('[data-discovery-link]')) {
    e.preventDefault();
    const params = new URL(link.href).searchParams;
    changeDiscovery({
      city: params.get('city') || selectedCity,
      period: params.get('period') || cityPeriod,
      mode: params.get('mode') || state.buddyMode,
      source: 'community',
    });
    return;
  }
  if (e.target.closest('[data-clear-event-cat]')) {
    state.eventCategory = '';
    state.helpDirection = '';
    syncDiscoveryControls();
    renderEvents();
    return;
  }
  if (e.target.closest('[data-open-city-info]')) {
    tab('dutch', { updateUrl: false }).then(() => {
      const url = discoveryUrl({ city: selectedCity, period: cityPeriod === 'flexible' ? 'fortnight' : cityPeriod, source: 'city' });
      if (url.href !== location.href) history.pushState(null, '', url);
      cityFeedCity = selectedCity;
      cityFeedPeriod = cityPeriod === 'flexible' ? 'fortnight' : cityPeriod;
      cityQuickFilter = 'all';
      dutchView?.openView?.('city');
    });
  }
});

$('panel-dutch').addEventListener('error', e => {
  if (e.target.matches('img')) e.target.closest('[data-activity-photo]')?.remove();
}, true);
$('panel-dutch').addEventListener('click', e => {
  const qchip = e.target.closest('[data-city-qchip]');
  if (qchip) {
    cityQuickFilter = qchip.dataset.cityQchip || 'all';
    renderCityEvents();
    return;
  }
  const wantBtn = e.target.closest('[data-want-activity]');
  if (wantBtn) {
    const id = wantBtn.dataset.wantActivity;
    toggleReaction('city_event', id, 'want').then(res => {
      syncCityWantDom(id);
      toast(res.active ? `已标记想去（${res.count} 人想去），点「海报」发微信群更好凑搭子` : '已取消想去标记');
    }).catch(err => {
      syncCityWantDom(id);
      toast(err.message || '操作失败');
    });
    syncCityWantDom(id);
    return;
  }
  const link = e.target.closest('a');
  if (link && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
  if (link?.matches('[data-activity-link]')) {
    e.preventDefault();
    openActivityDetail(link.dataset.activityLink, link.href);
    return;
  }
  if (link?.matches('[data-activity-back]')) {
    e.preventDefault();
    if (history.state?.fromActivityList) history.back();
    else {
      activeActivity = '';
      history.replaceState(null, '', link.href);
      dutchView?.openView?.('city');
      renderCityEvents();
    }
    return;
  }
  if (link?.matches('[data-discovery-link]')) {
    e.preventDefault();
    const params = new URL(link.href).searchParams;
    cityQuickFilter = 'all';
    changeDiscovery({ source: 'city', city: params.get('city') || cityFeedCity, period: params.get('period') || cityFeedPeriod });
    $('cityFeedSelect')?.focus({ preventScroll: true });
    return;
  }
  if (e.target.closest('[data-retry-feed]')) { loadCityFeed(); return; }
  const cardClick = e.target.closest('[data-activity-card]');
  if (cardClick && !e.target.closest('button, a')) {
    openActivityDetail(cardClick.dataset.activityCard, cardClick.dataset.activityHref);
    return;
  }
  const calBtn = e.target.closest('[data-calendar-activity]');
  if (calBtn) {
    const actEv = feedEvents.find(ev => ev.id === calBtn.dataset.calendarActivity);
    if (actEv) {
      downloadCalendarIcs({
        uid: `city-${actEv.id}`,
        title: actEv.title,
        startsAt: actEv.startsAt,
        endsAt: actEv.endsAt,
        location: eventPlace(actEv, true),
        description: `${actEv.price || actEv.fee || ''}\n官方详情：${actEv.sourceUrl}`.trim(),
        url: activityLink(actEv.id),
      }, `荷包-${actEv.id}.ics`);
      toast('已生成日历文件 (.ics)，打开即可加入手机日历');
    }
    return;
  }
  const button = e.target.closest('[data-share-activity],[data-city-meetup]');
  if (!button) return;
  const event = feedEvents.find(ev => ev.id === (button.dataset.shareActivity || button.dataset.cityMeetup));
  if (!event) return;
  if (button.hasAttribute('data-share-activity')) {
    openActivityPoster(event, button);
  } else if (Date.parse(event.startsAt) > Date.now()) {
    openEventForm(event);
  } else {
    renderCityEvents();
    toast('这场活动已经开始');
  }
});

async function openActivityPoster(event, button) {
  if (button?.dataset.busy === '1') return;
  if (button) { button.dataset.busy = '1'; button.disabled = true; }
  try {
    const wantCount = Number(getCachedEngagement('city_event', event.id).reactions?.want || 0);
    const { canvas, url } = await createActivityPoster(event, { wantCount });
    trackEvent('activity_poster');
    const cityName = cities[event.city] || '荷兰';
    $('eventShareText').value = activityShareCopy(event, { wantCount, url });
    $('eventShareText').hidden = true;
    $('copyEventShare').textContent = '复制约伴文案';
    $('copyEventShare').hidden = false;
    $('posterHeading').textContent = '城市活动约伴海报';
    await presentPosterModal(canvas, {
      fileName: `荷包-${cityName}-活动约伴海报.jpg`,
      altText: `${event.title} 约伴分享海报与扫码链接`,
      isListingPoster: false,
      shareTitle: `${event.title} · 荷包`,
      hintText: '保存海报发微信群找人一起去，也可复制下方约伴文案。',
    });
  } catch {
    $('activityShareTitle').textContent = event.title;
    $('activityShareUrl').value = activityLink(event.id);
    $('activityShareStatus').textContent = '';
    $('nativeActivityShare').hidden = isWeChat || typeof navigator.share !== 'function';
    showModal('activityShare');
    $('copyActivity').focus();
  } finally {
    if (button) { delete button.dataset.busy; button.disabled = false; }
  }
}

function selectActivityLink() {
  const input = $('activityShareUrl');
  input.focus(); input.select(); input.setSelectionRange(0, input.value.length);
}
$('copyActivity').addEventListener('click', async () => {
  const ok = await copyTextWithFallback($('activityShareUrl').value, '活动链接已复制');
  $('activityShareStatus').textContent = ok ? '链接已复制，可直接发给朋友。' : '链接已选中，请长按复制。';
  if (!ok) selectActivityLink();
});
$('nativeActivityShare').addEventListener('click', async () => {
  try { await navigator.share({ title: $('activityShareTitle').textContent, url: $('activityShareUrl').value }); }
  catch (error) { if (error.name !== 'AbortError') { selectActivityLink(); $('activityShareStatus').textContent = '可复制上方链接分享。'; } }
});

const buddyTemplates = {
  dutch: {
    kind: 'buddy', mode: 'online', scheduleType: 'flexible', category: '荷语学习',
    title: '荷语 A2/B1 口语互练 & 每日新闻共读搭子',
    scheduleNote: '每周二/四晚 20:00（可商量）', place: '微信语音 / Zoom',
    capacity: 4, tags: ['荷语A2', '长期搭子', '新手友好'],
  },
  study: {
    kind: 'buddy', mode: 'online', scheduleType: 'flexible', category: '自习求职',
    title: '晚间线上静音自习 / 论文求职互相监督',
    scheduleNote: '工作日晚上 19:30–22:00', place: '腾讯会议 / Discord',
    capacity: 6, tags: ['安静自律', '长期搭子', '免费'],
  },
  game: {
    kind: 'buddy', mode: 'online', scheduleType: 'flexible', category: '游戏开黑',
    title: '欧服游戏语音开黑搭子（LOL / Valorant / Steam）',
    scheduleNote: '晚间或周末随时组队', place: 'Discord 语音',
    capacity: 5, tags: ['带麦开黑', '新手友好'],
  },
  boardgame: {
    kind: 'buddy', mode: 'offline', scheduleType: 'fixed', category: '桌游',
    title: '周末下午轻松桌游局（阿瓦隆 / 璀璨宝石）',
    place: '', capacity: 6, tags: ['新手友好', 'AA制'],
  },
  coffee: {
    kind: 'buddy', mode: 'offline', scheduleType: 'fixed', category: '咖啡',
    title: '周末喝杯咖啡聊生活 / 顺便练口语',
    place: '', capacity: 4, tags: ['新手友好', 'AA制'],
  },
  sport: {
    kind: 'buddy', mode: 'offline', scheduleType: 'fixed', category: '运动',
    title: '周末一起打羽毛球 / 慢跑徒步',
    place: '', capacity: 4, tags: ['新手友好', 'AA制'],
  },
  carpool: {
    kind: 'help', direction: 'offer', reward: 'AA 油费', mode: 'offline', scheduleType: 'fixed', category: '拼车顺风',
    title: '顺风拼车：Delft → 史基浦机场 / IKEA（有空座）',
    place: 'Delft 火车站 → Schiphol 机场 / IKEA', capacity: 3, tags: ['顺路带物'],
  },
  borrow: {
    kind: 'help', direction: 'ask', reward: '请喝咖啡奶茶', mode: 'offline', scheduleType: 'flexible', category: '借物工具',
    title: '求借电钻 / 行李秤用 1–2 天（当面自取归还）',
    scheduleNote: '本周内借用 1–2 天，时间可商量', place: 'TU Delft / 市中心附近自取',
    capacity: 2, tags: ['押金可商量'],
  },
  pet: {
    kind: 'help', direction: 'ask', reward: '互换照看', mode: 'offline', scheduleType: 'flexible', category: '宠物互助',
    title: '假期求同城上门喂猫（日后可互相轮流照看）',
    scheduleNote: '具体日期可商量，支持长期互换', place: 'Delft 市区（步行/骑车方便）',
    capacity: 2, tags: ['长期互助', '女生友好'],
  },
  errand: {
    kind: 'help', direction: 'ask', reward: '免费互助', mode: 'offline', scheduleType: 'flexible', category: '拼单搭手',
    title: '亚超凑免邮 / 搬家抬件搭把手',
    scheduleNote: '本周末或下周，时间可商量', place: 'Delft 市区',
    capacity: 2, tags: ['急需'],
  },
};

const meetupIdeas = {
  walk: { kind: 'buddy', mode: 'offline', scheduleType: 'fixed', title: '周末老城散步聊聊天', category: '散步', tags: ['新手友好', '免费'] },
  coffee: buddyTemplates.coffee,
  online: buddyTemplates.dutch,
};

function syncEventFormDirection(direction = 'ask') {
  const form = $('createEventForm');
  if (!form) return;
  const dir = direction === 'offer' ? 'offer' : 'ask';
  form.elements.direction.value = dir;
  for (const btn of $('eventDirectionSwitch')?.querySelectorAll('[data-form-direction]') || []) {
    const active = btn.dataset.formDirection === dir;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
}

function syncEventFormReward(reward = '') {
  const form = $('createEventForm');
  if (!form) return;
  const val = String(reward || '').trim();
  form.elements.reward.value = val;
  for (const btn of $('helpRewardChips')?.querySelectorAll('[data-help-reward]') || []) {
    const active = Boolean(val && btn.dataset.helpReward === val);
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
}

function syncEventFormCopy() {
  const form = $('createEventForm');
  if (!form) return;
  const isHelp = form.elements.kind.value === 'help';
  const isOnline = form.elements.mode.value === 'online';
  const isCarpool = isHelp && form.elements.category.value === '拼车顺风';

  if ($('eventModeLabel')) $('eventModeLabel').textContent = isHelp ? '互助方式' : '搭子形式';
  const onlineBtn = $('eventModeSwitch')?.querySelector('[data-form-mode="online"]');
  if (onlineBtn) onlineBtn.textContent = isHelp ? '线上协助' : '线上组队';
  if ($('eventCapacityLabel')) {
    $('eventCapacityLabel').textContent = isHelp ? (isCarpool ? '含车主总人数' : '需要人数（含你）') : '人数上限（含你）';
  }
  if ($('eventStartsLabel')) $('eventStartsLabel').textContent = isHelp ? '出发 / 需帮助时间' : '集合 / 开始时间';
  if ($('eventScheduleNoteLabel')) $('eventScheduleNoteLabel').textContent = isHelp ? '大致时间 / 借还周期' : '约定频率 / 时间';
  form.elements.scheduleNote.placeholder = isHelp
    ? '例如：本周借用 1–2 天 / 12 月 20–28 日'
    : '例如：每周二/四晚 20:00、周末随时约';
  form.elements.title.placeholder = isHelp
    ? '例如：求借电钻装宜家书架 / 周五早 Delft→史基浦拼车'
    : '例如：周六下午桌游 / 荷语口语搭子';
  if ($('eventPlaceLabel')) {
    $('eventPlaceLabel').textContent = isOnline ? '线上方式 / 平台' : (isHelp ? '所在区域 / 路线' : '公共集合地点');
  }
  form.elements.place.placeholder = isOnline
    ? '例如：微信语音 / Discord / 腾讯会议 / Steam 联机'
    : (isHelp ? '例如：Delft 火车站 → 史基浦机场 / TU Delft 东区' : '例如：Delft 火车站正门星巴克门口');
  if ($('eventContactLabel')) {
    $('eventContactLabel').textContent = isOnline ? '房间入口 / 微信' : (isHelp ? '微信号 / 联络方式' : '集合联络暗号');
  }
  form.elements.contactHint.placeholder = isOnline
    ? '例如：微信号 / Discord 群链接 / 会议号'
    : (isHelp ? '例如：微信号 xxx（备注借电钻/拼车），仅对接后可见' : '例如：微信号 xxx（备注桌游）/ 穿深绿冲锋衣在门口等');
  form.elements.description.placeholder = isHelp
    ? '可补充借还押金、物品情况、猫咪习惯、行李大小或油费分摊说明'
    : '想练什么 / 玩什么、节奏要求、费用 AA 或备选安排';
  if ($('eventRulesText')) {
    $('eventRulesText').textContent = isHelp
      ? '我已满 18 岁，确认拼车仅作非营利油费分摊、不涉换汇或违禁代购；借物与宠物照看由双方当面确认归还与应急联系，平台仅作信息撮合。'
      : (isOnline
        ? '我已满 18 岁，同意文明友善线上交流，不涉资金交易与骚扰，变动及时更新通知。'
        : '我已满 18 岁，同意在公共场所文明安全组织活动，变动及时更新通知。');
  }
}

function syncEventFormKind(kind = 'buddy', { adjustDefaults = false } = {}) {
  const form = $('createEventForm');
  if (!form) return;
  const isHelp = kind === 'help';
  form.elements.kind.value = isHelp ? 'help' : 'buddy';
  for (const btn of $('eventKindSwitch')?.querySelectorAll('[data-form-kind]') || []) {
    const active = btn.dataset.formKind === form.elements.kind.value;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  if (!state.editingEventId) {
    $('createEventHeading').textContent = isHelp ? '发个同城互助' : '发个搭子';
    $('submitEventBtn').textContent = isHelp ? '发布互助' : '发布搭子';
  }
  if ($('helpMetaBlock')) $('helpMetaBlock').hidden = !isHelp;
  for (const tpl of $('modalBuddyTemplates')?.querySelectorAll('[data-tpl-kind]') || []) {
    tpl.hidden = tpl.dataset.tplKind !== form.elements.kind.value;
  }
  const catSel = $('eventCategorySelect');
  if (catSel) {
    let firstValid = '';
    let curValid = false;
    for (const opt of catSel.options) {
      const k = opt.dataset.catKind || 'both';
      const show = k === 'both' || k === form.elements.kind.value;
      opt.hidden = !show;
      opt.disabled = !show;
      if (show && !firstValid) firstValid = opt.value;
      if (show && opt.value === catSel.value) curValid = true;
    }
    if (!curValid && firstValid) catSel.value = firstValid;
  }
  const allowedTags = new Set();
  for (const btn of $('eventTagsPicker')?.querySelectorAll('[data-tag-kind]') || []) {
    const k = btn.dataset.tagKind || 'both';
    const show = k === 'both' || k === form.elements.kind.value;
    btn.hidden = !show;
    if (show) allowedTags.add(btn.dataset.buddyTag);
  }
  syncEventFormTags(state.eventTags.filter(t => allowedTags.has(t)));
  if (adjustDefaults && !state.editingEventId) {
    if (isHelp) {
      syncEventFormMode('offline');
      if (!form.elements.capacity.value || Number(form.elements.capacity.value) === 4) {
        form.elements.capacity.value = '2';
      }
      if (!form.elements.reward.value) syncEventFormReward('免费互助');
    } else if (!form.elements.capacity.value || Number(form.elements.capacity.value) === 2) {
      form.elements.capacity.value = '4';
    }
  }
  syncEventFormCopy();
}

function syncEventFormMode(mode = 'offline') {
  const form = $('createEventForm');
  if (!form) return;
  const isOnline = mode === 'online';
  form.elements.mode.value = isOnline ? 'online' : 'offline';
  for (const btn of $('eventModeSwitch')?.querySelectorAll('[data-form-mode]') || []) {
    const active = btn.dataset.formMode === form.elements.mode.value;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  if ($('eventCityRow')) $('eventCityRow').hidden = isOnline;
  if ($('onlinePlatformChips')) $('onlinePlatformChips').hidden = !isOnline;
  syncEventFormCopy();
}

function syncEventFormSchedule(scheduleType = 'fixed') {
  const form = $('createEventForm');
  if (!form) return;
  const isFlex = scheduleType === 'flexible';
  form.elements.scheduleType.value = isFlex ? 'flexible' : 'fixed';
  for (const btn of $('eventScheduleSwitch')?.querySelectorAll('[data-form-schedule]') || []) {
    const active = btn.dataset.formSchedule === form.elements.scheduleType.value;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  if ($('fixedScheduleRow')) $('fixedScheduleRow').hidden = isFlex;
  if ($('flexScheduleRow')) $('flexScheduleRow').hidden = !isFlex;
  form.elements.startsAt.required = !isFlex;
  form.elements.scheduleNote.required = isFlex;
}

function syncEventFormTags(tags = []) {
  state.eventTags = [...new Set(Array.isArray(tags) ? tags : [])].slice(0, 3);
  for (const btn of $('eventTagsPicker')?.querySelectorAll('[data-buddy-tag]') || []) {
    const active = state.eventTags.includes(btn.dataset.buddyTag);
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
}

$('eventKindSwitch')?.addEventListener('click', e => {
  if (state.editingEventId) return;
  const btn = e.target.closest('[data-form-kind]');
  if (!btn) return;
  syncEventFormKind(btn.dataset.formKind, { adjustDefaults: true });
  for (const chip of $('createEventBox')?.querySelectorAll('[data-buddy-template]') || []) chip.classList.remove('active');
});
$('eventDirectionSwitch')?.addEventListener('click', e => {
  if (state.editingEventId) return;
  const btn = e.target.closest('[data-form-direction]');
  if (!btn) return;
  syncEventFormDirection(btn.dataset.formDirection);
  eventDraftTouched = true;
});
$('helpRewardChips')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-help-reward]');
  if (!btn) return;
  const cur = $('createEventForm').elements.reward.value;
  syncEventFormReward(cur === btn.dataset.helpReward ? '' : btn.dataset.helpReward);
  eventDraftTouched = true;
});
$('eventCategorySelect')?.addEventListener('change', () => {
  const form = $('createEventForm');
  if (form.elements.kind.value === 'help' && !state.editingEventId) {
    if (form.elements.category.value === '拼车顺风' && Number(form.elements.capacity.value) <= 2) {
      form.elements.capacity.value = '3';
    }
  }
  syncEventFormCopy();
});
$('eventModeSwitch')?.addEventListener('click', e => {
  if (state.editingEventId) return;
  const btn = e.target.closest('[data-form-mode]');
  if (!btn) return;
  syncEventFormMode(btn.dataset.formMode);
  eventDraftTouched = true;
});
$('eventScheduleSwitch')?.addEventListener('click', e => {
  if (state.editingEventId) return;
  const btn = e.target.closest('[data-form-schedule]');
  if (!btn) return;
  syncEventFormSchedule(btn.dataset.formSchedule);
  eventDraftTouched = true;
});
$('onlinePlatformChips')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-platform-pick]');
  if (!btn) return;
  $('createEventForm').elements.place.value = btn.dataset.platformPick;
  eventDraftTouched = true;
});
$('eventTagsPicker')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-buddy-tag]');
  if (!btn) return;
  const tag = btn.dataset.buddyTag;
  if (state.eventTags.includes(tag)) {
    syncEventFormTags(state.eventTags.filter(t => t !== tag));
  } else {
    if (state.eventTags.length >= 3) { toast('最多选择 3 个标签'); return; }
    syncEventFormTags([...state.eventTags, tag]);
  }
  eventDraftTouched = true;
});

function applyBuddyTemplateToForm(idea, tplKey = '') {
  const form = $('createEventForm');
  if (!form || !idea) return;
  const savedHost = form.elements.host.value || nickname();
  const kind = idea.kind === 'help' || HELP_CATEGORIES.includes(idea.category) ? 'help' : 'buddy';
  form.reset();
  syncEventFormKind(kind);
  syncEventFormDirection(idea.direction || 'ask');
  syncEventFormReward(idea.reward || '');
  syncEventFormMode(idea.mode || 'offline');
  syncEventFormSchedule(idea.scheduleType || 'fixed');
  syncEventFormTags(idea.tags || []);
  if (idea.title) form.elements.title.value = idea.title;
  if (idea.category) form.elements.category.value = idea.category;
  if (idea.place) form.elements.place.value = idea.place;
  if (idea.scheduleNote) form.elements.scheduleNote.value = idea.scheduleNote;
  if (idea.capacity) form.elements.capacity.value = String(idea.capacity);
  syncEventFormCopy();
  form.elements.city.value = Object.hasOwn(cities, selectedCity) ? selectedCity : 'delft';
  form.elements.host.value = savedHost;
  $('sourceEventNote').hidden = true;
  for (const chip of $('createEventBox')?.querySelectorAll('[data-buddy-template]') || []) {
    chip.classList.toggle('active', Boolean(tplKey && chip.dataset.buddyTemplate === tplKey));
  }
}

$('createEventBox')?.addEventListener('click', e => {
  if (state.editingEventId) return;
  const tpl = e.target.closest('[data-buddy-template]');
  if (!tpl || !buddyTemplates[tpl.dataset.buddyTemplate]) return;
  applyBuddyTemplateToForm(buddyTemplates[tpl.dataset.buddyTemplate], tpl.dataset.buddyTemplate);
  toast('已套用模板，可按需修改细节');
});

async function openEventForm(officialEvent = null, idea = null, existingUserEvent = null) {
  const form = $('createEventForm');
  state.editingEventId = existingUserEvent ? existingUserEvent.id : null;
  const isEditingHelp = Boolean(existingUserEvent && isHelpEvent(existingUserEvent));
  $('createEventHeading').textContent = existingUserEvent ? (isEditingHelp ? '修改互助安排' : '修改搭子安排') : '发个搭子';
  $('submitEventBtn').textContent = existingUserEvent ? '保存修改并邮件通知成员' : '发布搭子';
  $('eventRulesCheckline').hidden = Boolean(existingUserEvent);
  if ($('eventKindSwitch')) $('eventKindSwitch').hidden = Boolean(existingUserEvent);
  if ($('eventModeSwitchRow')) $('eventModeSwitchRow').hidden = Boolean(existingUserEvent);
  const quickStrip = $('createEventBox')?.querySelector('.modal-quick-strip');
  if (quickStrip) {
    quickStrip.hidden = Boolean(existingUserEvent);
    for (const chip of quickStrip.querySelectorAll('[data-buddy-template]')) chip.classList.remove('active');
  }
  form.elements.rules.required = !existingUserEvent;

  if (existingUserEvent) {
    form.reset();
    const isOnline = existingUserEvent.mode === 'online' || existingUserEvent.city === 'online';
    const isFlex = existingUserEvent.scheduleType === 'flexible';
    syncEventFormKind(isEditingHelp ? 'help' : 'buddy');
    syncEventFormDirection(existingUserEvent.direction || 'ask');
    syncEventFormReward(existingUserEvent.reward || '');
    syncEventFormMode(isOnline ? 'online' : 'offline');
    syncEventFormSchedule(isFlex ? 'flexible' : 'fixed');
    syncEventFormTags(existingUserEvent.tags || []);
    if ($('eventDirectionSwitch')) $('eventDirectionSwitch').closest('.form-seg-field').hidden = true;
    form.elements.title.value = existingUserEvent.title;
    form.elements.title.readOnly = true;
    if (isFlex) form.elements.scheduleNote.value = existingUserEvent.scheduleNote || '';
    else form.elements.startsAt.value = amsterdamInput(existingUserEvent.startsAt);
    form.elements.capacity.value = String(existingUserEvent.capacity);
    if (!isOnline) form.elements.city.value = existingUserEvent.city || 'delft';
    form.elements.city.disabled = true;
    form.elements.place.value = existingUserEvent.place;
    form.elements.host.value = existingUserEvent.host;
    form.elements.host.readOnly = true;
    form.elements.category.value = existingUserEvent.category;
    form.elements.category.disabled = true;
    form.elements.contactHint.value = existingUserEvent.contactHint || '';
    form.elements.description.value = existingUserEvent.description || '';
    syncEventFormCopy();
    $('sourceEventNote').hidden = false;
    $('sourceEventNote').textContent = '修改时间、地点或联络暗号后，系统会自动向所有已对接成员发送邮件提醒。';
    showModal('createEventBox');
    form.elements.place.focus({ preventScroll: true });
    return;
  }

  if ($('eventDirectionSwitch')) $('eventDirectionSwitch').closest('.form-seg-field').hidden = false;
  form.elements.title.readOnly = false;
  form.elements.city.disabled = false;
  form.elements.host.readOnly = false;
  form.elements.category.disabled = false;

  const isBlankKindSwitch = Boolean(idea && idea.blankKindOnly);
  if ((officialEvent || (idea && !isBlankKindSwitch)) && eventDraftTouched) {
    const ok = await askDialog({
      title: '替换正在填写的草稿？',
      message: '套用新模板会覆盖你刚才在表单里填写的内容。',
      confirmText: '替换草稿',
    });
    if (!ok) return;
  }
  if (idea && !isBlankKindSwitch) {
    const kind = idea.kind === 'help' || HELP_CATEGORIES.includes(idea.category) ? 'help' : 'buddy';
    form.reset();
    syncEventFormKind(kind);
    syncEventFormDirection(idea.direction || 'ask');
    syncEventFormReward(idea.reward || '');
    syncEventFormMode(idea.mode || 'offline');
    syncEventFormSchedule(idea.scheduleType || 'fixed');
    syncEventFormTags(idea.tags || []);
    if (idea.title) form.elements.title.value = idea.title;
    if (idea.category) form.elements.category.value = idea.category;
    if (idea.place) form.elements.place.value = idea.place;
    if (idea.scheduleNote) form.elements.scheduleNote.value = idea.scheduleNote;
    if (idea.capacity) form.elements.capacity.value = String(idea.capacity);
    syncEventFormCopy();
    $('sourceEventNote').hidden = true;
    eventDraftTouched = true;
  } else if (!officialEvent) {
    const desiredKind = isBlankKindSwitch
      ? (idea.kind === 'help' ? 'help' : 'buddy')
      : (state.buddyMode === 'help' ? 'help' : 'buddy');
    if (!eventDraftTouched || form.elements.kind.value !== desiredKind) {
      form.reset();
      syncEventFormKind(desiredKind, { adjustDefaults: true });
      syncEventFormDirection('ask');
      syncEventFormReward(desiredKind === 'help' ? '免费互助' : '');
      syncEventFormMode(desiredKind === 'buddy' && state.buddyMode === 'online' ? 'online' : 'offline');
      syncEventFormSchedule(desiredKind === 'help' ? 'flexible' : (state.buddyMode === 'online' ? 'flexible' : 'fixed'));
      syncEventFormTags([]);
    }
  }
  if (!officialEvent && (!eventDraftTouched || idea)) {
    form.elements.city.value = Object.hasOwn(cities, selectedCity) ? selectedCity : 'delft';
  }
  if (officialEvent) {
    const draft = cityEventDraft(officialEvent);
    form.reset();
    syncEventFormKind('buddy');
    syncEventFormMode('offline');
    syncEventFormSchedule('fixed');
    syncEventFormTags(['新手友好']);
    Object.entries(draft).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
    syncEventFormCopy();
    $('sourceEventNote').hidden = false;
    $('sourceEventNote').innerHTML = `可自由修改集合时间与碰头地点。 <a href="${esc(officialEvent.sourceUrl)}" target="_blank" rel="noopener noreferrer">查看官方票务与安排 ↗</a>`;
    eventDraftTouched = true;
  }
  $('hostName').value = $('hostName').value || nickname();
  showModal('createEventBox');
  form.elements.title.focus({ preventScroll: true });
}

async function loadEvents() {
  const request = ++eventsRequest;
  $('eventsList').setAttribute('aria-busy', 'true');
  if (!eventsReady) $('eventsList').innerHTML = renderSkeletonEvents();
  try {
    const result = await api('events');
    if (request !== eventsRequest) return;
    state.events = result.events || [];
    eventsFailed = false;
    eventsReady = true;
    renderEvents();
    if (state.events.length) {
      fetchEngagementBatch('event', state.events.map(ev => ev.id)).then(() => {
        if (request === eventsRequest) {
          for (const ev of state.events) syncBuddySocialDom(ev.id);
        }
      });
    }
  } catch {
    if (request === eventsRequest) { eventsFailed = true; renderEvents(); }
  } finally {
    if (request === eventsRequest) $('eventsList').setAttribute('aria-busy', 'false');
  }
}

function nextWeekendIso(dayOffset, hour) {
  const d = new Date();
  const dow = d.getDay();
  const daysToSat = (6 - dow + 7) % 7 || 7;
  const target = new Date(d.getTime() + (daysToSat + dayOffset) * 86400000);
  target.setHours(hour, 0, 0, 0);
  return target.toISOString();
}

function helpActionLabel(ev) {
  const isOffer = ev.direction === 'offer';
  if (ev.category === '借物工具') return isOffer ? '申请借用' : '我有可借';
  if (ev.category === '拼车顺风') return isOffer ? '我要拼座' : '顺路带一下';
  if (ev.category === '宠物互助') return isOffer ? '联系照看' : '我能帮照看';
  return isOffer ? '联系对接' : '我能帮';
}

function buildDemoEvents() {
  return [
    {
      id: 'demo-help-borrow',
      isDemo: true,
      kind: 'help',
      direction: 'ask',
      reward: '请喝咖啡奶茶',
      mode: 'offline',
      city: 'delft',
      scheduleType: 'flexible',
      scheduleNote: '本周内借用 1–2 天（时间可商量）',
      category: '借物工具',
      title: '求借电钻 1 天装宜家书架（还你一杯奶茶）',
      startsAt: new Date(Date.now() + 18 * 86400000).toISOString(),
      place: 'TU Delft / 市中心附近自取归还',
      host: '小陈（示范）',
      count: 1,
      capacity: 2,
      tags: ['押金可商量'],
      hasContactHint: true,
      description: '示范互助：新搬家装书架需要借电钻或小推车用一天，当面自取归还。有真实荷友发帖后自动隐藏。',
    },
    {
      id: 'demo-help-carpool',
      isDemo: true,
      kind: 'help',
      direction: 'offer',
      reward: 'AA 油费',
      mode: 'offline',
      city: 'delft',
      scheduleType: 'fixed',
      scheduleNote: '',
      category: '拼车顺风',
      title: '周六早 Delft → 史基浦机场顺风车（余 2 座）',
      startsAt: nextWeekendIso(0, 8),
      place: 'Delft 火车站西口 → Schiphol 机场',
      host: '阿明（示范）',
      count: 1,
      capacity: 3,
      tags: ['顺路带物'],
      hasContactHint: true,
      description: '示范互助：自己早班机开车去史基浦，后备箱可放 2 个大箱子，仅分摊实际油费与停车费。',
    },
    {
      id: 'demo-online-dutch',
      isDemo: true,
      kind: 'buddy',
      direction: '',
      reward: '',
      mode: 'online',
      city: 'online',
      scheduleType: 'flexible',
      scheduleNote: '每周二/四晚 20:30（40分钟）',
      category: '荷语学习',
      title: '荷语 A2/B1 口语互练 & 每日新闻共读搭子',
      startsAt: new Date(Date.now() + 25 * 86400000).toISOString(),
      place: '微信语音 / Zoom',
      host: '阿宁（示范）',
      count: 4,
      capacity: 4,
      tags: ['荷语A2', '长期搭子', '新手友好'],
      hasContactHint: true,
      description: '示范搭子：挑当天荷语新闻互相读一段再自由聊生活，全荷均可加入。有真实荷友发布后自动隐藏。',
    },
    {
      id: 'demo-help-pet',
      isDemo: true,
      kind: 'help',
      direction: 'offer',
      reward: '互换照看',
      mode: 'offline',
      city: 'delft',
      scheduleType: 'flexible',
      scheduleNote: '圣诞 / 寒假期间留守（时间灵活）',
      category: '宠物互助',
      title: '假期留守 Delft，可同城上门喂猫（日后互换）',
      startsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      place: 'Delft 市区（骑车 15 分钟内）',
      host: '小鹿（示范）',
      count: 1,
      capacity: 2,
      tags: ['长期互助', '女生友好'],
      hasContactHint: true,
      description: '示范互助：自己养猫 3 年假期不回国，可帮忙添粮铲屎拍视频，以后我出门时再互换照看。',
    },
    {
      id: 'demo-delft-boardgame',
      isDemo: true,
      kind: 'buddy',
      direction: '',
      reward: '',
      mode: 'offline',
      city: 'delft',
      scheduleType: 'fixed',
      scheduleNote: '',
      category: '桌游',
      title: '周六下午 Delft 阿瓦隆 & 璀璨宝石桌游局',
      startsAt: nextWeekendIso(0, 14),
      place: 'Delft 火车站星巴克门口集合',
      host: '小林（示范）',
      count: 6,
      capacity: 6,
      tags: ['新手友好', 'AA制'],
      hasContactHint: true,
      description: '示范搭子：报名后解锁联络暗号与行前留言。有真实网友发布后，此示范卡片会自动隐藏。',
    },
    {
      id: 'demo-online-game',
      isDemo: true,
      kind: 'buddy',
      direction: '',
      reward: '',
      mode: 'online',
      city: 'online',
      scheduleType: 'fixed',
      scheduleNote: '',
      category: '游戏开黑',
      title: '周六晚欧服 Valorant / 英雄联盟娱乐开黑',
      startsAt: nextWeekendIso(0, 21),
      place: 'Discord 语音',
      host: '小周（示范）',
      count: 5,
      capacity: 5,
      tags: ['带麦开黑', '新手友好'],
      hasContactHint: true,
      description: '示范搭子：下班/周末轻松娱乐局不压力队友，支持全荷线上连麦。',
    },
  ];
}

function seatSlotsHtml(count, capacity) {
  const cap = Math.max(2, Math.min(12, Number(capacity) || 4));
  const filled = Math.max(1, Math.min(cap, Number(count) || 1));
  if (cap > 8) {
    const pct = Math.min(100, Math.round((filled / cap) * 100));
    return `<div class="event-capacity" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
  }
  const dots = Array.from({ length: cap }, (_, i) => `<i class="seat-dot ${i < filled ? 'filled' : 'open'}"></i>`).join('');
  return `<div class="seat-slots" aria-hidden="true">${dots}</div>`;
}

function renderEvents() {
  $('meetupHelp').hidden = true;
  if (eventsFailed) {
    if ($('communityCountNote')) $('communityCountNote').textContent = '';
    $('eventsList').innerHTML = '<div class="invites-empty"><h2>列表暂时没能加载</h2><button type="button" class="text-btn" data-retry-events>重新加载</button></div>';
    return;
  }
  if (!eventsReady) {
    if ($('communityCountNote')) $('communityCountNote').textContent = '';
    $('eventsList').innerHTML = renderSkeletonEvents();
    return;
  }
  const now = new Date();
  const inScope = filterCommunityBuddies(state.events, {
    mode: state.buddyMode,
    direction: state.buddyMode === 'help' ? state.helpDirection : '',
    period: cityPeriod,
    city: selectedCity,
    category: '',
    now,
  });
  const events = state.eventCategory ? inScope.filter(ev => ev.category === state.eventCategory) : inScope;
  const showCity = selectedCity === 'all' || selectedCity === 'zuid-holland' || state.buddyMode === 'all';
  const countUnit = state.buddyMode === 'help' ? '条互助' : state.buddyMode === 'buddy' ? '个搭子' : '条动态';
  if ($('communityCountNote')) $('communityCountNote').textContent = inScope.length ? `${inScope.length} ${countUnit}` : '';

  const metaIcon = {
    time: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    place: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    online: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    host: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  };

  const renderCard = ev => {
    const isOnline = ev.mode === 'online' || ev.city === 'online';
    const isFlex = ev.scheduleType === 'flexible';
    const isHelp = isHelpEvent(ev);
    const isOffer = isHelp && ev.direction === 'offer';
    const cityTag = isOnline ? '全荷' : esc(cities[ev.city] || 'Delft');

    const modeBadge = isHelp
      ? `<span class="pill ${isOffer ? 'help-offer' : 'help-ask'}">${isOffer ? '可帮' : '求助'} · ${cityTag}</span>`
      : isOnline
        ? '<span class="pill mode-online"><i class="live-dot" aria-hidden="true"></i>线上 · 全荷</span>'
        : `<span class="pill mode-offline">线下 · ${cityTag}</span>`;

    const isFull = !ev.joined && ev.count >= ev.capacity;
    let statusBadge = '';
    if (ev.isDemo) {
      statusBadge = isHelp && ev.reward
        ? `<span class="pill help-reward">${esc(ev.reward)}</span>`
        : '<span class="pill gray">示例</span>';
    } else if (isHelp) {
      statusBadge = ev.count >= ev.capacity
        ? '<span class="pill gray">已对接</span>'
        : ev.reward
          ? `<span class="pill help-reward">${esc(ev.reward)}</span>`
          : '<span class="pill seat-open">待对接</span>';
    } else {
      statusBadge = `<span class="pill ${ev.count >= ev.capacity ? 'gray' : 'seat-open'}">${ev.count >= ev.capacity ? '已满员' : `差 ${ev.capacity - ev.count} 人`}</span>`;
    }

    const tagsHtml = Array.isArray(ev.tags) && ev.tags.length
      ? `<div class="buddy-tags">${ev.tags.slice(0, 3).map(t => `<span class="buddy-tag">#${esc(t)}</span>`).join('')}</div>`
      : '';
    const timeDisplay = eventScheduleText(ev, dateText);
    const placeDisplay = eventPlace(ev, isOnline ? false : showCity);

    let capacityRowHtml = '';
    if (isHelp) {
      if (ev.category === '拼车顺风' && ev.capacity > 2) {
        const seatsTotal = Math.max(1, ev.capacity - 1);
        const seatsLeft = Math.max(0, ev.capacity - ev.count);
        capacityRowHtml = `<div class="help-seat-strip"><span>${seatsLeft ? `余 ${seatsLeft} 座（共 ${seatsTotal} 座可拼）` : '拼车座位已满'}</span></div>`;
      } else if (!ev.isDemo && ev.count > 1) {
        capacityRowHtml = `<div class="help-seat-strip"><span>已有 ${ev.count - 1} 位邻友响应对接</span></div>`;
      }
    } else {
      capacityRowHtml = `<div class="seat-slots-row">${seatSlotsHtml(ev.count, ev.capacity)}<span class="seat-count-label">${ev.count}/${ev.capacity} 人</span></div>`;
    }

    const eng = ev.isDemo ? null : getCachedEngagement('event', ev.id);
    const qaCount = eng ? Number(eng.comments || 0) : 0;
    const interestCount = eng ? Number(eng.reactions?.interest || 0) : 0;
    const interested = eng ? eng.mine.has('interest') : false;
    const qaOpen = !ev.isDemo && state.openBuddyQa.has(ev.id);
    const qaBtn = `<button type="button" class="text-btn buddy-qa-btn ${qaOpen ? 'active' : ''}" data-toggle-buddy-qa="${esc(ev.id)}" aria-expanded="${qaOpen}">${ICON_CHAT}<span>问一句${qaCount > 0 ? ` (${qaCount})` : ''}</span></button>`;
    const interestWord = isHelp ? '帮顶' : (isFull ? '蹲同类' : '感兴趣');
    const interestBtn = !ev.hostIsMe && !ev.joined
      ? `<button type="button" class="text-btn buddy-interest-btn ${interested ? 'active' : ''}" data-interest-event="${esc(ev.id)}" aria-pressed="${interested}">${ICON_SPARK}<span>${interestWord}${interestCount > 0 ? ` ${interestCount}` : ''}</span></button>`
      : '';

    const cardToneClass = isHelp
      ? (isOffer ? 'is-help is-help-offer' : 'is-help is-help-ask')
      : (isOnline ? 'is-online' : 'is-offline');
    const guestCtaText = ev.joined
      ? (isHelp ? '取消对接' : '取消报名')
      : isFull
        ? (isHelp ? '已对接' : '已满员')
        : isHelp
          ? helpActionLabel(ev)
          : (isOnline ? '加入组队' : '报名参加');

    return `<article class="event-card ${cardToneClass} ${ev.isDemo ? 'is-demo-card' : ''}" data-event-card="${esc(ev.id)}">
      <div class="event-top">
        <div class="event-badges">${modeBadge}<span class="pill">${esc(ev.category)}</span></div>
        ${statusBadge}
      </div>
      <h2>${esc(ev.title)}</h2>
      ${capacityRowHtml}
      <div class="event-meta">
        <span>${isFlex ? metaIcon.repeat : metaIcon.time}${esc(timeDisplay)}</span>
        <span>${isOnline ? metaIcon.online : metaIcon.place}${esc(placeDisplay)}</span>
        <span>${metaIcon.host}${esc(ev.host)}${ev.isDemo ? '' : ' 发起'}</span>
      </div>
      ${tagsHtml}
      ${ev.description ? `<p class="buddy-desc">${esc(ev.description)}</p>` : ''}
      ${ev.isDemo
        ? `<div class="event-footer event-footer-demo">
            <span class="hint">示例版面</span>
            <button type="button" class="outline-btn" data-clone-demo-event="${esc(ev.id)}">${isHelp ? '发个同款互助 ＋' : '发个同款搭子 ＋'}</button>
          </div>`
        : ev.hostIsMe
          ? `<div class="event-footer">
              <div class="line-actions" style="margin:0;gap:12px">
                ${qaBtn}
                <button type="button" class="text-btn" data-share-event="${esc(ev.id)}">${isHelp ? '分享卡' : '邀请卡'}</button>
              </div>
              <button type="button" class="primary-btn" data-coord-event="${esc(ev.id)}">管理与沟通${ev.messageCount ? ` (${ev.messageCount})` : ''}</button>
            </div>`
          : `<div class="event-footer">
              <div class="line-actions" style="margin:0;gap:10px">
                ${qaBtn}
                ${interestBtn}
                <button type="button" class="text-btn" data-share-event="${esc(ev.id)}">${isHelp ? '分享卡' : '邀请卡'}</button>
                ${ev.joined ? `<button type="button" class="text-btn" data-coord-event="${esc(ev.id)}">${isHelp ? '互助沟通' : (isOnline ? '组队沟通' : '集合沟通')}${ev.messageCount ? ` (${ev.messageCount})` : ''}</button>` : `<button type="button" class="text-btn" data-report-event="${esc(ev.id)}" data-report-title="${esc(ev.title)}">举报</button>`}
              </div>
              <button type="button" class="${ev.joined ? 'outline-btn' : 'primary-btn'} ${isHelp && !ev.joined ? (isOffer ? 'help-cta-offer' : 'help-cta-ask') : ''}" data-event="${esc(ev.id)}" ${isFull ? 'disabled' : ''}>${guestCtaText}</button>
            </div>`}
      ${qaOpen ? `<div class="buddy-qa-slot" data-buddy-qa-slot="${esc(ev.id)}"></div>` : ''}
    </article>`;
  };

  if (!events.length) {
    if (state.eventCategory && inScope.length) {
      const catIsHelp = HELP_CATEGORIES.includes(state.eventCategory);
      $('eventsList').innerHTML = `<div class="invites-empty"><div><h2>当前暂无「${esc(state.eventCategory)}」${catIsHelp ? '互助' : '搭子'}</h2><p>还有 ${inScope.length} 条其他分类正在招募中，也可以直接发一条。</p></div><div class="invite-options"><button type="button" class="primary-btn" id="emptyCreateCatBtn">＋ 发条${esc(state.eventCategory)}</button><button type="button" class="outline-btn" data-clear-event-cat>查看全部分类 (${inScope.length})</button></div></div>`;
      $('emptyCreateCatBtn')?.addEventListener('click', () => openEventForm(null, {
        kind: catIsHelp ? 'help' : 'buddy',
        direction: 'ask',
        reward: catIsHelp ? (state.eventCategory === '拼车顺风' ? 'AA 油费' : '请喝咖啡奶茶') : '',
        mode: !catIsHelp && (state.buddyMode === 'online' || ['荷语学习', '自习求职', '游戏开黑'].includes(state.eventCategory)) ? 'online' : 'offline',
        scheduleType: catIsHelp ? (state.eventCategory === '拼车顺风' ? 'fixed' : 'flexible') : (['荷语学习', '自习求职', '游戏开黑'].includes(state.eventCategory) ? 'flexible' : 'fixed'),
        category: state.eventCategory,
        capacity: catIsHelp ? (state.eventCategory === '拼车顺风' ? 3 : 2) : 4,
      }));
      return;
    }
    const alternatives = [];
    if (state.helpDirection && filterCommunityBuddies(state.events, { mode: 'help', period: cityPeriod, city: selectedCity, now }).length) {
      alternatives.push('<button type="button" class="outline-btn" data-clear-event-cat>查看全部求助与可帮</button>');
    }
    if (state.buddyMode !== 'all' && filterCommunityBuddies(state.events, { mode: 'all', period: 'all', city: selectedCity, now }).length) {
      alternatives.push(filterLink('查看全部搭子与互助', { mode: 'all', period: 'all', source: 'community' }));
    }
    if (cityPeriod !== 'all' && filterCommunityBuddies(state.events, { mode: state.buddyMode, period: 'all', city: selectedCity, now }).length) {
      alternatives.push(filterLink('查看全部时间', { period: 'all', mode: state.buddyMode, source: 'community' }));
    }
    if (state.buddyMode !== 'online' && selectedCity !== 'all' && filterCommunityBuddies(state.events, { mode: state.buddyMode, period: 'all', city: 'all', now }).length) {
      alternatives.push(filterLink('查看全部荷兰城市', { city: 'all', period: 'all', mode: state.buddyMode, source: 'community' }));
    }
    if (!alternatives.length && !state.eventCategory && !state.events.length) {
      const allDemos = buildDemoEvents();
      let demos;
      if (state.buddyMode === 'help') {
        demos = allDemos.filter(d => d.kind === 'help' && (!state.helpDirection || d.direction === state.helpDirection));
      } else if (state.buddyMode === 'buddy') {
        demos = allDemos.filter(d => d.kind !== 'help');
      } else if (state.buddyMode === 'online') {
        demos = allDemos.filter(d => d.mode === 'online');
      } else if (state.buddyMode === 'offline') {
        demos = allDemos.filter(d => d.mode === 'offline').slice(0, 3);
      } else {
        demos = allDemos.slice(0, 3);
      }
      if (demos.length) {
        $('eventsList').innerHTML = demos.map(renderCard).join('');
        return;
      }
    }
    const scopeLabel = state.buddyMode === 'online' || selectedCity === 'online' ? '全荷线上' : (cityLabels[selectedCity] || '当前范围');
    const isHelpMode = state.buddyMode === 'help';
    const createCta = isHelpMode
      ? '<button type="button" class="primary-btn" data-buddy-template="borrow">＋ 发布一条互助</button>'
      : '<button type="button" class="primary-btn" data-buddy-template="dutch">＋ 发起搭子</button>';
    const prompts = `${createCta}<button type="button" class="outline-btn" data-open-city-info>去逛城市活动</button>`;
    $('eventsList').innerHTML = `<div class="invites-empty"><div><h2>${esc(scopeLabel)} · ${esc(periodNames[cityPeriod] || '近期')}暂无${isHelpMode ? '互助' : '搭子'}</h2><p>${alternatives.length ? '可切换板块或范围查看，也可以立即发一条。' : '发个搭子或同城互助，让附近荷友看到你。'}</p></div><div class="invite-options">${alternatives.length ? `${createCta}${alternatives.join('')}` : prompts}</div></div>`;
    return;
  }

  $('meetupHelp').hidden = false;
  $('eventsList').innerHTML = events.map(renderCard).join('');
  mountOpenBuddyQaSlots();
}

function syncBuddySocialDom(eventId) {
  const eng = getCachedEngagement('event', eventId);
  const qaCount = Number(eng.comments || 0);
  const interestCount = Number(eng.reactions?.interest || 0);
  const interested = eng.mine.has('interest');
  const ev = state.events.find(x => x.id === eventId);
  const isFull = ev && !ev.joined && ev.count >= ev.capacity;
  const isHelp = ev && isHelpEvent(ev);
  document.querySelectorAll(`[data-toggle-buddy-qa="${CSS.escape(eventId)}"]`).forEach(btn => {
    btn.innerHTML = `${ICON_CHAT}<span>问一句${qaCount > 0 ? ` (${qaCount})` : ''}</span>`;
  });
  document.querySelectorAll(`[data-interest-event="${CSS.escape(eventId)}"]`).forEach(btn => {
    btn.classList.toggle('active', interested);
    btn.setAttribute('aria-pressed', String(interested));
    const label = isHelp ? '帮顶' : (isFull ? '蹲同类' : '感兴趣');
    btn.innerHTML = `${ICON_SPARK}<span>${label}${interestCount > 0 ? ` ${interestCount}` : ''}</span>`;
  });
}

function mountOpenBuddyQaSlots() {
  $('eventsList')?.querySelectorAll('[data-buddy-qa-slot]').forEach(slot => {
    const id = slot.dataset.buddyQaSlot;
    const ev = state.events.find(x => x.id === id);
    if (!ev) return;
    mountCommentThread(slot, {
      targetType: 'event_q',
      targetId: id,
      engagementType: 'event',
      targetLabel: ev.title,
      hostBadge: '发起人',
      emptyText: '报名前想先确认节奏、水平或时间？公开问发起人一句吧',
      placeholder: '公开问发起人一句（报名前可见）…',
      submitLabel: '提问',
      variant: 'compact',
      requireAuth,
      onReport: openReportModal,
      toast,
      onCountChange: () => syncBuddySocialDom(id),
    });
  });
}

function beginRsvp(id) {
  if (!requireAuth(() => beginRsvp(id))) return;
  const event = state.events.find(ev => ev.id === id);
  if (!event) return;
  state.currentEvent = event;
  const isHelp = isHelpEvent(event);
  if ($('rsvpHeading')) $('rsvpHeading').textContent = isHelp ? `${helpActionLabel(event)}` : '报名参加';
  if ($('rsvpDesc')) {
    $('rsvpDesc').textContent = isHelp
      ? '邮箱不公开；确认后立即解锁发起人联络暗号，并可在站内留言约定细节。'
      : '邮箱不公开；报名后解锁联络暗号与站内沟通，改期自动邮件提醒。';
  }
  if ($('confirmRsvp')) $('confirmRsvp').textContent = isHelp ? '确认对接并解锁联络' : '确认报名';
  $('rsvpName').value = nickname();
  showModal('rsvpModal');
}

async function openEventCoord(eventOrId) {
  if (!requireAuth(() => openEventCoord(eventOrId))) return;
  const id = typeof eventOrId === 'string' ? eventOrId : eventOrId.id;
  let ev = typeof eventOrId === 'object' ? eventOrId : state.events.find(x => x.id === id) || state.myEvents.find(x => x.id === id);
  try {
    if (!ev) ev = (await api('event', 'GET', null, true, { id })).event;
    const coord = await api('eventMessages', 'GET', null, true, { eventId: id });
    state.coordEvent = { ...ev, contactHint: coord.contactHint || '' };
    const isOnline = ev.mode === 'online' || ev.city === 'online';
    const isFlex = ev.scheduleType === 'flexible';
    const isHelp = isHelpEvent(ev);
    $('coordHeading').textContent = ev.title;
    $('coordMeta').textContent = `${eventScheduleText(ev, dateText)}${isFlex ? '' : '（荷兰时间）'} · ${eventPlace(ev, true)}${isHelp && ev.reward ? ` · ${ev.reward}` : ''}${coord.cancelled ? (isHelp ? ' · 【已结束】' : ' · 【已取消】') : ''}`;
    $('coordCalendarBtn').hidden = Boolean(coord.cancelled || isFlex);
    const contactBox = $('coordContactBox');
    if (coord.cancelled) {
      contactBox.hidden = false;
      contactBox.innerHTML = `<strong>${isHelp ? '该互助已关闭' : '本次邀约已取消'}</strong><span>${esc(coord.cancelReason || (isHelp ? '发起人已关闭该条互助。' : '发起人已取消本次邀约。'))}</span>`;
    } else if (coord.contactHint) {
      contactBox.hidden = false;
      contactBox.innerHTML = `<strong>${isHelp ? '发起人预留的联络方式（仅已对接成员可见）' : (isOnline ? '发起人预留的线上联络 / 房间入口（仅报名成员可见）' : '发起人预留的集合联络方式（仅报名成员可见）')}</strong><span class="preserve-lines">${esc(coord.contactHint)}</span>`;
    } else {
      contactBox.hidden = false;
      contactBox.innerHTML = `<strong>${isHelp ? '站内互助沟通' : (isOnline ? '组队沟通' : '集合方式')}</strong><span>${isHelp ? '可在下方留言区确认借还时间、路线、押金或宠物照看细节，也可以交换微信号。' : (isOnline ? '可在下方留言区交换微信号、Discord 或约定上线时间。' : '请按上方时间地点碰头，也可在下方留言区直接联系发起人和同行伙伴。')}</span>`;
    }
    const attendeesBox = $('coordAttendeesBox');
    if (Array.isArray(coord.attendees)) {
      const totalJoined = coord.attendees.length + 1;
      attendeesBox.hidden = false;
      const headText = isHelp
        ? (coord.attendees.length ? `已对接邻友（${coord.attendees.length} 人响应）` : '等待热心邻友响应')
        : `当前成员（${totalJoined} / ${ev.capacity} 人，含发起人）`;
      attendeesBox.innerHTML = `<strong>${headText}</strong><div class="attendee-pills"><span class="pill mode-online">${esc(ev.host)} · 发起人</span>${coord.attendees.length ? coord.attendees.map(a => `<span class="pill">${esc(a.nickname)}</span>`).join('') : `<span class="hint">${isHelp ? '可点卡片「分享卡」转发到同城微信群' : '欢迎分享邀请卡约伴加入'}</span>`}</div>`;
    } else {
      attendeesBox.hidden = true;
      attendeesBox.innerHTML = '';
    }
    const hostTools = $('coordHostTools');
    if (ev.hostIsMe && !coord.cancelled) {
      hostTools.hidden = false;
      hostTools.innerHTML = `<button type="button" class="outline-btn" id="coordEditBtn">${isHelp ? '修改详情 / 酬谢 / 联络方式' : '修改时间/方式/联络暗号'}</button><button type="button" class="text-btn danger" id="coordCancelBtn">${isHelp ? '标记已搞定 / 关闭' : '取消并邮件通知'}</button>`;
      $('coordEditBtn').onclick = () => { hideModal('eventCoordModal'); openEventForm(null, null, { ...ev, contactHint: coord.contactHint }); };
      $('coordCancelBtn').onclick = () => promptCancelEvent(ev.id, isHelp);
    } else {
      hostTools.hidden = true;
      hostTools.innerHTML = '';
    }
    $('coordReplyForm').hidden = Boolean(coord.cancelled);
    renderCoordMessages(coord.messages || []);
    showModal('eventCoordModal');
  } catch (error) {
    toast(error.message);
  }
}

$('coordCalendarBtn').addEventListener('click', () => {
  const ev = state.coordEvent;
  if (!ev || ev.scheduleType === 'flexible') return;
  downloadCalendarIcs({
    uid: `meetup-${ev.id}`,
    title: ev.title,
    startsAt: ev.startsAt,
    location: eventPlace(ev, true),
    description: [
      `发起人：${ev.host}`,
      ev.contactHint ? `集合联络：${ev.contactHint}` : '',
      ev.description || '',
    ].filter(Boolean).join('\n'),
    url: eventShareLink(ev.id),
  }, `荷包邀约-${ev.title.slice(0, 20)}.ics`);
  toast('已生成日历文件 (.ics)，打开即可加入手机日历');
});

function renderCoordMessages(messages) {
  const box = $('coordMessages');
  if (!messages.length) {
    box.innerHTML = '<p class="coord-empty">还没有留言。约定细节、交换联系方式或临时调整时间，都可以在这里说一声。</p>';
    return;
  }
  box.innerHTML = messages.map(m => `<div class="message-bubble ${m.fromMe ? 'mine' : ''}"><strong>${esc(m.nickname)}${m.isHost ? '（发起人）' : ''}</strong> · ${esc(dateText(m.createdAt))}<div class="preserve-lines">${esc(m.content)}</div></div>`).join('');
  box.scrollTop = box.scrollHeight;
}

$('coordReplyForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!state.coordEvent) return;
  const input = $('coordMessageInput');
  const content = input.value.trim();
  if (!content) return;
  const btn = e.target.querySelector('[type=submit]');
  setBusy(btn, true, '发送中…');
  try {
    await api('sendEventMessage', 'POST', { eventId: state.coordEvent.id, content });
    input.value = '';
    const coord = await api('eventMessages', 'GET', null, true, { eventId: state.coordEvent.id });
    renderCoordMessages(coord.messages || []);
    loadEvents();
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(btn, false);
  }
});

async function promptCancelEvent(eventId, isHelp = false) {
  if (!requireAuth()) return;
  const reason = await askDialog({
    title: isHelp ? '标记已搞定并关闭？' : '取消这场邀约？',
    message: isHelp ? '关闭后会从公开列表下架，并自动邮件告知已对接的邻友。' : '取消后系统会自动向所有已报名成员发送邮件通知。',
    inputLabel: isHelp ? '结贴说明（会附在通知邮件中）' : '取消原因（会附在通知邮件中）',
    inputPlaceholder: isHelp ? '例如：已经顺利借到 / 座位已拼齐，感谢大家！' : '例如：临时改期下周 / 人数凑齐另约',
    inputValue: isHelp ? '已搞定，感谢热心荷友！' : '因临时安排调整取消，抱歉！',
    confirmText: isHelp ? '确认关闭' : '确认取消',
    danger: !isHelp,
  });
  if (reason === null) return;
  try {
    await api('cancelEvent', 'POST', { eventId, reason });
    hideModal('eventCoordModal');
    toast(isHelp ? '已标记完成并关闭该条互助' : '邀约已取消，已邮件通知报名成员');
    loadEvents();
    if (state.activeTab === 'mine') loadMine();
  } catch (error) {
    toast(error.message);
  }
}

$('eventsList').addEventListener('click', async e => {
  const qaToggle = e.target.closest('[data-toggle-buddy-qa]');
  if (qaToggle) {
    const id = qaToggle.dataset.toggleBuddyQa;
    if (state.openBuddyQa.has(id)) state.openBuddyQa.delete(id);
    else state.openBuddyQa.add(id);
    renderEvents();
    if (state.openBuddyQa.has(id)) {
      $('eventsList').querySelector(`[data-buddy-qa-slot="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    return;
  }
  const intBtn = e.target.closest('[data-interest-event]');
  if (intBtn) {
    const id = intBtn.dataset.interestEvent;
    const ev = state.events.find(x => x.id === id);
    const isHelp = ev && isHelpEvent(ev);
    toggleReaction('event', id, 'interest').then(res => {
      syncBuddySocialDom(id);
      toast(res.active ? (isHelp ? '已帮顶，让更多同城荷友看到' : '已标记感兴趣，让发起人看到你的热情') : '已取消标记');
    }).catch(err => {
      syncBuddySocialDom(id);
      toast(err.message || '操作失败');
    });
    syncBuddySocialDom(id);
    return;
  }
  const cloneDemo = e.target.closest('[data-clone-demo-event]');
  if (cloneDemo) {
    const demo = buildDemoEvents().find(x => x.id === cloneDemo.dataset.cloneDemoEvent);
    if (demo) {
      openEventForm(null, {
        kind: demo.kind || 'buddy',
        direction: demo.direction || 'ask',
        reward: demo.reward || '',
        mode: demo.mode,
        scheduleType: demo.scheduleType,
        scheduleNote: demo.scheduleNote,
        title: demo.title.replace(/^周[六日](早|下午|晚)\s*|^周[六日]\s*/, '周末'),
        category: demo.category,
        place: demo.mode === 'online' ? demo.place : demo.place,
        capacity: demo.capacity,
        tags: demo.tags,
      });
    }
    return;
  }
  const share = e.target.closest('[data-share-event]');
  if (share) {
    const ev = state.events.find(x => x.id === share.dataset.shareEvent);
    if (!ev) return;
    try {
      const { canvas, url } = await createEventPoster(ev);
      trackEvent('poster_generate');
      const isOnline = ev.mode === 'online' || ev.city === 'online';
      const isFlex = ev.scheduleType === 'flexible';
      const isHelp = isHelpEvent(ev);
      const prefix = isHelp ? `【${ev.direction === 'offer' ? '可帮' : '求助'}·${ev.category}】` : (isOnline ? '【线上找搭子】' : '');
      $('eventShareText').value = `${prefix}${ev.title}\n🕒 ${eventScheduleText(ev, dateText)}${isFlex ? '' : '（荷兰时间）'}\n${isOnline ? '💻' : '📍'} ${eventPlace(ev)}${isHelp && ev.reward ? `\n🎁 ${ev.reward}` : ''}\n查看详情与对接：${url}`;
      $('eventShareText').hidden = true;
      $('copyEventShare').textContent = isHelp ? '复制互助文案' : '复制邀请文案';
      $('copyEventShare').hidden = false;
      $('posterHeading').textContent = isHelp ? '分享同城互助卡' : '分享搭子邀请卡';
      await presentPosterModal(canvas, {
        fileName: isHelp ? '荷包-同城互助.jpg' : '荷包-找搭子邀请.jpg',
        altText: isHelp ? '同城互助分享海报与二维码' : '搭子邀请海报与报名二维码',
        isListingPoster: false,
        hintText: isHelp ? '保存海报或复制文案发到同城微信群，更快找到热心邻友。' : '保存海报图片或点「复制邀请文案」，即可发给朋友约伴。',
      });
    } catch (error) { toast(error.message); }
    return;
  }
  const coordBtn = e.target.closest('[data-coord-event],[data-attendees]');
  if (coordBtn) {
    openEventCoord(coordBtn.dataset.coordEvent || coordBtn.dataset.attendees);
    return;
  }
  const editBtn = e.target.closest('[data-edit-event]');
  if (editBtn) {
    const ev = state.events.find(x => x.id === editBtn.dataset.editEvent);
    if (ev) openEventForm(null, null, ev);
    return;
  }
  const reportBtn = e.target.closest('[data-report-event]');
  if (reportBtn) {
    openReportModal({ targetType: 'event', targetId: reportBtn.dataset.reportEvent, label: `搭子互助「${reportBtn.dataset.reportTitle || ''}」` });
    return;
  }
  const cancel = e.target.closest('[data-cancel-event]');
  if (cancel) {
    const ev = state.events.find(x => x.id === cancel.dataset.cancelEvent);
    promptCancelEvent(cancel.dataset.cancelEvent, Boolean(ev && isHelpEvent(ev)));
    return;
  }
  const button = e.target.closest('[data-event]');
  if (!button) return;
  const event = state.events.find(ev => ev.id === button.dataset.event);
  if (!event) return;
  const isHelp = isHelpEvent(event);
  if (event.joined) {
    if (!requireAuth()) return;
    const ok = await askDialog({
      title: isHelp ? '取消本次互助对接？' : '取消报名？',
      message: isHelp ? `取消「${event.title}」的对接后，名额将重新开放，并邮件告知发起人。` : `取消「${event.title}」的报名后，空位将重新开放，并邮件告知发起人。`,
      confirmText: isHelp ? '确认取消对接' : '确认取消报名',
      danger: true,
    });
    if (!ok) return;
    try { await api('cancelRsvp', 'POST', { eventId: event.id }); toast(isHelp ? '已取消对接' : '已取消报名'); loadEvents(); }
    catch (error) { toast(error.message); }
    return;
  }
  beginRsvp(event.id);
});

$('confirmRsvp').addEventListener('click', async () => {
  const name = $('rsvpName').value.trim();
  if (!state.currentEvent || !name) { toast('请输入你的称呼'); return; }
  const isHelp = isHelpEvent(state.currentEvent);
  const button = $('confirmRsvp');
  setBusy(button, true, isHelp ? '提交中…' : '报名中…');
  try {
    const targetId = state.currentEvent.id;
    await api('rsvp', 'POST', { eventId: targetId, nickname: name });
    localStorage.setItem('delft_nickname', name);
    trackEvent('event_rsvp');
    hideModal('rsvpModal');
    toast(isHelp ? '对接成功！已解锁联络方式与站内沟通' : '加入成功！已解锁联络方式与组队沟通');
    await loadEvents();
    openEventCoord(targetId);
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(button, false);
  }
});

$('openCreateEvent')?.addEventListener('click', () => openEventForm(null, { kind: 'buddy', blankKindOnly: true }));
$('openCreateHelp')?.addEventListener('click', () => openEventForm(null, { kind: 'help', blankKindOnly: true }));
$('openCreateOnline')?.addEventListener('click', () => openEventForm(null, {
  kind: 'buddy', mode: 'online', scheduleType: 'flexible', category: '荷语学习', place: '微信语音 / Discord', capacity: 4, tags: ['新手友好', '长期搭子'],
}));
$('createEventForm').addEventListener('input', () => { if (!state.editingEventId) eventDraftTouched = true; });
$('closeCreateEvent').addEventListener('click', () => hideModal('createEventBox'));
$('createEventForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!requireAuth(() => $('createEventForm').requestSubmit())) return;
  const form = e.target;
  const kind = form.elements.kind.value === 'help' ? 'help' : 'buddy';
  const isHelp = kind === 'help';
  const direction = isHelp ? (form.elements.direction.value === 'offer' ? 'offer' : 'ask') : '';
  const reward = isHelp ? String(form.elements.reward.value || '').trim() : '';
  const mode = form.elements.mode.value === 'online' ? 'online' : 'offline';
  const scheduleType = form.elements.scheduleType.value === 'flexible' ? 'flexible' : 'fixed';
  let startsAtIso = '';
  if (scheduleType === 'fixed') {
    try { startsAtIso = amsterdamInstant(form.elements.startsAt.value).toISOString(); }
    catch (error) { toast(error.message); return; }
  } else if (!form.elements.scheduleNote.value.trim() || form.elements.scheduleNote.value.trim().length < 2) {
    toast(isHelp ? '请填写大致时间或借还周期' : '请填写约定频率或时间说明');
    form.elements.scheduleNote.focus();
    return;
  }
  const button = $('submitEventBtn');
  setBusy(button, true, state.editingEventId ? '保存中…' : '发布中…');
  try {
    if (state.editingEventId) {
      await api('updateEvent', 'POST', {
        eventId: state.editingEventId,
        ...(scheduleType === 'fixed' ? { startsAt: startsAtIso } : { scheduleNote: form.elements.scheduleNote.value, validDays: Number(form.elements.validDays.value || 30) }),
        capacity: Number(form.elements.capacity.value),
        place: form.elements.place.value,
        contactHint: form.elements.contactHint.value,
        description: form.elements.description.value,
        reward,
        tags: state.eventTags,
      });
      hideModal('createEventBox');
      toast(isHelp ? '互助详情已更新，已邮件提醒对接成员' : '搭子安排已更新，已发邮件提醒报名成员');
      loadEvents();
      if (state.activeTab === 'mine') loadMine();
      return;
    }
    const cityVal = mode === 'online' ? 'online' : form.elements.city.value;
    const hostVal = form.elements.host.value;
    await api('createEvent', 'POST', {
      kind,
      direction,
      reward,
      mode,
      scheduleType,
      scheduleNote: scheduleType === 'flexible' ? form.elements.scheduleNote.value : '',
      validDays: scheduleType === 'flexible' ? Number(form.elements.validDays.value || 30) : undefined,
      city: cityVal,
      title: form.elements.title.value,
      host: hostVal,
      category: form.elements.category.value,
      startsAt: startsAtIso,
      capacity: Number(form.elements.capacity.value),
      place: form.elements.place.value,
      contactHint: form.elements.contactHint.value,
      description: form.elements.description.value,
      tags: state.eventTags,
    });
    trackEvent('event_create');
    localStorage.setItem('delft_nickname', hostVal);
    hideModal('createEventBox');
    form.reset();
    syncEventFormKind('buddy');
    syncEventFormDirection('ask');
    syncEventFormReward('');
    syncEventFormMode('offline');
    syncEventFormSchedule('fixed');
    syncEventFormTags([]);
    eventDraftTouched = false;
    $('sourceEventNote').hidden = true;
    toast(isHelp ? '互助已发布！可点「分享卡」转发到同城群' : '搭子已发布！可点「邀请卡」发到微信群');
    if (state.activeTab !== 'events') await tab('events', { updateUrl: false });
    changeDiscovery({
      source: 'community',
      mode: isHelp ? 'help' : 'buddy',
      city: mode === 'online' ? selectedCity : cityVal,
      period: 'all',
    });
    loadEvents();
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(button, false);
  }
});

// ---- My inventory, RSVPs, messages & admin console ----
let mineView = 'listings';
function renderMineView() {
  if (mineView === 'admin' && !state.isAdmin) mineView = 'listings';
  for (const [view, id] of [['listings', 'myListings'], ['events', 'myEvents'], ['messages', 'myMessages'], ['interactions', 'myInteractions'], ['admin', 'myAdmin']]) {
    if ($(id)) $(id).hidden = view !== mineView;
  }
  $('mineSwitch').querySelectorAll('button').forEach(button => {
    const active = button.dataset.mineView === mineView;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  if (mineView === 'messages' && state.unreadCount > 0 && token()) {
    api('markRead', 'POST', {}).then(res => updateUnreadBadges(res.unreadCount)).catch(() => {});
  }
  if (mineView === 'admin' && state.isAdmin && token()) {
    loadAdminOverview();
  }
}

$('mineSwitch').addEventListener('click', e => {
  const button = e.target.closest('[data-mine-view]');
  if (button) { mineView = button.dataset.mineView; renderMineView(); }
});

async function loadAdminOverview() {
  const host = $('myAdmin');
  if (!host || !state.isAdmin || !token()) return;
  host.innerHTML = '<div class="skeleton-card" aria-hidden="true"><div class="skeleton-line short"></div><div class="skeleton-line tall"></div><div class="skeleton-line medium"></div></div>';
  try {
    const data = await api('adminOverview');
    const t = data.totals || {};

    // Aggregate 14-day source attribution table
    const bySource = new Map();
    for (const row of data.sources || []) {
      const s = bySource.get(row.source) || { source: row.source, pv: 0, auth: 0, sell: 0, learn: 0, msg: 0 };
      if (row.event === 'page_view') s.pv += row.hits;
      else if (row.event === 'auth_success') s.auth += row.hits;
      else if (row.event === 'listing_publish' || row.event === 'event_create') s.sell += row.hits;
      else if (row.event === 'a2_practice' || row.event === 'a2_ai_grade' || row.event === 'dutch_roleplay' || row.event === 'news_read') s.learn += row.hits;
      else if (row.event === 'inquiry_send' || row.event === 'event_rsvp') s.msg += row.hits;
      bySource.set(row.source, s);
    }
    const sourceRows = [...bySource.values()].sort((a, b) => (b.pv + b.auth * 3) - (a.pv + a.auth * 3));

    // Aggregate 14-day daily funnel table
    const byDay = new Map();
    for (const row of data.metrics || []) {
      const d = byDay.get(row.day) || { day: row.day, pv: 0, auth: 0, pub: 0, a2: 0, ai: 0, news: 0, poster: 0, msg: 0 };
      if (row.event === 'page_view') d.pv += row.hits;
      else if (row.event === 'auth_success') d.auth += row.hits;
      else if (row.event === 'listing_publish') d.pub += row.hits;
      else if (row.event === 'a2_practice') d.a2 += row.hits;
      else if (row.event === 'a2_ai_grade' || row.event === 'dutch_roleplay') d.ai += row.hits;
      else if (row.event === 'news_read') d.news += row.hits;
      else if (row.event === 'poster_generate' || row.event === 'study_poster') d.poster += row.hits;
      else if (row.event === 'inquiry_send') d.msg += row.hits;
      byDay.set(row.day, d);
    }
    const dayRows = [...byDay.values()].sort((a, b) => b.day.localeCompare(a.day));

    const latestOfficialIso = (feedEvents || [])
      .map(e => e.startsAt)
      .filter(Boolean)
      .sort()
      .slice(-1)[0] || '';
    const officialDaysLeft = latestOfficialIso ? Math.ceil((Date.parse(latestOfficialIso) - Date.now()) / 86400000) : 0;
    const officialNote = latestOfficialIso
      ? ` · 城市活动已排至 ${latestOfficialIso.slice(0, 10)}${officialDaysLeft <= 21 ? '（临近到期，建议更新 events-feed.json）' : ''}`
      : '';

    host.innerHTML = `
      <div class="paper-card admin-card">
        <div class="admin-head-bar">
          <div><h2>站点运行总览</h2><p class="hint">每日简报最新期：${esc(t.latestNewsDay || '尚未生成（当前展示样刊）')}${esc(officialNote)}</p></div>
          <div class="admin-row-actions">
            <button type="button" class="outline-btn" data-admin-op="refreshDailyNews">拉取/刷新今日荷语简报</button>
            <button type="button" class="text-btn" data-admin-reload>刷新数据</button>
          </div>
        </div>
        <div class="admin-kpis">
          <div class="admin-kpi"><span>注册用户</span><strong>${t.users ?? 0}</strong></div>
          <div class="admin-kpi"><span>14天在售清单</span><strong>${t.activeListings ?? 0}</strong></div>
          <div class="admin-kpi"><span>进行中邀约</span><strong>${t.upcomingEvents ?? 0}</strong></div>
          <div class="admin-kpi ${t.openReports ? 'warn' : ''}"><span>待处理举报</span><strong>${t.openReports ?? 0}</strong></div>
          <div class="admin-kpi"><span>今日 AI 调用</span><strong>${t.aiHitsToday ?? 0}</strong></div>
          <div class="admin-kpi"><span>荷语简报期数</span><strong>${t.newsEditions ?? 0}</strong></div>
        </div>
      </div>

      <div class="paper-card admin-card">
        <h2>近 14 天渠道来源归因（?from= / ?utm_source=）</h2>
        ${sourceRows.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>渠道来源</th><th>访问</th><th>登录</th><th>发布</th><th>荷语学习</th><th>互动</th></tr></thead><tbody>${sourceRows.map(s => `<tr><td><strong>${esc(s.source)}</strong></td><td>${s.pv}</td><td>${s.auth}</td><td>${s.sell}</td><td>${s.learn}</td><td>${s.msg}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">暂无带渠道参数的访问数据。拉新时可附带 ?from=xhs / ?from=delft_wx 追踪各群转化。</p>'}
      </div>

      <div class="paper-card admin-card">
        <h2>近 14 天每日核心漏斗</h2>
        ${dayRows.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>日期</th><th>访问</th><th>登录</th><th>发闲置</th><th>A2练题</th><th>AI批改</th><th>简报</th><th>海报/战报</th><th>私信</th></tr></thead><tbody>${dayRows.map(d => `<tr><td>${esc(d.day)}</td><td>${d.pv}</td><td>${d.auth}</td><td>${d.pub}</td><td>${d.a2}</td><td>${d.ai}</td><td>${d.news}</td><td>${d.poster}</td><td>${d.msg}</td></tr>`).join('')}</tbody></table></div>` : '<p class="hint">暂无统计数据</p>'}
      </div>

      <div class="paper-card admin-card">
        <h2>社区举报处理（${(data.reports || []).length}）</h2>
        ${(data.reports || []).length ? data.reports.map(r => `<div class="admin-report ${r.status === 'resolved' ? 'resolved' : ''}">
          <div class="event-top"><span class="pill ${r.status === 'resolved' ? 'gray' : ''}">${r.status === 'resolved' ? '已处理' : '待处理'} · ${esc(r.targetType)}</span><span class="hint">${esc(dateText(r.createdAt))}</span></div>
          <p><strong>${esc(r.reason)}</strong>${r.targetTitle ? ` · 对象：「${esc(r.targetTitle)}」` : ` · ID: ${esc(r.targetId)}`}</p>
          ${r.detail ? `<p class="hint preserve-lines">${esc(r.detail)}</p>` : ''}
          <div class="admin-row-actions">
            ${r.targetType === 'listing' ? `<a class="text-btn" href="/market?item=${encodeURIComponent(r.targetId)}" target="_blank" rel="noopener">查看 ↗</a><button type="button" class="outline-btn danger" data-admin-op="deleteListing" data-target-id="${esc(r.targetId)}">下架闲置</button>` : ''}
            ${r.targetType === 'event' ? `<button type="button" class="outline-btn danger" data-admin-op="cancelEvent" data-target-id="${esc(r.targetId)}">取消活动</button>` : ''}
            ${r.targetType === 'comment' ? `<button type="button" class="outline-btn danger" data-admin-op="deleteComment" data-target-id="${esc(r.targetId)}">删除评论</button>` : ''}
            ${r.targetOwnerId ? `<button type="button" class="text-btn danger" data-admin-op="banUser" data-target-id="${esc(r.targetOwnerId)}">封禁发布者</button>` : ''}
            ${r.status !== 'resolved' ? `<button type="button" class="text-btn" data-admin-op="resolveReport" data-target-id="${esc(r.id)}">标记已处理</button>` : ''}
          </div>
        </div>`).join('') : '<p class="hint">当前没有社区举报，社区很干净。</p>'}
      </div>

      <div class="paper-card admin-card">
        <h2>最近发布巡检（闲置 ${(data.recentListings || []).length} · 邀约 ${(data.recentEvents || []).length}）</h2>
        <div class="stack">${(data.recentListings || []).map(l => `<div class="my-item"><span class="my-item-name"><a href="/market?item=${encodeURIComponent(l.id)}" target="_blank" rel="noopener">${esc(l.title)} ↗</a><small class="hint">${esc(cities[l.city] || l.city)} · ${esc(l.seller)} · ${l.availableCount}件在售</small></span><div class="admin-row-actions"><button type="button" class="text-btn danger" data-admin-op="deleteListing" data-target-id="${esc(l.id)}">下架</button><button type="button" class="text-btn danger" data-admin-op="banUser" data-target-id="${esc(l.ownerId)}">封号</button></div></div>`).join('')}${(data.recentEvents || []).map(ev => `<div class="my-item"><span class="my-item-name"><strong>[邀约] ${esc(ev.title)}</strong><small class="hint">${esc(cities[ev.city] || ev.city)} · ${esc(ev.host)} · ${esc(dateText(ev.startsAt))}</small></span><div class="admin-row-actions"><button type="button" class="text-btn danger" data-admin-op="cancelEvent" data-target-id="${esc(ev.id)}">取消</button><button type="button" class="text-btn danger" data-admin-op="banUser" data-target-id="${esc(ev.hostId)}">封号</button></div></div>`).join('')}</div>
      </div>

      <div class="paper-card admin-card">
        <h2>用户反馈与建议（${(data.feedback || []).length}）</h2>
        ${(data.feedback || []).length ? data.feedback.map(f => `<div class="admin-report">
          <div class="event-top"><span class="pill">${esc(f.category)}</span><span class="hint">${esc(dateText(f.createdAt))}${f.page ? ` · ${esc(f.page)}` : ''}</span></div>
          <p class="preserve-lines">${esc(f.content)}</p>
          ${f.contact ? `<p class="hint">联系：${esc(f.contact)}</p>` : ''}
        </div>`).join('') : '<p class="hint">还没有收到用户反馈。</p>'}
      </div>

      ${(data.bannedUsers || []).length ? `<div class="paper-card admin-card"><h2>已封禁账号（${data.bannedUsers.length}）</h2>${data.bannedUsers.map(b => `<div class="my-item"><span>${esc(b.email || b.userId)} <small class="hint">${esc(b.reason)}</small></span><button type="button" class="outline-btn" data-admin-op="unbanUser" data-target-id="${esc(b.userId)}">解除封禁</button></div>`).join('')}</div>` : ''}
    `;
  } catch (error) {
    host.innerHTML = `<div class="empty-state error-state"><h3>${esc(error.message)}</h3><button type="button" class="outline-btn" data-admin-reload>重试</button></div>`;
  }
}

$('myAdmin')?.addEventListener('click', async e => {
  if (e.target.closest('[data-admin-reload]')) { loadAdminOverview(); return; }
  const btn = e.target.closest('[data-admin-op]');
  if (!btn) return;
  const op = btn.dataset.adminOp;
  const targetId = btn.dataset.targetId || '';
  if (op === 'refreshDailyNews') {
    setBusy(btn, true, '拉取生成中…');
    try {
      const res = await api('adminModerate', 'POST', { op: 'refreshDailyNews', force: true });
      toast(`每日荷语简报已更新（${res.day} · 共 ${res.count} 条）`);
      loadAdminOverview();
    } catch (error) { toast(error.message); }
    finally { setBusy(btn, false); }
    return;
  }
  if (op === 'resolveReport') {
    try { await api('adminModerate', 'POST', { op: 'resolveReport', reportId: targetId }); toast('已标记处理'); loadAdminOverview(); }
    catch (error) { toast(error.message); }
    return;
  }
  if (op === 'deleteComment') {
    try { await api('adminModerate', 'POST', { op: 'deleteComment', commentId: targetId }); toast('已删除违规评论'); loadAdminOverview(); }
    catch (error) { toast(error.message); }
    return;
  }
  if (op === 'deleteListing') {
    const ok = await askDialog({ title: '下架该闲置清单？', message: '将立即删除该清单、关联私信与图片，并关闭相关举报。', confirmText: '确认下架', danger: true });
    if (!ok) return;
    try { await api('adminModerate', 'POST', { op: 'deleteListing', listingId: targetId }); toast('已下架违规闲置'); loadAdminOverview(); }
    catch (error) { toast(error.message); }
    return;
  }
  if (op === 'cancelEvent') {
    const reason = await askDialog({ title: '下架并取消该活动？', message: '取消后系统会自动发邮件通知已报名成员。', inputLabel: '说明原因', inputValue: '活动信息不符合社区规范，已由管理员取消', confirmText: '确认取消', danger: true });
    if (reason === null) return;
    try { await api('adminModerate', 'POST', { op: 'cancelEvent', eventId: targetId, reason }); toast('活动已取消并通知报名者'); loadAdminOverview(); }
    catch (error) { toast(error.message); }
    return;
  }
  if (op === 'banUser') {
    const reason = await askDialog({ title: '封禁该账号并清理其全部内容？', message: '该用户将被禁止登录与发帖，且其所有闲置与待开始活动将被立即下架。', inputLabel: '封禁原因', inputValue: '发布违规广告或疑似诈骗内容', confirmText: '确认封禁', danger: true });
    if (reason === null) return;
    try { await api('adminModerate', 'POST', { op: 'banUser', userId: targetId, reason }); toast('账号已封禁，关联内容已清理'); loadAdminOverview(); }
    catch (error) { toast(error.message); }
    return;
  }
  if (op === 'unbanUser') {
    try { await api('adminModerate', 'POST', { op: 'unbanUser', userId: targetId }); toast('已解除封禁'); loadAdminOverview(); }
    catch (error) { toast(error.message); }
  }
});

const mineError = '<div class="empty-state error-state"><h2>暂时没能加载</h2><p>请检查网络后重试。</p><button type="button" class="outline-btn" data-retry-mine>重新加载</button></div>';
async function loadMine() {
  refreshLoginUI();
  if (!token()) {
    state.myListings = [];
    state.interactions = [];
    state.isAdmin = false;
    if ($('mineAdminTab')) $('mineAdminTab').hidden = true;
    if ($('interactCountBadge')) $('interactCountBadge').hidden = true;
    for (const id of ['myListings', 'myEvents', 'myMessages', 'myInteractions', 'myAdmin']) { if ($(id)) $(id).innerHTML = ''; }
    return;
  }
  const session = token();
  const [mine, inbox] = await Promise.allSettled([api('mine'), api('messages')]);
  if (session !== token()) { loadMine(); return; }

  if (mine.status === 'fulfilled') {
    if (mine.value.profile) {
      state.profile = {
        nickname: mine.value.profile.nickname || '',
        homeCity: mine.value.profile.homeCity || '',
        dealCount: Number(mine.value.profile.dealCount || 0),
      };
      if (state.profile.nickname) localStorage.setItem('delft_nickname', state.profile.nickname);
      localStorage.setItem(HOME_CITY_KEY, state.profile.homeCity);
      refreshLoginUI();
    }
    state.myListings = mine.value.listings || [];
    state.myEvents = mine.value.myEvents || [];
    state.interactions = mine.value.interactions || [];
    state.isAdmin = Boolean(mine.value.isAdmin);
    if ($('mineAdminTab')) $('mineAdminTab').hidden = !state.isAdmin;
    const iBadge = $('interactCountBadge');
    if (iBadge) {
      iBadge.hidden = !state.interactions.length;
      iBadge.textContent = String(state.interactions.length);
    }
    updateUnreadBadges(mine.value.unreadCount);
    const renderMyListing = l => `<div class="my-listing"><h2>${esc(l.title)}</h2><p class="hint">${esc(cities[l.city || 'delft'] || 'Delft')} · ${esc(l.pickup)} · 改价或状态自动实时同步</p>
      ${l.items.map(item => {
        const urls = itemGalleryUrls(item);
        const thumb = urls[0]
          ? `<img class="my-item-thumb" src="${esc(urls[0])}" alt="" loading="lazy" />`
          : `<span class="my-item-thumb is-empty" aria-hidden="true">${EMPTY_BOX_SVG}</span>`;
        return `<div class="my-item"><div class="my-item-lead">${thumb}<span class="my-item-name">${esc(item.name)}${urls.length > 1 ? `<small class="my-photo-tag">${urls.length} 图</small>` : ''}</span></div><div class="my-item-controls"><label class="my-price-wrap" title="修改价格，留空为待议，回车或失焦自动保存"><span>€</span><input class="my-price-input" type="number" min="0" max="10000" step="0.01" value="${item.price == null ? '' : esc(item.price)}" data-price-listing="${esc(l.id)}" data-price-item="${esc(item.id)}" data-orig-price="${item.price == null ? '' : esc(item.price)}" placeholder="待议" aria-label="${esc(item.name)}的价格（欧元）" /></label><select data-listing-id="${esc(l.id)}" data-item-id="${esc(item.id)}" aria-label="${esc(item.name)}的状态">${Object.entries(statusNames).map(([value, label]) => `<option value="${value}" ${item.status === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div></div>`;
      }).join('')}
      <div class="inventory-meta">${l.stale ? '超过 14 天未确认，已自动从集市隐藏（原分享链接仍可访问）' : '最近确认：' + esc(dateText(l.updatedAt))}</div><div class="inventory-actions"><button class="outline-btn" type="button" data-edit-listing="${esc(l.id)}">编辑 / 生成海报</button><button class="outline-btn" type="button" data-refresh-listing="${esc(l.id)}">确认仍在售</button><a class="text-link-pill" href="/market?item=${encodeURIComponent(l.id)}">分享清单 ↗</a><button class="text-btn danger" type="button" data-delete-listing="${esc(l.id)}">删除</button></div></div>`;
    if (state.myListings.length) {
      const activeListings = state.myListings.filter(l => !l.items.length || l.items.some(i => i.status !== 'sold'));
      const soldListings = state.myListings.filter(l => l.items.length > 0 && l.items.every(i => i.status === 'sold'));
      $('myListings').innerHTML = [
        ...activeListings.map(renderMyListing),
        soldListings.length ? `<details class="sold-archive" ${!activeListings.length ? 'open' : ''}><summary>已全部售出归档（${soldListings.length} 份清单）</summary><div class="stack sold-archive-list">${soldListings.map(renderMyListing).join('')}</div></details>` : '',
      ].join('');
    } else {
      $('myListings').innerHTML = '<div class="empty-state"><h2>还没有发布闲置</h2><p>拍张照 1 分钟就能发布；卖出后在这里改状态，多件还能生成库存海报。</p><button class="primary-btn" type="button" data-tab="sell">＋ 发布闲置</button></div>';
    }

    $('myEvents').innerHTML = state.myEvents.length ? state.myEvents.map(event => {
      const isOnline = event.mode === 'online' || event.city === 'online';
      const isHelp = isHelpEvent(event);
      const isOffer = isHelp && event.direction === 'offer';
      const statusText = event.cancelled
        ? (isHelp ? '已结束' : '已取消')
        : event.hostIsMe
          ? '我发起的'
          : (isHelp ? '已对接' : '已报名');
      const rightStat = isHelp
        ? (event.reward || event.category || '同城互助')
        : `${event.count}/${event.capacity} 人`;
      return `<div class="my-event">
      <div class="event-top">
        <div class="event-badges">
          <span class="pill ${event.cancelled ? 'cancelled' : ''}">${statusText}</span>
          ${isHelp ? `<span class="pill ${isOffer ? 'help-offer' : 'help-ask'}">${isOffer ? '可帮' : '求助'}</span>` : ''}
          ${isOnline ? '<span class="pill mode-online">线上</span>' : ''}
          ${event.scheduleType === 'flexible' ? `<span class="pill mode-flex">${isHelp ? '灵活' : '长期'}</span>` : ''}
        </div>
        <span class="hint">${esc(rightStat)}</span>
      </div>
      <h2>${esc(event.title)}</h2>
      <p>${esc(eventScheduleText(event, dateText))} · ${esc(eventPlace(event, true))}</p>
      ${event.cancelled && event.cancelReason ? `<p class="hint">${isHelp ? '结贴说明' : '取消说明'}：${esc(event.cancelReason)}</p>` : ''}
      <div class="inventory-actions" style="margin-top:12px">
        <button type="button" class="outline-btn" data-open-my-coord="${esc(event.id)}">查看联络方式与留言${event.messageCount ? ` (${event.messageCount})` : ''}</button>
        ${!event.cancelled ? `<a class="text-link-pill" href="/events?event=${encodeURIComponent(event.id)}">${isHelp ? '互助详情 ↗' : '搭子详情 ↗'}</a>` : ''}
      </div>
    </div>`;
    }).join('')
      : '<div class="empty-state"><h2>还没有搭子或互助记录</h2><p>加入或发起约伴组队、拼车借物、宠物互助后，联络方式与站内留言会显示在这里。</p><button type="button" class="outline-btn" data-tab="events">去逛搭子互助</button></div>';

    const typeLabels = {
      news: '荷语新闻回复',
      pulse: '每日荷兰通回复',
      city_event: '城市活动留言',
      event_q: '搭子公开提问',
      listing_q: '闲置公开问答',
      a2_note: 'A2 笔记回复',
      guide: '办事指南回复',
    };
    if ($('myInteractions')) {
      $('myInteractions').innerHTML = state.interactions.length ? state.interactions.map(item => `<div class="my-event interact-card">
        <div class="event-top">
          <div class="event-badges">
            <span class="pill">${esc(typeLabels[item.targetType] || '互动提醒')}</span>
            <span class="hint">${esc(item.authorName)}${item.authorCity ? ` · ${esc(item.authorCity)}` : ''}</span>
          </div>
          <span class="hint">${esc(formatRelativeTime(item.createdAt))}</span>
        </div>
        ${item.targetTitle ? `<p class="hint" style="margin:2px 0 4px">关于：${esc(item.targetTitle)}</p>` : ''}
        <p class="interact-content">「${esc(item.content)}」</p>
        <div class="inventory-actions" style="margin-top:10px">
          <button type="button" class="outline-btn" data-jump-interact="${esc(item.targetType)}" data-jump-id="${esc(item.targetId)}">前往查看并回复 →</button>
        </div>
      </div>`).join('')
        : '<div class="empty-state"><h2>还没有新互动</h2><p>当有荷友回复你的新闻评论、考友笔记，或在你的搭子/闲置下公开提问时，会在这里汇总提醒。</p><button type="button" class="outline-btn" data-tab="dutch">去逛今日荷报</button></div>';
    }
  } else {
    $('myListings').innerHTML = mineError;
    $('myEvents').innerHTML = mineError;
    if ($('myInteractions')) $('myInteractions').innerHTML = mineError;
  }

  if (inbox.status === 'fulfilled') {
    updateUnreadBadges(inbox.value.unreadCount);
    const threads = new Map();
    for (const m of inbox.value.messages) {
      const key = `${m.listingId}|${m.otherId}`;
      if (!threads.has(key)) threads.set(key, []);
      threads.get(key).push(m);
    }
    $('myMessages').innerHTML = threads.size ? [...threads.values()].map(thread => {
      const latest = thread[0];
      const peer = latest.otherLabel || '对方';
      const hasUnread = thread.some(m => m.unread);
      const ordered = [...thread].reverse();
      const dealControl = !latest.ownerIsMe
        ? (latest.dealConfirmed
            ? '<span class="pill news-read-pill">✓ 已确认面交</span>'
            : `<button type="button" class="text-btn deal-confirm-btn" data-confirm-deal="${esc(latest.listingId)}">✓ 确认顺利面交</button>`)
        : '';
      return `<div class="thread" data-thread-listing="${esc(latest.listingId)}" data-thread-user="${esc(latest.otherId)}">
        <div class="event-top"><div class="thread-title-group"><h2><button type="button" class="thread-listing-btn" data-open-thread-listing="${esc(latest.listingId)}">${esc(latest.listingTitle)} ↗</button>${hasUnread ? '<span class="pill unread-pill">新消息</span>' : ''}</h2><span class="pill gray">${esc(peer)}</span>${dealControl}</div><button type="button" class="text-btn danger" data-report-thread="${esc(latest.id)}" data-report-title="${esc(latest.listingTitle)}">举报</button></div>
        ${ordered.map(m => `<div class="message-bubble ${m.fromMe ? 'mine' : ''}"><strong>${m.fromMe ? '我' : esc(m.otherLabel || peer)}</strong> · ${esc(dateText(m.createdAt))}<div class="preserve-lines">${esc(m.content)}</div></div>`).join('')}
        <form class="message-reply"><input name="message" maxlength="500" required aria-label="回复 ${esc(peer)}" placeholder="回复 ${esc(peer)}（系统会发邮件提醒）…" /><button type="submit" class="outline-btn">发送</button></form></div>`;
    }).join('')
      : '<div class="empty-state"><h2>还没有私信</h2><p>买家咨询或你的问询记录会显示在这里，并同步发送到你的邮箱。</p><button type="button" class="outline-btn" data-tab="market">逛逛闲置</button></div>';
  } else {
    $('myMessages').innerHTML = mineError;
  }
  renderMineView();
}

$('panel-mine').addEventListener('click', e => {
  if (e.target.closest('[data-retry-mine]')) loadMine();
});

$('myEvents').addEventListener('click', e => {
  const coord = e.target.closest('[data-open-my-coord]');
  if (coord) openEventCoord(coord.dataset.openMyCoord);
});

$('myListings').addEventListener('click', async e => {
  const edit = e.target.closest('[data-edit-listing]');
  if (edit) {
    if (state.photos.length && state.dirty) {
      const ok = await askDialog({
        title: '替换未保存的草稿？',
        message: '打开编辑这份闲置会替换你当前尚未发布的草稿。',
        confirmText: '继续编辑',
      });
      if (!ok) return;
    }
    try {
      const listing = (await api('listing', 'GET', null, true, { id: edit.dataset.editListing })).listing;
      state.photos = listing.items.map(item => {
        const urls = itemGalleryUrls(item);
        return normalizeDraftItem({
          ...item,
          price: item.price == null ? '' : item.price,
          dataUrl: '',
          photo: urls[0] || '',
          extraPhotos: urls.slice(1).map(url => ({ dataUrl: '', photo: url })),
        });
      });
      state.editingId = listing.id; state.editVersion = listing.updatedAt; state.publishedId = listing.id; state.dirty = false; draftRevision++;
      $('listingTitle').value = listing.title;
      $('listingCity').value = listing.city || 'delft';
      $('sellerName').value = listing.seller;
      $('pickup').value = listing.pickup;
      $('listingNote').value = listing.note;
      $('shareResult').hidden = true;
      renderItems(); renderDraftMode(); setSellStep(1); persistDraft(); tab('sell');
      toast('已载入清单，修改商品或到第 2 步生成最新海报');
    } catch (error) { toast(error.message); }
    return;
  }
  const refresh = e.target.closest('[data-refresh-listing]');
  if (refresh) {
    setBusy(refresh, true, '确认中…');
    try { await api('refreshListing', 'POST', { listingId: refresh.dataset.refreshListing }); toast('已确认仍在售，继续在集市展示 14 天'); loadMine(); }
    catch (error) { toast(error.message); }
    finally { setBusy(refresh, false); }
    return;
  }
  const id = e.target.closest('[data-delete-listing]')?.dataset.deleteListing;
  if (!id) return;
  const ok = await askDialog({
    title: '永久删除这份闲置？',
    message: '删除后该闲置清单、分享链接及关联私信将永久移除，无法恢复。',
    confirmText: '永久删除',
    danger: true,
  });
  if (!ok) return;
  try { await api('deleteListing', 'POST', { listingId: id }); if (state.editingId === id) resetDraft(); toast('已删除'); loadMine(); }
  catch (error) { toast(error.message); }
});

$('myListings').addEventListener('change', async e => {
  const priceInput = e.target.closest('[data-price-item]');
  if (priceInput) {
    const raw = priceInput.value.trim();
    const prev = priceInput.dataset.origPrice ?? '';
    if (raw === prev) return;
    if (raw !== '') {
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10000) {
        toast('价格须在 €0–10,000 之间，或留空表示待议');
        priceInput.value = prev;
        return;
      }
    }
    const nextPrice = raw === '' ? null : Number(raw);
    priceInput.disabled = true;
    try {
      const result = await api('updateItem', 'POST', {
        listingId: priceInput.dataset.priceListing,
        itemId: priceInput.dataset.priceItem,
        price: nextPrice,
      });
      priceInput.dataset.origPrice = nextPrice == null ? '' : String(nextPrice);
      if (state.editingId === priceInput.dataset.priceListing && !state.dirty) {
        const item = state.photos.find(it => it.id === priceInput.dataset.priceItem);
        if (item) item.price = nextPrice == null ? '' : nextPrice;
        state.editVersion = result.updatedAt; draftRevision++; renderItems(); persistDraft();
      }
      toast(nextPrice == null ? '已改为「价格待议」并实时同步' : nextPrice === 0 ? '已改为「免费赠送」并实时同步' : `价格已更新为 €${nextPrice} 并实时同步`);
      if (state.listings.length) loadListings();
    } catch (error) {
      priceInput.value = prev;
      toast(error.message);
      loadMine();
    } finally {
      priceInput.disabled = false;
    }
    return;
  }
  const select = e.target.closest('[data-item-id]');
  if (!select) return;
  select.disabled = true;
  try {
    const result = await api('updateStatus', 'POST', { listingId: select.dataset.listingId, itemId: select.dataset.itemId, status: select.value });
    if (state.editingId === select.dataset.listingId && !state.dirty) {
      const item = state.photos.find(it => it.id === select.dataset.itemId);
      if (item) item.status = select.value;
      state.editVersion = result.updatedAt; draftRevision++; renderItems(); persistDraft();
    }
    toast('商品状态已实时同步到分享链接');
    await loadMine();
  } catch (error) {
    toast(error.message); loadMine();
  } finally {
    select.disabled = false;
  }
});

$('myMessages').addEventListener('click', async e => {
  const openBtn = e.target.closest('[data-open-thread-listing]');
  if (openBtn) {
    openListing(openBtn.dataset.openThreadListing, { updateUrl: false });
    return;
  }
  const confirmBtn = e.target.closest('[data-confirm-deal]');
  if (confirmBtn) {
    const lid = confirmBtn.dataset.confirmDeal;
    const ok = await askDialog({
      title: '确认已顺利面交？',
      message: '确认后将为该卖家增加 1 次「已顺利成交」信任记录，帮助其他荷友放心交易。',
      confirmText: '确认顺利面交 👍',
    });
    if (!ok) return;
    try {
      await api('confirmDeal', 'POST', { listingId: lid });
      toast('已确认顺利面交，感谢为社区沉淀信任！');
      loadMine();
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  const rep = e.target.closest('[data-report-thread]');
  if (rep) openReportModal({ targetType: 'message', targetId: rep.dataset.reportThread, label: `私信对话「${rep.dataset.reportTitle || ''}」` });
});

$('myInteractions')?.addEventListener('click', async e => {
  const btn = e.target.closest('[data-jump-interact]');
  if (!btn) return;
  const type = btn.dataset.jumpInteract;
  const id = btn.dataset.jumpId;
  if (type === 'listing_q') {
    openListing(id, { updateUrl: false });
  } else if (type === 'event_q') {
    state.openBuddyQa.add(id);
    await tab('events');
    renderEvents();
    document.querySelector(`[data-event-card="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (type === 'city_event') {
    activeActivity = id;
    await tab('dutch', { updateUrl: false });
    dutchView?.openView?.('city');
    renderCityEvents();
  } else if (type === 'a2_note') {
    await tab('dutch', { updateUrl: false });
    dutchView?.openView?.('a2');
  } else if (type === 'guide') {
    await openGuidesSection(id);
  } else {
    await tab('dutch');
    dutchView?.openView?.('news');
  }
});

$('myMessages').addEventListener('submit', async e => {
  const form = e.target.closest('.message-reply');
  if (!form) return;
  e.preventDefault();
  const thread = form.closest('[data-thread-listing]');
  const content = form.elements.message.value.trim();
  if (!content) return;
  const button = form.querySelector('[type=submit]');
  setBusy(button, true, '发送中…');
  try {
    await api('sendMessage', 'POST', { listingId: thread.dataset.threadListing, receiverId: thread.dataset.threadUser, content });
    toast('回复已发送并邮件提醒对方');
    loadMine();
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(button, false);
  }
});

// ---- Abuse Reporting, Feedback & GDPR Account Rights ----
function openReportModal({ targetType, targetId, label }) {
  state.reportTarget = { targetType, targetId };
  $('reportTargetLabel').textContent = `举报对象：${label}。核实违规后我们将立即下架处理。`;
  $('reportDetail').value = '';
  showModal('reportModal');
}

$('reportForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!state.reportTarget) return;
  const btn = $('submitReportBtn');
  setBusy(btn, true, '提交中…');
  try {
    await api('reportContent', 'POST', {
      targetType: state.reportTarget.targetType,
      targetId: state.reportTarget.targetId,
      reason: $('reportReason').value,
      detail: $('reportDetail').value.trim(),
    }, Boolean(token()));
    hideModal('reportModal');
    toast('举报已收到，感谢你一起维护社区安全');
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(btn, false);
  }
});

$('openFeedbackBtn').addEventListener('click', () => {
  $('feedbackContact').value = $('feedbackContact').value || localStorage.getItem('hebao_email') || '';
  showModal('feedbackModal');
});

$('feedbackForm').addEventListener('submit', async e => {
  e.preventDefault();
  const content = $('feedbackContent').value.trim();
  if (!content) return;
  const btn = $('submitFeedbackBtn');
  setBusy(btn, true, '发送中…');
  try {
    await api('submitFeedback', 'POST', {
      category: $('feedbackCategory').value,
      content,
      contact: $('feedbackContact').value.trim(),
      page: location.pathname + location.search,
    }, Boolean(token()));
    $('feedbackContent').value = '';
    hideModal('feedbackModal');
    toast('已收到你的反馈，非常感谢！');
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(btn, false);
  }
});

$('exportDataBtn').addEventListener('click', async () => {
  if (!requireAuth()) return;
  const btn = $('exportDataBtn');
  setBusy(btn, true, '打包导出中…');
  try {
    const data = await api('exportMyData');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hebao-gdpr-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('个人数据 JSON 已导出');
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(btn, false);
  }
});

$('deleteAccountBtn').addEventListener('click', async () => {
  if (!requireAuth()) return;
  const typed = await askDialog({
    title: '永久注销账号并删除数据',
    message: '警告：注销账号将立即永久删除你的全部闲置清单、邀约、私信记录及荷语云端进度，无法恢复。',
    inputLabel: '请输入大写 DELETE 确认删除：',
    inputPlaceholder: 'DELETE',
    confirmText: '永久注销并删除',
    danger: true,
  });
  if (typed !== 'DELETE') {
    if (typed !== null) toast('未输入大写 DELETE，已取消注销操作');
    return;
  }
  const btn = $('deleteAccountBtn');
  setBusy(btn, true, '正在清除数据…');
  try {
    await api('deleteAccount', 'POST', { confirm: 'DELETE' });
    ['hebao_token', 'hebao_logged_in', 'hebao_email', 'hebao_uuid', 'delft_nickname'].forEach(k => localStorage.removeItem(k));
    resetDraft();
    refreshLoginUI();
    loadMine();
    toast('账号及关联个人数据已全部永久删除');
  } catch (error) {
    toast(error.message);
  } finally {
    setBusy(btn, false);
  }
});

// ---- Startup & Route Synchronization ----
async function restoreDraft() {
  const revision = draftRevision;
  try {
    const saved = await readDraft();
    if (revision !== draftRevision) return;
    if (!saved || saved.version !== 1 || !Array.isArray(saved.photos)) {
      $('sellerName').value = nickname();
      renderListPreview();
      if (token()) restoreOrSyncCloudDraft();
      return;
    }
    if (saved.owner && saved.owner !== localStorage.getItem('hebao_uuid')) { resetDraft(); return; }
    state.photos = saved.photos.slice(0, 12).map(normalizeDraftItem);
    state.editingId = saved.editingId || null;
    state.editVersion = saved.editVersion || null;
    state.publishedId = saved.publishedId || null;
    state.dirty = Boolean(saved.dirty);
    draftFields.forEach(id => { if (typeof saved.fields?.[id] === 'string' && $(id)) $(id).value = saved.fields[id]; });
    renderItems(); renderDraftMode();
    $('draftStatus').textContent = state.dirty ? '已恢复上次草稿' : '已恢复已发布清单';
  } catch {
    $('draftStatus').textContent = '浏览器草稿暂不可用，仍可正常发布';
  }
}

refreshLoginUI();
renderItems();
restoreDraft();
refreshUnreadBadge();
if (!sessionStorage.getItem('hb_pv')) {
  sessionStorage.setItem('hb_pv', '1');
  trackEvent('page_view');
}

async function applyRoute() {
  const previousActivity = activeActivity, current = location.href, query = new URL(current).searchParams;
  if (!$('activityShare').hidden) hideModal('activityShare');
  const item = query.get('item'), event = query.get('event');
  let name = pageFromLocation(location);
  const prefCity = savedCity();
  const wantsCityInfo = Boolean(!item && !event && (query.get('activity') || query.get('source') === 'city' || query.get('view') === 'city'));
  if (wantsCityInfo) name = 'dutch';

  if (name === 'mine' && ['listings', 'events', 'messages', 'admin'].includes(query.get('view'))) {
    mineView = query.get('view');
  }
  if (name === 'market') {
    const qCity = query.get('city');
    if (qCity && (qCity === 'all' || qCity === 'zuid-holland' || Object.hasOwn(cities, qCity))) {
      state.marketCity = qCity;
      rememberCity(qCity);
    } else if (!qCity && prefCity) {
      state.marketCity = prefCity;
    }
    $('marketCity').value = state.marketCity;
    updateMarketHeading();
  }

  const filters = discoveryFilters(query);
  if (!query.has('city') && !event && !query.get('activity') && prefCity) {
    filters.city = prefCity;
  }
  const cleanPathEarly = location.pathname.replace(/\/+$/, '') || '/';
  const wantsGuides = cleanPathEarly === '/guides';
  const qMode = query.get('mode');
  state.buddyMode = event
    ? 'all'
    : wantsGuides
      ? 'guides'
      : (['all', 'buddy', 'help', 'guides', 'online', 'offline'].includes(qMode) ? qMode : 'all');
  state.helpDirection = '';
  selectedCity = query.get('city') === 'online' ? 'online' : filters.city;
  cityPeriod = query.get('period') === 'flexible' ? 'flexible' : filters.period;
  eventSource = 'community';
  cityFeedCity = filters.city; cityFeedPeriod = filters.period;
  const routeActivity = item || event ? '' : query.get('activity') || '';
  activeActivity = routeActivity;
  syncDiscoveryControls();
  syncCityFeedControls();
  if (!item && !$('detailModal').hidden) hideModal('detailModal', { updateUrl: false });
  await tab(name, { updateUrl: false });
  if (location.href !== current || state.activeTab !== name) return;

  const cleanPath = location.pathname.replace(/\/+$/, '') || '/';
  const roomCode = sanitizeRoomCode(query.get('room'));
  const wantsTavern = cleanPath === '/play' || Boolean(roomCode);
  const wantsPolicy2027 = cleanPath === '/2027';
  const guideId = wantsGuides ? (query.get('id') || '') : '';
  if (wantsGuides) {
    const view = ensureGuidesView();
    view?.show();
    if (guideId) view?.openGuide(guideId, { updateUrl: false });
    else view?.closeGuide({ updateUrl: false });
  } else {
    guidesView?.closeGuide?.({ updateUrl: false });
  }
  if (name === 'dutch') {
    const reqView = query.get('view');
    if (wantsCityInfo) {
      dutchView?.openView?.('city');
      activeActivity = routeActivity;
      renderCityEvents();
    } else if (wantsPolicy2027) {
      dutchView?.openView?.('news', { silent: true });
      dutchView?.openPolicy2027?.({ focus: query.get('focus') || '' });
    } else if (wantsTavern) {
      dutchView?.openView?.('news', { silent: true });
      dutchView?.openTavern?.({ roomCode });
    } else if (cleanPath === '/rights') {
      dutchView?.openView?.('rights');
    } else if (cleanPath === '/speak') {
      dutchView?.openView?.('dialog');
    } else if (cleanPath === '/news') {
      dutchView?.openView?.('news');
    } else if (['news', 'rights', 'city', 'dialog', 'speak', 'a2', 'prepare', 'today', 'exam', 'vocab'].includes(reqView)) {
      dutchView?.openView?.(reqView);
    } else {
      dutchView?.openView?.('news');
    }
  }

  const legal = legalModalFromLocation(location);
  if (legal) showModal(legal === 'privacy' ? 'privacyModal' : 'termsModal');

  if (item) await openListing(item, { itemId: query.get('product'), updateUrl: false });
  if (previousActivity && name === 'dutch' && !item && !event && !activeActivity) {
    $('cityEvents').querySelector(`[data-activity-link="${CSS.escape(previousActivity)}"]`)?.focus({ preventScroll: true });
  }
  if (event && !item && !eventsFailed) {
    const card = $('eventsList').querySelector(`[data-event-card="${CSS.escape(event)}"],[data-event="${CSS.escape(event)}"]`);
    if (card) {
      card.closest('.event-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      try {
        const single = (await api('event', 'GET', null, Boolean(token()), { id: event })).event;
        if (single?.cancelled) {
          toast(`活动「${single.title}」已取消${single.cancelReason ? '：' + single.cancelReason : ''}`);
        } else {
          toast('这场邀约已经结束，看看其他近期搭子吧');
        }
      } catch {
        toast('这条邀约已结束或取消，可以看看其他搭子');
      }
    }
  }
}

window.addEventListener('popstate', applyRoute);
applyRoute();

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    refreshUnreadBadge();
    if (state.activeTab === 'events') renderEvents();
    if (state.activeTab === 'dutch') loadCityFeed();
  }
});

$('copyEventShare').addEventListener('click', () => {
  copyTextWithFallback($('eventShareText').value, '配套文案已复制，可直接粘贴分享');
});

$('dutchBuddyShortcut')?.addEventListener('click', () => tab('events'));

document.querySelector('[data-footer-rights]')?.addEventListener('click', async e => {
  e.preventDefault();
  await tab('dutch', { updateUrl: false });
  if (location.pathname !== '/rights') history.pushState(null, '', '/rights');
  dutchView?.openView?.('rights');
});

document.querySelector('[data-footer-guides]')?.addEventListener('click', e => {
  e.preventDefault();
  openGuidesSection('');
});

$('eventsNewsShortcut')?.addEventListener('click', async () => {
  await tab('dutch', { updateUrl: false });
  if (location.pathname !== '/') history.pushState(null, '', '/');
  dutchView?.openView?.('news');
});

// Topbar elevation only after the page has scrolled, so the first screen stays calm.
let scrollTick = false;
const syncScrolled = () => { document.body.classList.toggle('is-scrolled', window.scrollY > 8); scrollTick = false; };
window.addEventListener('scroll', () => { if (!scrollTick) { scrollTick = true; requestAnimationFrame(syncScrolled); } }, { passive: true });
syncScrolled();
