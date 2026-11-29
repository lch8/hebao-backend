import { escapeHtml as esc } from './activity-view.js';
import { openPrepLedger } from './a2-progress.js';
import {
  ICON_THUMB, ICON_CHAT,
  fetchEngagementBatch, getCachedEngagement, toggleReaction,
  recordQuizStat, getCachedQuizStat, formatQuizStatHint,
  mountCommentThread,
} from './engage.js';
import {
  renderIntegratedMasthead, createDailyPulseModal,
  playPulseClip, stopPulseAudio, subscribePulseAudio,
} from './daily-pulse.js';

const ICON_SPEAK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const ICON_STOP = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const ICON_CHEVRON = '<svg class="ui-ico ui-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

const CAT_ICONS = {
  transit: '<svg class="cat-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M9 17l-2 3M15 17l2 3M9 14h.01M15 14h.01"/></svg>',
  policy: '<svg class="cat-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 4l9 6.5"/><path d="M5 10v9h14v-9M9 19v-5h6v5"/></svg>',
  economy: '<svg class="cat-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7.5A6.5 6.5 0 1 0 17 16.5M5 10.5h8M5 13.5h7"/></svg>',
  society: '<svg class="cat-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9.5" r="2.5"/><path d="M15 19a4.5 4.5 0 0 1 5.5-4.3"/></svg>',
  tech: '<svg class="cat-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10.5v5.5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/></svg>',
  life: '<svg class="cat-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
};

const CATEGORY_MAP = [
  { key: 'transit', match: /交通|出行|铁路|公交|骑行/, label: '交通出行' },
  { key: 'policy', match: /政策|住房|补贴|医疗|医保|税务|法规/, label: '政策与生活' },
  { key: 'economy', match: /经济|民生|物价|就业|消费|薪资/, label: '经济民生' },
  { key: 'tech', match: /科技|教育|高校|数字|校园|AI/i, label: '科技教育' },
  { key: 'life', match: /实用|天气|气候|生活/, label: '实用生活' },
  { key: 'society', match: /社会|文化|环保|社区/, label: '荷兰社会' },
];

function categoryMeta(raw) {
  const first = String(raw || '').split(/[|｜/、,，]/)[0].trim();
  const hit = CATEGORY_MAP.find(c => c.label === first) || CATEGORY_MAP.find(c => c.match.test(first || String(raw || '')));
  if (hit) return { key: hit.key, label: hit.label, icon: CAT_ICONS[hit.key] };
  return { key: 'society', label: first.slice(0, 10) || '荷兰社会', icon: CAT_ICONS.society };
}

