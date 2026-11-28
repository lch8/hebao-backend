import { escapeHtml as esc } from './activity-view.js';
import { openPrepLedger } from './a2-progress.js';

const ICON_SPEAK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const ICON_STOP = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const ICON_CHEVRON = '<svg class="ui-ico ui-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

function dayLabel(dayStr, index) {
  const m = String(dayStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayStr;
  const base = `${Number(m[2])}月${Number(m[3])}日`;
  return index === 0 ? `${base} · 最新` : base;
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

  // News saved-vocab inline flashcard state
  let vocabFlash = false;
  let vocabDeck = [];
  let vocabFlashIdx = 0;
  let vocabFlashRevealed = false;

  let defaultGloss = false;
  try { defaultGloss = storage?.getItem('hebao_news_gloss') === '1'; } catch {}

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
    if (editions.length && !force) { render(); return; }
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
    const readInEdition = edition.items.filter(it => readSet.has(it.id)).length;

    const leftMeta = editions.length > 1
      ? `<div class="news-day-pills" role="group" aria-label="选择简报日期">${editions.map((ed, idx) =>
          `<button type="button" class="news-day-pill ${ed.day === edition.day ? 'active' : ''}" data-news-day="${esc(ed.day)}" aria-pressed="${ed.day === edition.day}">${esc(dayLabel(ed.day, idx))}</button>`
        ).join('')}</div>`
      : (edition.isStarter
          ? `<span class="news-starter-tag">样刊 · 早 7:00 更新</span>`
          : `<span class="news-date-stamp">${esc(dayLabel(edition.day, 0))}</span>`);

    const utilityLine = `<div class="news-utility-line">
      <div class="news-utility-left">${leftMeta}</div>
      <div class="news-utility-right">
        <span class="news-read-count">已读 ${readInEdition}/${edition.items.length}</span>
        <button type="button" class="news-util-btn" data-news-copy-link>分享</button>
        <button type="button" class="news-util-btn primary" data-news-poster>打卡图</button>
      </div>
    </div>`;

    const cards = edition.items.map((item, idx) => {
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
      const vocabCountItem = (item.vocab || []).length;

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

      const vocabHtml = (item.vocab || []).map(v => {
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
      const quizHtml = q ? `<div class="news-quiz ${drawer === 'quiz' ? 'is-open' : ''}">
        <p class="news-quiz-q"><span class="pill">快测</span> <span lang="nl">${esc(q.promptNl)}</span></p>
        <div class="news-quiz-opts">${q.options.map((opt, oi) => {
          const picked = answered?.choice === oi;
          const isRight = answered && oi === q.answer;
          const isWrong = answered && picked && oi !== q.answer;
          return `<button type="button" class="news-opt-btn ${isRight ? 'correct' : isWrong ? 'wrong' : ''}" data-news-quiz="${esc(item.id)}" data-news-opt="${oi}" ${answered ? 'disabled' : ''} lang="nl"><b class="opt-letter" aria-hidden="true">${letters[oi] || oi + 1}</b><span>${esc(opt)}</span></button>`;
        }).join('')}</div>
        ${answered ? `<p class="news-quiz-fb ${answered.correct ? 'ok' : 'miss'}"><strong>${answered.correct ? '✓ 理解准确' : '✗ 再看关键句'}</strong> · ${esc(q.whyZh)}</p>` : ''}
      </div>` : '';

      const readerBody = isFlipped
        ? `<p class="news-body-zh">${esc(item.bodyZh || item.summaryZh)}</p>`
        : `<p class="news-body-nl" lang="nl">${annotateDutchBody(item.bodyNl, item.vocab, item.id, showGloss, activeIdx)}</p>`;

      const sourceLinkHtml = item.sourceUrl
        ? `<a class="news-source-pill" href="${esc(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${freshStamp ? `${esc(freshStamp)} · ` : ''}${esc(item.sourceName || '原文')} ↗</a>`
        : `<span class="a2-meta news-fresh-meta">${esc(freshStamp || `#${idx + 1}`)}</span>`;

      return `<article class="news-card ${isRead ? 'is-read' : ''}">
        <div class="news-card-head">
          <div class="news-tags">
            <span class="pill">${esc(item.category || '荷兰社会')}</span>
            <span class="pill gray">${esc(item.level || 'A2+')}</span>
            ${isRead ? '<span class="pill news-read-pill">✓ 已读</span>' : ''}
          </div>
          ${sourceLinkHtml}
        </div>
        <h3 lang="nl">${esc(item.titleNl)}</h3>
        <p class="news-title-zh">${esc(item.titleZh)}</p>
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
      </article>`;
    }).join('');

    return `${utilityLine}
      <div class="news-list">${cards}</div>`;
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
  }

  root.addEventListener('click', e => {
    const modeBtn = e.target.closest('[data-news-mode]');
    if (modeBtn) {
      setMode(modeBtn.dataset.newsMode);
      return;
    }
    const dayBtn = e.target.closest('[data-news-day]');
    if (dayBtn) {
      stopSpeech();
      selectedDay = dayBtn.dataset.newsDay;
      render();
      return;
    }
    if (e.target.closest('[data-news-retry]')) {
      ensureLoaded(true);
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
      hooks.onChange?.();
      hooks.onNewsRead?.();
      render();
      return;
    }
    if (e.target.closest('[data-news-poster]')) {
      const edition = currentEdition();
      if (!edition || !hooks.onSharePoster) return;
      const readSet = new Set(ledger.read().newsRead || []);
      const readCount = edition.items.filter(it => readSet.has(it.id)).length;
      const sampleVocab = edition.items
        .flatMap(it => (it.vocab || []).slice(0, 1))
        .slice(0, 3)
        .map(v => `${v.nl} — ${v.zh}`);
      hooks.onSharePoster({
        badge: `荷包 · 每日荷语精读 (${edition.day})`,
        title: '今日荷兰本地资讯精读',
        subtitle: 'A2+/B1 原创分级改写 · 每天 2 分钟积累地道荷语',
        stat: readCount > 0 ? `今日已完成 ${readCount}/${edition.items.length} 篇精读自测` : `本期精选 ${edition.items.length} 条在荷实用荷语新闻`,
        highlights: [
          ...edition.items.slice(0, 2).map(it => it.titleZh),
          ...sampleVocab,
        ].slice(0, 5),
        footerHint: '免费每日荷语新闻精读、DUO A2 五科模拟卷与 AI 写作批改',
        targetPath: '/news?from=news_card',
        fileName: `荷包-荷语精读-${edition.day}.jpg`,
        shareCopy: `今日荷语精读打卡（${edition.day}）\n${edition.items.map(it => `• ${it.titleZh}`).join('\n')}\n\n免费每日荷语资讯与 A2 备考：https://hebaogj.xyz/news?from=news_card`,
      });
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