function dayLabel(dayStr, index) {
  const m = String(dayStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayStr;
  const base = `${Number(m[2])}月${Number(m[3])}日`;
  return index === 0 ? `${base} · 最新` : base;
}

function mastheadDate(dayStr) {
  const m = String(dayStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayStr || '今日简报';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  const wk = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][dt.getUTCDay()] || '';
  return `${Number(m[2])}月${Number(m[3])}日 ${wk}`;
}

function amsterdamDayOf(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function formatFreshTime(iso) {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  try {
    const dt = new Date(ms);
    const now = new Date();
    const today = amsterdamDayOf(now);
    const yesterday = amsterdamDayOf(new Date(now.getTime() - 86400000));
    const itemDay = amsterdamDayOf(dt);
    const hm = new Intl.DateTimeFormat('nl-NL', {
      timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(dt);
    if (itemDay === today) return `今天 ${hm}`;
    if (itemDay === yesterday) return `昨天 ${hm}`;
    const md = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Europe/Amsterdam', month: 'numeric', day: 'numeric',
    }).format(dt);
    return `${md} ${hm}`;
  } catch {
    return '';
  }
}

const escapeRe = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function shortGlossZh(zh) {
  return String(zh || '')
    .split(/[\/（(、，,]/)[0]
    .trim()
    .slice(0, 7);
}

/**
 * Finds non-overlapping occurrences of difficult vocab words inside `bodyNl`
 * and wraps them in tappable tokens (with inline <ruby> Chinese glosses when `showGloss` is on).
 * Trailing punctuation is bound with the token via `.nl-tok-grp` so periods never orphan onto a new line.
 */
export function annotateDutchBody(bodyNl, vocab = [], itemId = '', showGloss = false, activeIdx = -1) {
  const text = String(bodyNl || '');
  if (!text || !Array.isArray(vocab) || !vocab.length) return esc(text);

  const candidates = [];
  vocab.forEach((v, idx) => {
    const terms = [];
    const exactMatch = String(v?.match || '').trim();
    if (exactMatch.length >= 2) terms.push({ raw: exactMatch, prefix: false });
    const bare = String(v?.nl || '').replace(/^(?:de|het|een)\s+/i, '').trim();
    if (bare.length >= 3) {
      terms.push({ raw: bare, prefix: false });
      const singleWord = bare.split(/\s+/)[0];
      if (!bare.includes(' ') && singleWord.length >= 5) {
        const stem = singleWord.replace(/(?:en|e|s)$/i, '');
        if (stem.length >= 4) terms.push({ raw: stem, prefix: true });
      }
    }
    for (const t of terms) candidates.push({ ...t, idx, v });
  });

  candidates.sort((a, b) => (a.prefix !== b.prefix ? (a.prefix ? 1 : -1) : b.raw.length - a.raw.length));

  const occupied = [];
  const usedVocab = new Set();
  const spans = [];
  const overlaps = (start, end) => occupied.some(([s, e]) => start < e && end > s);

  for (const cand of candidates) {
    if (usedVocab.has(cand.idx)) continue;
    const pat = cand.prefix
      ? `(?<![\\p{L}-])${escapeRe(cand.raw)}[\\p{L}-]{0,6}(?![\\p{L}-])`
      : `(?<![\\p{L}-])${escapeRe(cand.raw)}(?![\\p{L}-])`;
    let re;
    try { re = new RegExp(pat, 'giu'); } catch { continue; }
    let m;
    while ((m = re.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (!overlaps(start, end)) {
        occupied.push([start, end]);
        spans.push({ start, end, surface: m[0], idx: cand.idx, v: cand.v });
        usedVocab.add(cand.idx);
        break;
      }
    }
  }

  if (!spans.length) return esc(text);
  spans.sort((a, b) => a.start - b.start);

  let html = '';
  let cursor = 0;
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    if (sp.start > cursor) html += esc(text.slice(cursor, sp.start));
    const selected = sp.idx === activeIdx;
    const gloss = shortGlossZh(sp.v.zh);
    const inner = showGloss && gloss
      ? `<ruby>${esc(sp.surface)}<rt>${esc(gloss)}</rt></ruby>`
      : esc(sp.surface);
    const cls = ['nl-tok', showGloss ? 'has-gloss' : '', selected ? 'selected' : ''].filter(Boolean).join(' ');
    const btnHtml = `<button type="button" class="${cls}" data-news-inspect="${esc(itemId)}" data-vocab-idx="${sp.idx}" aria-expanded="${selected}" title="${esc(sp.v.zh)}">${inner}</button>`;
    const nextStart = i + 1 < spans.length ? spans[i + 1].start : text.length;
    const afterSlice = text.slice(sp.end, nextStart);
    const punctMatch = afterSlice.match(/^[.,;:!?)\]}"'”’»]+/);
    if (punctMatch) {
      html += `<span class="nl-tok-grp">${btnHtml}${esc(punctMatch[0])}</span>`;
      cursor = sp.end + punctMatch[0].length;
    } else {
      html += btnHtml;
      cursor = sp.end;
    }
  }
  if (cursor < text.length) html += esc(text.slice(cursor));
  return html;
}

export function mountDailyNews(root, storage, hooks = {}) {
  const ledger = openPrepLedger(storage);
  let editions = [];
  let selectedDay = '';
  let viewMode = 'feed'; // 'feed' | 'city' | 'vocab'
  let cityCount = 0;
  let loading = false;
  let loadError = '';
  let speakingKey = '';
  let ttsNotice = { id: '', text: '' };
  const quizAnswers = new Map(); // itemId -> { choice, correct }
  const flippedItems = new Set(); // itemIds currently flipped to Chinese
  const glossedItems = new Map(); // itemId -> boolean
  const inspectedWord = new Map(); // itemId -> vocabIndex
  const openDrawers = new Map(); // itemId -> 'vocab' | 'quiz' | '' (mobile progressive disclosure)
  const expandedItems = new Set(); // itemIds expanded into full interactive Dutch reader
  const openComments = new Set(); // itemIds with inline comment thread open
  const DAYS_KEY = 'hebao_news_days_v1';
  let pulsePeekOpen = false;
  const pulseModal = createDailyPulseModal({
    storage,
    ledger,
    hooks,
    onStateChange: () => { if (viewMode === 'feed') render(); },
  });
  subscribePulseAudio(() => {
    if (viewMode === 'feed' && root.querySelector('.news-masthead.is-pulse-integrated')) {
      render();
    }
  });

  // News saved-vocab inline flashcard state
  let vocabFlash = false;
  let vocabDeck = [];
  let vocabFlashIdx = 0;
  let vocabFlashRevealed = false;

  let defaultGloss = false;
  try { defaultGloss = storage?.getItem('hebao_news_gloss') === '1'; } catch {}

  function readStreakDays() {
    try {
      const raw = JSON.parse(storage?.getItem(DAYS_KEY) || '[]');
      const days = new Set(Array.isArray(raw) ? raw : []);
      if (!days.size) return 0;
      const today = amsterdamDayOf(new Date());
      const yesterday = amsterdamDayOf(new Date(Date.now() - 86400000));
      let cursor = days.has(today) ? Date.now() : (days.has(yesterday) ? Date.now() - 86400000 : 0);
      if (!cursor) return 0;
      let streak = 0;
      while (days.has(amsterdamDayOf(new Date(cursor)))) {
        streak++;
        cursor -= 86400000;
      }
      return streak;
    } catch { return 0; }
  }

  function recordReadToday() {
    try {
      const raw = JSON.parse(storage?.getItem(DAYS_KEY) || '[]');
      const set = new Set(Array.isArray(raw) ? raw : []);
      set.add(amsterdamDayOf(new Date()));
      const sorted = [...set].sort().slice(-30);
      storage?.setItem(DAYS_KEY, JSON.stringify(sorted));
    } catch {}
  }

  function syncSocialButtons(itemId) {
    const eng = getCachedEngagement('news', itemId);
    const likes = Number(eng.reactions?.like || 0);
    const liked = eng.mine.has('like');
    const cCount = Number(eng.comments || 0);
    root.querySelectorAll(`[data-news-like="${CSS.escape(itemId)}"]`).forEach(btn => {
      btn.classList.toggle('active', liked);
      btn.setAttribute('aria-pressed', String(liked));
      if (btn.classList.contains('news-foot-btn')) {
        btn.innerHTML = `${ICON_THUMB}<span>${likes > 0 ? `赞 ${likes}` : '赞'}</span>`;
      } else {
        btn.innerHTML = `${ICON_THUMB}${likes > 0 ? `<span>${likes}</span>` : ''}`;
      }
    });
    root.querySelectorAll(`[data-news-open-comments="${CSS.escape(itemId)}"], [data-news-toggle-comments="${CSS.escape(itemId)}"]`).forEach(btn => {
      if (btn.classList.contains('news-foot-btn')) {
        btn.innerHTML = `${ICON_CHAT}<span>${cCount > 0 ? `评论 ${cCount}` : '评论'}</span>`;
      } else {
        btn.innerHTML = `${ICON_CHAT}${cCount > 0 ? `<span>${cCount}</span>` : ''}`;
      }
    });
  }

  async function loadEngagementForEdition() {
    const edition = currentEdition();
    const ids = (edition?.items || []).map(it => it.id).filter(Boolean);
    if (!ids.length) return;
    await fetchEngagementBatch('news', ids);
    for (const id of ids) syncSocialButtons(id);
  }

  if (typeof window !== 'undefined' && window.speechSynthesis) {
    const warmVoices = () => { try { window.speechSynthesis.getVoices(); } catch {} };
    window.addEventListener('pointerdown', warmVoices, { once: true, passive: true });
    window.speechSynthesis.addEventListener?.('voiceschanged', warmVoices);
  }

  function isGlossed(itemId) {
    return glossedItems.has(itemId) ? glossedItems.get(itemId) : defaultGloss;
  }

  function stopSpeech() {
    speakingKey = '';
    window.speechSynthesis?.cancel();
  }

  function speakDutch(text, rate = 0.92, key = '') {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return false;
    const voice = synth.getVoices().find(v => /^nl(?:[-_]|$)/i.test(v.lang));
    if (!voice) return false;
    if (key && speakingKey === key) {
      stopSpeech();
      render();
      return true;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = rate;
    speakingKey = key;
    ttsNotice = { id: '', text: '' };
    u.onend = () => { if (speakingKey === key) { speakingKey = ''; render(); } };
    u.onerror = () => { if (speakingKey === key) { speakingKey = ''; render(); } };
    synth.speak(u);
    if (key) render();
    return true;
  }

  async function ensureLoaded(force = false) {
    if (editions.length && !force) { render(); loadEngagementForEdition(); return; }
    if (loading && !force) return;
    loading = true;
    loadError = '';
    render();
    try {
      const list = await hooks.loadEditions?.();
      editions = Array.isArray(list) ? list : [];
      if (editions.length && !editions.some(e => e.day === selectedDay)) {
        selectedDay = editions[0].day;
      }
    } catch (error) {
      loadError = error?.message || '简报暂时未能加载，请稍后重试';
    } finally {
      loading = false;
      render();
      loadEngagementForEdition();
    }
  }

  function currentEdition() {
    return editions.find(e => e.day === selectedDay) || editions[0] || null;
  }

  function setMode(next) {
    const target = ['feed', 'city', 'vocab'].includes(next) ? next : 'feed';
    if (target !== 'feed') stopSpeech();
    if (target !== 'vocab') vocabFlash = false;
    viewMode = target;
    render();
    hooks.onModeChange?.(viewMode);
  }

  function startVocabFlash(words, shuffle = false) {
    vocabDeck = [...words];
    if (shuffle) {
      for (let i = vocabDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [vocabDeck[i], vocabDeck[j]] = [vocabDeck[j], vocabDeck[i]];
      }
    }
    vocabFlashIdx = 0;
    vocabFlashRevealed = false;
    vocabFlash = true;
    render();
  }

  function renderVocabView(data) {
    const words = data.newsWords || [];
    if (!words.length) {
      vocabFlash = false;
      return `<div class="empty-state"><h3>还没有收藏新闻生词</h3><p>点正文高亮词或展开词汇卡点「☆」即可收藏，支持一键闪卡复习。</p><button type="button" class="outline-btn" data-news-mode="feed">回到今日新闻</button></div>`;
    }
    if (vocabFlash) {
      if (!vocabDeck.length || vocabFlashIdx >= vocabDeck.length) {
        return `<div class="flash-done">
          <h3>✓ 本轮 ${vocabDeck.length || words.length} 个新闻生词已复习完</h3>
          <p>继续精读今日新闻可以随时补充新词。</p>
          <div class="a2-actions">
            <button type="button" class="primary-btn" data-news-flash-shuffle>打乱再来一轮</button>
            <button type="button" class="outline-btn" data-news-flash-exit>回到生词列表</button>
          </div>
        </div>`;
      }
      const cur = vocabDeck[vocabFlashIdx];
      return `<div class="news-vocab-flash-wrap">
        <div class="news-edition-bar">
          <button type="button" class="text-btn" data-news-flash-exit>← 返回列表</button>
          <span class="a2-meta">第 ${vocabFlashIdx + 1} / ${vocabDeck.length} 词</span>
        </div>
        <div class="flash-card">
          <div class="flash-card-top">
            <span class="pill">新闻生词</span>
            <div class="flash-top-tools">
              <button type="button" class="text-btn flash-speak" data-news-speak="${esc(cur.nl)}" data-news-rate="0.9" data-news-notice-id="vocab-flash">${ICON_SPEAK} 朗读</button>
              <button type="button" class="text-btn" data-news-word="${esc(cur.nl)}" data-news-zh="${esc(cur.zh)}" data-news-note="${esc(cur.note || '')}" aria-label="移出生词本">★ 已收藏</button>
            </div>
          </div>
          <div class="flash-front" lang="nl">${esc(cur.nl)}</div>
          ${vocabFlashRevealed
            ? `<div class="flash-back"><strong>${esc(cur.zh)}</strong>${cur.note ? `<p>${esc(cur.note)}</p>` : ''}</div>
               <div class="flash-actions">
                 <button type="button" class="outline-btn" data-news-flash-next>再记一次</button>
                 <button type="button" class="primary-btn" data-news-flash-next>记住了 · 下一张 →</button>
               </div>`
            : `<div class="flash-actions"><button type="button" class="primary-btn" data-news-flash-reveal>查看释义</button></div>`}
          ${ttsNotice.id === 'vocab-flash' && ttsNotice.text ? `<p class="news-tts-msg" role="status">${esc(ttsNotice.text)}</p>` : ''}
        </div>
      </div>`;
    }
    return `<div class="news-edition-bar">
      <span class="news-vocab-count">共 ${words.length} 个生词</span>
      <div class="news-vocab-head-actions">
        <button type="button" class="primary-btn news-flash-btn" data-news-flash-start>闪卡复习 →</button>
        <button type="button" class="outline-btn news-copy-btn" data-news-copy-vocab>复制清单</button>
      </div>
    </div>
    ${ttsNotice.id === 'vocab-list' && ttsNotice.text ? `<p class="news-tts-msg" role="status">${esc(ttsNotice.text)}</p>` : ''}
    <div class="news-saved-cards">${words.map(w => `<article class="news-saved-card">
      <div class="news-saved-copy">
        <strong lang="nl">${esc(w.nl)}</strong>
        <span>${esc(w.zh)}</span>
        ${w.note ? `<small>${esc(w.note)}</small>` : ''}
      </div>
      <div class="word-row-actions">
        <button type="button" class="word-icon-btn" data-news-speak="${esc(w.nl)}" data-news-rate="0.9" data-news-notice-id="vocab-list" title="朗读荷语" aria-label="朗读 ${esc(w.nl)}">${ICON_SPEAK}</button>
        <button type="button" class="word-icon-btn saved" data-news-word="${esc(w.nl)}" data-news-zh="${esc(w.zh)}" data-news-note="${esc(w.note || '')}" aria-pressed="true" title="移出生词本" aria-label="移出生词本 ${esc(w.nl)}">★</button>
      </div>
    </article>`).join('')}</div>`;
  }

  function renderFeedView(data) {
    if (loading) {
      return `<div class="skeleton-card" aria-hidden="true"><div class="skeleton-line short"></div><div class="skeleton-line tall"></div><div class="skeleton-line medium"></div></div>`;
    }
    if (loadError) {
      return `<div class="empty-state error-state"><h3>${esc(loadError)}</h3><button type="button" class="outline-btn" data-news-retry>重新加载</button></div>`;
    }
    const edition = currentEdition();
    if (!edition || !edition.items?.length) {
      return `<div class="empty-state"><h3>今日简报准备中</h3><p>每日荷兰时间早 7:00 更新。</p></div>`;
    }

    const savedSet = new Set((data.newsWords || []).map(w => w.nl.toLowerCase()));
    const readSet = new Set(data.newsRead || []);
    const totalCount = edition.items.length;
    const readInEdition = edition.items.filter(it => readSet.has(it.id)).length;
    const streak = readStreakDays();

    const masthead = `${renderIntegratedMasthead({
      mastheadDateText: mastheadDate(edition.day),
      editionIsStarter: edition.isStarter,
      totalNews: totalCount,
      readNews: readInEdition,
      newsStreak: streak,
      storage,
      ledger,
      phrasePeekOpen: pulsePeekOpen,
    })}
    ${editions.length > 1 ? `<div class="news-day-strip" role="group" aria-label="切换往期简报">${editions.map((ed, idx) =>
      `<button type="button" class="news-day-pill ${ed.day === edition.day ? 'active' : ''}" data-news-day="${esc(ed.day)}" aria-pressed="${ed.day === edition.day}">${esc(dayLabel(ed.day, idx))}</button>`
    ).join('')}</div>` : ''}`;

    const cards = edition.items.map((item, idx) => {
      const cat = categoryMeta(item.category);
      const isLead = idx === 0;
      const isExpanded = expandedItems.has(item.id);
      const isRead = readSet.has(item.id);
      const answered = quizAnswers.get(item.id);
      const isFlipped = flippedItems.has(item.id);
      const showGloss = isGlossed(item.id);
      const activeIdx = inspectedWord.has(item.id) ? inspectedWord.get(item.id) : -1;
      const activeVocab = activeIdx >= 0 ? (item.vocab || [])[activeIdx] : null;
      const slowKey = `${item.id}:slow`;
      const normKey = `${item.id}:norm`;
      const freshStamp = formatFreshTime(item.publishedAt);
      const drawer = openDrawers.get(item.id) || (answered ? 'quiz' : '');
      const vocabList = item.vocab || [];
      const vocabCountItem = vocabList.length;
      const numLabel = String(idx + 1).padStart(2, '0');
      const teaser = item.summaryZh || item.bodyZh || '';
      const eng = getCachedEngagement('news', item.id);
      const likeCount = Number(eng.reactions?.like || 0);
      const liked = eng.mine.has('like');
      const commentCount = Number(eng.comments || 0);
      const commentsOpen = openComments.has(item.id);

      const catBadge = `<span class="news-cat-badge tone-${cat.key}">${cat.icon}<span>${esc(cat.label)}</span></span>`;
      const sourceText = `${freshStamp ? `${freshStamp} · ` : ''}${item.sourceName || '原文'}`;
      const sourceLinkHtml = item.sourceUrl
        ? `<a class="news-source-pill" href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(sourceText)} ↗</a>`
        : `<span class="news-fresh-meta">${esc(freshStamp || `#${numLabel}`)}</span>`;

      const compactSocial = `<div class="news-social-group">
        <button type="button" class="news-act-btn ${liked ? 'active' : ''}" data-news-like="${esc(item.id)}" aria-pressed="${liked}" aria-label="点赞这篇资讯" title="赞">${ICON_THUMB}${likeCount > 0 ? `<span>${likeCount}</span>` : ''}</button>
        <button type="button" class="news-act-btn" data-news-open-comments="${esc(item.id)}" aria-label="查看或发表评论" title="评论">${ICON_CHAT}${commentCount > 0 ? `<span>${commentCount}</span>` : ''}</button>
      </div>`;

      if (!isExpanded) {
        const previewChips = vocabList.slice(0, 3).map((v, vi) =>
          `<button type="button" class="news-preview-word" data-news-expand-word="${esc(item.id)}" data-vocab-idx="${vi}" lang="nl">${esc(v.nl)}</button>`
        ).join('');

        if (isLead) {
          return `<article class="news-card is-lead tone-${cat.key} ${isRead ? 'is-read' : ''}" data-news-card-toggle="${esc(item.id)}" tabindex="0" role="region" aria-label="${esc(item.titleZh)}">
            <div class="news-lead-grid">
              <div class="news-lead-body">
                <div class="news-card-head">
                  <div class="news-tags">
                    <span class="news-lead-tag">头条 ${numLabel}</span>
                    ${catBadge}
                    <span class="pill gray">${esc(item.level || 'A2+')}</span>
                    ${isRead ? '<span class="pill news-read-pill">✓ 已读</span>' : ''}
                  </div>
                  ${sourceLinkHtml}
                </div>
                <h3 class="news-headline-zh">${esc(item.titleZh)}</h3>
                <p class="news-headline-nl" lang="nl">${esc(item.titleNl)}</p>
                ${teaser ? `<p class="news-teaser">${esc(teaser)}</p>` : ''}
                ${previewChips ? `<div class="news-preview-words" aria-label="核心词汇预览">${previewChips}</div>` : ''}
                <div class="news-card-cta-row">
                  <button type="button" class="news-open-btn primary" data-news-expand="${esc(item.id)}">开始荷语精读 →</button>
                  <button type="button" class="soft-btn news-tts-btn ${speakingKey === slowKey ? 'is-playing' : ''}" data-news-speak="${esc(item.bodyNl)}" data-news-rate="0.82" data-news-speak-key="${esc(slowKey)}" data-news-notice-id="${esc(item.id)}">${speakingKey === slowKey ? `${ICON_STOP} 停止` : `${ICON_SPEAK} 听荷语`}</button>
                  ${compactSocial}
                </div>
                ${ttsNotice.id === item.id && ttsNotice.text ? `<p class="news-tts-msg" role="status">${esc(ttsNotice.text)}</p>` : ''}
              </div>
              <div class="news-lead-visual tone-${cat.key}" aria-hidden="true">
                <div class="news-visual-emblem">${cat.icon}</div>
                <span class="news-visual-num">${numLabel}</span>
                <div class="news-visual-meta">
                  <strong>${esc(cat.label)}</strong>
                  <span>${esc(item.level || 'A2+')} · 约 1 分钟精读</span>
                </div>
              </div>
            </div>
          </article>`;
        }

        return `<article class="news-card is-brief tone-${cat.key} ${isRead ? 'is-read' : ''}" data-news-card-toggle="${esc(item.id)}" tabindex="0" role="region" aria-label="${esc(item.titleZh)}">
          <div class="news-card-head">
            <div class="news-tags">
              <span class="news-brief-num">${numLabel}</span>
              ${catBadge}
              <span class="pill gray">${esc(item.level || 'A2+')}</span>
              ${isRead ? '<span class="pill news-read-pill">✓</span>' : ''}
            </div>
            <span class="news-brief-source">${esc(freshStamp || item.sourceName || '')}</span>
          </div>
          <h3 class="news-headline-zh">${esc(item.titleZh)}</h3>
          <p class="news-headline-nl" lang="nl">${esc(item.titleNl)}</p>
          ${teaser ? `<p class="news-brief-teaser">${esc(teaser)}</p>` : ''}
          <div class="news-brief-foot">
            ${compactSocial}
            <button type="button" class="news-open-link" data-news-expand="${esc(item.id)}">展开精读 ${ICON_CHEVRON}</button>
          </div>
        </article>`;
      }

      const popHtml = activeVocab && !isFlipped ? (() => {
        const saved = savedSet.has(activeVocab.nl.toLowerCase());
        return `<div class="news-word-pop" role="region" aria-label="词汇注释">
          <div class="news-word-pop-copy">
            <strong lang="nl">${esc(activeVocab.nl)}</strong>
            <span>${esc(activeVocab.zh)}</span>
            ${activeVocab.note ? `<small>${esc(activeVocab.note)}</small>` : ''}
          </div>
          <div class="news-vocab-btns">
            <button type="button" class="word-icon-btn" data-news-speak="${esc(activeVocab.nl)}" data-news-rate="0.9" data-news-notice-id="${esc(item.id)}" title="朗读" aria-label="朗读 ${esc(activeVocab.nl)}">${ICON_SPEAK}</button>
            <button type="button" class="word-icon-btn ${saved ? 'saved' : ''}" data-news-word="${esc(activeVocab.nl)}" data-news-zh="${esc(activeVocab.zh)}" data-news-note="${esc(activeVocab.note || '')}" aria-pressed="${saved}" title="${saved ? '移出生词本' : '加入生词本'}" aria-label="${saved ? '移出生词本' : '加入生词本'} ${esc(activeVocab.nl)}">${saved ? '★' : '☆'}</button>
            <button type="button" class="word-icon-btn" data-news-pop-close="${esc(item.id)}" title="关闭" aria-label="关闭词汇提示">✕</button>
          </div>
        </div>`;
      })() : '';

      const vocabHtml = vocabList.map(v => {
        const saved = savedSet.has(v.nl.toLowerCase());
        return `<div class="news-vocab-chip">
          <div class="news-vocab-main"><strong lang="nl">${esc(v.nl)}</strong><span>${esc(v.zh)}</span>${v.note ? `<small>${esc(v.note)}</small>` : ''}</div>
          <div class="news-vocab-btns">
            <button type="button" class="word-icon-btn" data-news-speak="${esc(v.nl)}" data-news-rate="0.9" data-news-notice-id="${esc(item.id)}" title="朗读词汇" aria-label="朗读 ${esc(v.nl)}">${ICON_SPEAK}</button>
            <button type="button" class="word-icon-btn ${saved ? 'saved' : ''}" data-news-word="${esc(v.nl)}" data-news-zh="${esc(v.zh)}" data-news-note="${esc(v.note || '')}" aria-pressed="${saved}" title="${saved ? '移出生词本' : '加入新闻生词本'}" aria-label="${saved ? '移出生词本' : '加入新闻生词本'} ${esc(v.nl)}">${saved ? '★' : '☆'}</button>
          </div>
        </div>`;
      }).join('');

      const q = item.question;
      const letters = ['A', 'B', 'C', 'D'];
      const qStatText = answered
        ? formatQuizStatHint(getCachedQuizStat('news_quiz', item.id), { userChoice: answered.choice, userCorrect: answered.correct, noun: '荷友' })
        : '';
      const quizHtml = q ? `<div class="news-quiz ${drawer === 'quiz' ? 'is-open' : ''}">
        <p class="news-quiz-q"><span class="pill">快测</span> <span lang="nl">${esc(q.promptNl)}</span></p>
        <div class="news-quiz-opts">${q.options.map((opt, oi) => {
          const picked = answered?.choice === oi;
          const isRight = answered && oi === q.answer;
          const isWrong = answered && picked && oi !== q.answer;
          return `<button type="button" class="news-opt-btn ${isRight ? 'correct' : isWrong ? 'wrong' : ''}" data-news-quiz="${esc(item.id)}" data-news-opt="${oi}" ${answered ? 'disabled' : ''} lang="nl"><b class="opt-letter" aria-hidden="true">${letters[oi] || oi + 1}</b><span>${esc(opt)}</span></button>`;
        }).join('')}</div>
        ${answered ? `<p class="news-quiz-fb ${answered.correct ? 'ok' : 'miss'}"><strong>${answered.correct ? '✓ 理解准确' : '✗ 再看关键句'}</strong> · ${esc(q.whyZh)}${qStatText ? `<span class="news-quiz-stat"> · ${esc(qStatText)}</span>` : ''}</p>` : ''}
      </div>` : '';

      const readerBody = isFlipped
        ? `<p class="news-body-zh">${esc(item.bodyZh || item.summaryZh)}</p>`
        : `<p class="news-body-nl" lang="nl">${annotateDutchBody(item.bodyNl, vocabList, item.id, showGloss, activeIdx)}</p>`;

      return `<article class="news-card is-expanded tone-${cat.key} ${isRead ? 'is-read' : ''}" data-news-expanded="${esc(item.id)}">
        <div class="news-card-head is-expanded-head">
          <div class="news-tags">
            ${catBadge}
            <span class="pill gray">${esc(item.level || 'A2+')}</span>
            ${isRead ? '<span class="pill news-read-pill">✓ 已读</span>' : ''}
          </div>
          <button type="button" class="news-collapse-btn" data-news-collapse="${esc(item.id)}" aria-expanded="true">收起 ${ICON_CHEVRON}</button>
        </div>
        <h3 class="news-expanded-nl" lang="nl">${esc(item.titleNl)}</h3>
        <div class="news-expanded-sub">
          <p class="news-title-zh">${esc(item.titleZh)}</p>
          ${sourceLinkHtml}
        </div>
        <div class="news-card-split">
          <div class="news-main-col">
            <div class="news-reader ${isFlipped ? 'is-flipped' : ''} ${showGloss && !isFlipped ? 'is-glossed' : ''}">
              <div class="news-reader-bar">
                <span class="news-reader-hint">${isFlipped ? '中文译文' : '点划线词可查释义'}</span>
                <div class="news-reader-tools" role="group" aria-label="阅读辅助开关">
                  <button type="button" class="reader-pill ${showGloss && !isFlipped ? 'active' : ''}" data-news-gloss="${esc(item.id)}" aria-pressed="${showGloss && !isFlipped}" ${isFlipped ? 'disabled' : ''}>词注</button>
                  <button type="button" class="reader-pill ${isFlipped ? 'active' : ''}" data-news-flip="${esc(item.id)}" aria-pressed="${isFlipped}">${isFlipped ? '原文' : '译文'}</button>
                </div>
              </div>
              <div class="news-reader-face">${readerBody}</div>
            </div>
            ${popHtml}
            <div class="news-audio-bar">
              <div class="news-tts-group">
                <button type="button" class="soft-btn news-tts-btn ${speakingKey === slowKey ? 'is-playing' : ''}" data-news-speak="${esc(item.bodyNl)}" data-news-rate="0.82" data-news-speak-key="${esc(slowKey)}" data-news-notice-id="${esc(item.id)}">${speakingKey === slowKey ? `${ICON_STOP} 停止` : `${ICON_SPEAK} 慢速`}</button>
                <button type="button" class="outline-btn news-tts-btn ${speakingKey === normKey ? 'is-playing' : ''}" data-news-speak="${esc(item.bodyNl)}" data-news-rate="0.98" data-news-speak-key="${esc(normKey)}" data-news-notice-id="${esc(item.id)}">${speakingKey === normKey ? `${ICON_STOP} 停止` : `${ICON_SPEAK} 原速`}</button>
              </div>
              <div class="news-drawer-toggles">
                ${vocabCountItem ? `<button type="button" class="news-drawer-btn ${drawer === 'vocab' ? 'active' : ''}" data-news-drawer="${esc(item.id)}" data-drawer-kind="vocab" aria-expanded="${drawer === 'vocab'}">词汇 (${vocabCountItem}) ${ICON_CHEVRON}</button>` : ''}
                ${q ? `<button type="button" class="news-drawer-btn ${drawer === 'quiz' ? 'active' : ''} ${answered ? (answered.correct ? 'done-ok' : 'done-miss') : ''}" data-news-drawer="${esc(item.id)}" data-drawer-kind="quiz" aria-expanded="${drawer === 'quiz'}">${answered ? (answered.correct ? '✓ 快测' : '快测解析') : '快测'} ${ICON_CHEVRON}</button>` : ''}
              </div>
            </div>
            ${ttsNotice.id === item.id && ttsNotice.text ? `<p class="news-tts-msg" role="status">${esc(ttsNotice.text)}</p>` : ''}
          </div>
          <div class="news-side-col ${drawer ? `open-${drawer}` : ''}">
            ${vocabCountItem ? `<div class="news-vocab-section ${drawer === 'vocab' ? 'is-open' : ''}"><h4>核心词汇 · ${vocabCountItem}</h4><div class="news-vocab-grid">${vocabHtml}</div></div>` : ''}
            ${quizHtml}
          </div>
        </div>
        <div class="news-expanded-foot">
          <button type="button" class="news-foot-btn ${liked ? 'active' : ''}" data-news-like="${esc(item.id)}" aria-pressed="${liked}">${ICON_THUMB}<span>${likeCount > 0 ? `赞 ${likeCount}` : '赞'}</span></button>
          <button type="button" class="news-foot-btn ${commentsOpen ? 'active' : ''}" data-news-toggle-comments="${esc(item.id)}" aria-expanded="${commentsOpen}">${ICON_CHAT}<span>${commentCount > 0 ? `评论 ${commentCount}` : '评论'}</span></button>
        </div>
        ${commentsOpen ? `<div class="news-comments-slot" data-news-comments-slot="${esc(item.id)}"></div>` : ''}
      </article>`;
    }).join('');

    const exploreStrip = `<div class="news-explore-strip" aria-label="更多在荷内容">
      <button type="button" class="news-explore-card is-city" data-news-mode="city">
        <span class="news-explore-eyebrow">荷兰六城周末精选</span>
        <strong>近期城市活动${cityCount ? ` · ${cityCount} 场` : ''}</strong>
        <span class="news-explore-sub">市集展览与免费活动 →</span>
      </button>
      <button type="button" class="news-explore-card is-a2" data-dutch-pillar="a2">
        <span class="news-explore-eyebrow">DUO 融入考试免费题库</span>
        <strong>A2 五科备考 · 222 题</strong>
        <span class="news-explore-sub">模拟卷与 150 词闪卡 →</span>
      </button>
    </div>`;

    return `${masthead}
      <div class="news-list">${cards}</div>
      ${exploreStrip}`;
  }

  function mountOpenCommentSlots() {
    const edition = currentEdition();
    if (!edition) return;
    root.querySelectorAll('[data-news-comments-slot]').forEach(slot => {
      const id = slot.dataset.newsCommentsSlot;
      const item = edition.items.find(it => it.id === id);
      if (!item) return;
      mountCommentThread(slot, {
        targetType: 'news',
        targetId: id,
        engagementType: 'news',
        targetLabel: item.titleZh,
        promptText: item.discussPromptZh || '',
        emptyText: '还没有评论，聊聊你的看法或学到的词吧',
        placeholder: '写一句看法或在荷体验…',
        submitLabel: '发送',
        variant: 'compact',
        requireAuth: hooks.requireAuth,
        onReport: hooks.onReport,
        toast: hooks.toast,
        onCountChange: () => syncSocialButtons(id),
      });
    });
  }

  function render() {
    const data = ledger.read();
    const vocabCount = (data.newsWords || []).length;
    root.innerHTML = `<div class="a2-content news-shell">
      <nav class="view-switch news-subtabs" role="tablist" aria-label="资讯内容切换">
        <button type="button" class="${viewMode === 'feed' ? 'active' : ''}" data-news-mode="feed" role="tab" aria-selected="${viewMode === 'feed'}" aria-pressed="${viewMode === 'feed'}">今日新闻</button>
        <button type="button" class="${viewMode === 'city' ? 'active' : ''}" data-news-mode="city" role="tab" aria-selected="${viewMode === 'city'}" aria-pressed="${viewMode === 'city'}">城市活动${cityCount ? ` <span>${cityCount}</span>` : ''}</button>
        <button type="button" class="${viewMode === 'vocab' ? 'active' : ''}" data-news-mode="vocab" role="tab" aria-selected="${viewMode === 'vocab'}" aria-pressed="${viewMode === 'vocab'}">★ 生词${vocabCount ? ` <span>${vocabCount}</span>` : ''}</button>
      </nav>
      ${viewMode === 'city' ? '' : viewMode === 'vocab' ? renderVocabView(data) : renderFeedView(data)}
    </div>`;
    if (viewMode === 'feed') mountOpenCommentSlots();
  }

  root.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('[data-news-card-toggle]');
    if (card && e.target === card) {
      e.preventDefault();
      expandedItems.add(card.dataset.newsCardToggle);
      render();
    }
  });

  root.addEventListener('click', e => {
    const pulsePlayBtn = e.target.closest('[data-pulse-play]');
    if (pulsePlayBtn) {
      e.stopPropagation();
      stopSpeech();
      playPulseClip(pulsePlayBtn.dataset.pulsePlay, {
        rate: 1,
        fallbackText: pulsePlayBtn.dataset.pulseText || '',
      });
      return;
    }
    if (e.target.closest('[data-pulse-peek]')) {
      e.stopPropagation();
      pulsePeekOpen = !pulsePeekOpen;
      render();
      return;
    }
    const pulseSaveBtn = e.target.closest('[data-pulse-save-phrase]');
    if (pulseSaveBtn) {
      e.stopPropagation();
      const saved = ledger.toggleNewsWord({
        nl: pulseSaveBtn.dataset.pulseSavePhrase,
        zh: pulseSaveBtn.dataset.pulseSaveZh || '',
        note: pulseSaveBtn.dataset.pulseSaveNote || '',
      });
      hooks.onChange?.();
      hooks.toast?.(saved ? '已存入生词本' : '已移出生词本');
      render();
      return;
    }
    if (e.target.closest('[data-pulse-open]')) {
      e.stopPropagation();
      stopSpeech();
      stopPulseAudio();
      pulseModal.open();
      return;
    }
    const likeBtn = e.target.closest('[data-news-like]');
    if (likeBtn) {
      e.stopPropagation();
      const id = likeBtn.dataset.newsLike;
      const prev = getCachedEngagement('news', id);
      const willLike = !prev.mine.has('like');
      toggleReaction('news', id, 'like').then(() => {
        syncSocialButtons(id);
      }).catch(err => {
        syncSocialButtons(id);
        hooks.toast?.(err.message || '操作失败');
      });
      // Instant optimistic update
      syncSocialButtons(id);
      if (willLike) hooks.toast?.('已赞');
      return;
    }
    const openCommentBtn = e.target.closest('[data-news-open-comments]');
    if (openCommentBtn) {
      e.stopPropagation();
      const id = openCommentBtn.dataset.newsOpenComments;
      expandedItems.add(id);
      openComments.add(id);
      render();
      root.querySelector(`[data-news-comments-slot="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const toggleCommentBtn = e.target.closest('[data-news-toggle-comments]');
    if (toggleCommentBtn) {
      const id = toggleCommentBtn.dataset.newsToggleComments;
      if (openComments.has(id)) openComments.delete(id);
      else openComments.add(id);
      render();
      if (openComments.has(id)) {
        root.querySelector(`[data-news-comments-slot="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }
    const modeBtn = e.target.closest('[data-news-mode]');
    if (modeBtn) {
      setMode(modeBtn.dataset.newsMode);
      return;
    }
    const dayBtn = e.target.closest('[data-news-day]');
    if (dayBtn) {
      stopSpeech();
      selectedDay = dayBtn.dataset.newsDay;
      expandedItems.clear();
      openComments.clear();
      render();
      loadEngagementForEdition();
      return;
    }
    if (e.target.closest('[data-news-retry]')) {
      ensureLoaded(true);
      return;
    }
    const expandWordBtn = e.target.closest('[data-news-expand-word]');
    if (expandWordBtn) {
      const id = expandWordBtn.dataset.newsExpandWord;
      const idx = Number(expandWordBtn.dataset.vocabIdx);
      expandedItems.add(id);
      flippedItems.delete(id);
      if (Number.isInteger(idx) && idx >= 0) inspectedWord.set(id, idx);
      render();
      return;
    }
    const expandBtn = e.target.closest('[data-news-expand]');
    if (expandBtn) {
      expandedItems.add(expandBtn.dataset.newsExpand);
      render();
      return;
    }
    const collapseBtn = e.target.closest('[data-news-collapse]');
    if (collapseBtn) {
      const id = collapseBtn.dataset.newsCollapse;
      expandedItems.delete(id);
      openComments.delete(id);
      if (speakingKey.startsWith(`${id}:`)) stopSpeech();
      render();
      return;
    }
    const drawerBtn = e.target.closest('[data-news-drawer]');
    if (drawerBtn) {
      const id = drawerBtn.dataset.newsDrawer;
      const kind = drawerBtn.dataset.drawerKind;
      openDrawers.set(id, openDrawers.get(id) === kind ? '' : kind);
      render();
      return;
    }
    const flipBtn = e.target.closest('[data-news-flip]');
    if (flipBtn) {
      const id = flipBtn.dataset.newsFlip;
      if (flippedItems.has(id)) flippedItems.delete(id);
      else { flippedItems.add(id); inspectedWord.delete(id); }
      render();
      return;
    }
    const glossBtn = e.target.closest('[data-news-gloss]');
    if (glossBtn && !glossBtn.disabled) {
      const id = glossBtn.dataset.newsGloss;
      const next = !isGlossed(id);
      glossedItems.set(id, next);
      defaultGloss = next;
      try { storage?.setItem('hebao_news_gloss', next ? '1' : '0'); } catch {}
      render();
      return;
    }
    const inspectBtn = e.target.closest('[data-news-inspect]');
    if (inspectBtn) {
      const id = inspectBtn.dataset.newsInspect;
      const idx = Number(inspectBtn.dataset.vocabIdx);
      if (inspectedWord.get(id) === idx) inspectedWord.delete(id);
      else inspectedWord.set(id, idx);
      render();
      return;
    }
    const closePop = e.target.closest('[data-news-pop-close]');
    if (closePop) {
      inspectedWord.delete(closePop.dataset.newsPopClose);
      render();
      return;
    }
    const speakBtn = e.target.closest('[data-news-speak]');
    if (speakBtn) {
      const noticeId = speakBtn.dataset.newsNoticeId || '';
      const ok = speakDutch(speakBtn.dataset.newsSpeak, Number(speakBtn.dataset.newsRate) || 0.92, speakBtn.dataset.newsSpeakKey || '');
      if (!ok) {
        ttsNotice = { id: noticeId, text: '当前设备未检测到荷兰语语音包，可使用「词注」或「译文」精读。' };
        render();
      }
      return;
    }
    const wordBtn = e.target.closest('[data-news-word]');
    if (wordBtn) {
      ledger.toggleNewsWord({
        nl: wordBtn.dataset.newsWord,
        zh: wordBtn.dataset.newsZh,
        note: wordBtn.dataset.newsNote,
      });
      hooks.onChange?.();
      if (vocabFlash) {
        const remaining = ledger.read().newsWords || [];
        vocabDeck = vocabDeck.filter(w => remaining.some(r => r.nl.toLowerCase() === w.nl.toLowerCase()));
        if (vocabFlashIdx >= vocabDeck.length) vocabFlashIdx = Math.max(0, vocabDeck.length - 1);
      }
      render();
      return;
    }
    if (e.target.closest('[data-news-flash-start]')) {
      startVocabFlash(ledger.read().newsWords || [], false);
      return;
    }
    if (e.target.closest('[data-news-flash-shuffle]')) {
      startVocabFlash(ledger.read().newsWords || [], true);
      return;
    }
    if (e.target.closest('[data-news-flash-exit]')) {
      vocabFlash = false;
      render();
      return;
    }
    if (e.target.closest('[data-news-flash-reveal]')) {
      vocabFlashRevealed = true;
      render();
      return;
    }
    if (e.target.closest('[data-news-flash-next]')) {
      vocabFlashIdx++;
      vocabFlashRevealed = false;
      render();
      return;
    }
    if (e.target.closest('[data-news-copy-vocab]')) {
      const words = ledger.read().newsWords || [];
      if (!words.length) return;
      const text = words.map(w => `${w.nl}\t${w.zh}${w.note ? `（${w.note}）` : ''}`).join('\n');
      hooks.onCopyText?.(text, `已复制 ${words.length} 个荷语生词，可直接粘贴到笔记或 Anki`);
      return;
    }
    if (e.target.closest('[data-news-copy-link]')) {
      const edition = currentEdition();
      const headline = edition?.items?.[0]?.titleZh ? `「${edition.items[0].titleZh}」` : '';
      const text = `今日荷语精读（A2+/B1）${headline}\nhttps://hebaogj.xyz/news?from=news_share`;
      hooks.onCopyText?.(text, '分享链接已复制');
      return;
    }
    const optBtn = e.target.closest('[data-news-quiz]');
    if (optBtn) {
      const itemId = optBtn.dataset.newsQuiz;
      const choice = Number(optBtn.dataset.newsOpt);
      const edition = currentEdition();
      const item = edition?.items?.find(it => it.id === itemId);
      if (!item?.question) return;
      const correct = choice === item.question.answer;
      quizAnswers.set(itemId, { choice, correct });
      openDrawers.set(itemId, 'quiz');
      ledger.markNewsRead(itemId);
      recordReadToday();
      hooks.onChange?.();
      hooks.onNewsRead?.();
      render();
      recordQuizStat('news_quiz', itemId, correct, choice).then(stat => {
        const hint = formatQuizStatHint(stat, { userChoice: choice, userCorrect: correct, noun: '荷友' });
        if (!hint) return;
        const card = root.querySelector(`[data-news-expanded="${CSS.escape(itemId)}"] .news-quiz-fb`);
        if (card && !card.querySelector('.news-quiz-stat')) {
          const span = document.createElement('span');
          span.className = 'news-quiz-stat';
          span.textContent = ` · ${hint}`;
          card.appendChild(span);
        }
      });
      return;
    }
    if (e.target.closest('[data-news-poster]')) {
      const edition = currentEdition();
      if (!edition || !hooks.onSharePoster) return;
      const readSet = new Set(ledger.read().newsRead || []);
      const readCount = edition.items.filter(it => readSet.has(it.id)).length;
      const streak = readStreakDays();
      const sampleVocab = edition.items
        .flatMap(it => (it.vocab || []).slice(0, 1))
        .slice(0, 3)
        .map(v => `${v.nl} — ${v.zh}`);
      hooks.onSharePoster({
        badge: `荷包 · 每日荷语精读 (${edition.day})`,
        title: '今日荷兰本地资讯精读',
        subtitle: 'A2+/B1 原创分级改写 · 每天 2 分钟积累地道荷语',
        stat: (readCount > 0 ? `今日已完成 ${readCount}/${edition.items.length} 篇精读自测` : `本期精选 ${edition.items.length} 条在荷实用荷语新闻`) + (streak >= 2 ? ` · 连续 ${streak} 天` : ''),
        highlights: [
          ...edition.items.slice(0, 2).map(it => it.titleZh),
          ...sampleVocab,
        ].slice(0, 5),
        footerHint: '免费每日荷语新闻精读、DUO A2 五科模拟卷与 AI 写作批改',
        targetPath: '/news?from=news_card',
        fileName: `荷包-荷语精读-${edition.day}.jpg`,
        shareCopy: `今日荷语精读打卡（${edition.day}）\n${edition.items.map(it => `• ${it.titleZh}`).join('\n')}\n\n免费每日荷语资讯与 A2 备考：https://hebaogj.xyz/news?from=news_card`,
      });
      return;
    }
    const cardToggle = e.target.closest('[data-news-card-toggle]');
    if (cardToggle && !e.target.closest('a, button')) {
      expandedItems.add(cardToggle.dataset.newsCardToggle);
      render();
    }
  });

  return {
    open: (mode) => {
      if (mode && ['feed', 'city', 'vocab'].includes(mode)) viewMode = mode;
      hooks.onModeChange?.(viewMode);
      if (viewMode === 'city') { render(); return; }
      ensureLoaded(false);
    },
    setMode,
    getMode: () => viewMode,
    setCityCount: count => {
      const next = Number(count) || 0;
      if (next !== cityCount) { cityCount = next; render(); }
    },
    refresh: () => render(),
    pause: stopSpeech,
  };
}
