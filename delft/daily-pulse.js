import { escapeHtml as esc } from './activity-view.js';
import {
  PULSE_TIERS, PULSE_TIER_META,
  amsterdamDayKey, pulseEditionForDay, recentPulseDays, pulseClipIdFor,
} from './daily-pulse-bank.js';
import {
  ICON_THUMB, ICON_CHAT, ICON_SPARK,
  fetchEngagementBatch, getCachedEngagement, toggleReaction,
  recordQuizStat, mountCommentThread,
} from './engage.js';
import {
  shouldShowResultInstallNudge, dismissResultInstallNudge, triggerPwaInstall,
} from './pwa.js';

const PULSE_KEY = 'hebao_pulse_v1';
const AUDIO_VER = '20261129d';

const ICON_PLAY = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none"/></svg>';
const ICON_STOP = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/></svg>';
const ICON_SPEAK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const ICON_CHEVRON = '<svg class="ui-ico ui-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

let sharedAudio = null;
let currentClipId = '';
let audioListeners = new Set();

function notifyAudioState() {
  for (const fn of audioListeners) {
    try { fn(currentClipId); } catch {}
  }
}

export function subscribePulseAudio(fn) {
  audioListeners.add(fn);
  return () => audioListeners.delete(fn);
}

export function getPlayingPulseClip() {
  return currentClipId;
}

export function stopPulseAudio() {
  if (sharedAudio) {
    try { sharedAudio.pause(); sharedAudio.currentTime = 0; } catch {}
  }
  try { window.speechSynthesis?.cancel(); } catch {}
  if (currentClipId) {
    currentClipId = '';
    notifyAudioState();
  }
}

export function playPulseClip(clipId, { rate = 1, fallbackText = '' } = {}) {
  if (currentClipId === clipId) {
    stopPulseAudio();
    return;
  }
  stopPulseAudio();
  currentClipId = clipId;
  notifyAudioState();

  const src = `/delft/pulse-audio/${encodeURIComponent(clipId)}.mp3?v=${AUDIO_VER}`;
  const finish = () => {
    if (currentClipId === clipId) {
      currentClipId = '';
      notifyAudioState();
    }
  };
  const fallbackSpeak = () => {
    if (!fallbackText || typeof window === 'undefined' || !window.speechSynthesis) {
      finish();
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(fallbackText);
      const voices = window.speechSynthesis.getVoices?.() || [];
      const nl = voices.find(v => /^nl(?:[-_]|$)/i.test(v.lang));
      if (nl) u.voice = nl;
      u.lang = nl?.lang || 'nl-NL';
      u.rate = rate;
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    } catch {
      finish();
    }
  };

  try {
    if (!sharedAudio) sharedAudio = new Audio();
    sharedAudio.onended = finish;
    sharedAudio.onerror = fallbackSpeak;
    sharedAudio.src = src;
    sharedAudio.playbackRate = rate;
    const p = sharedAudio.play();
    if (p && typeof p.catch === 'function') p.catch(fallbackSpeak);
  } catch {
    fallbackSpeak();
  }
}

function emptyTierState() {
  return { answers: [-1, -1, -1], results: [null, null, null], score: 0, completed: false };
}

function normalizeTierState(rec) {
  if (!rec || typeof rec !== 'object') return emptyTierState();
  const answers = [0, 1, 2].map(i => (Number.isInteger(rec.answers?.[i]) ? rec.answers[i] : -1));
  const results = [0, 1, 2].map(i => (typeof rec.results?.[i] === 'boolean' ? rec.results[i] : null));
  const score = results.filter(Boolean).length;
  const completed = Boolean(rec.completed) || results.every(r => typeof r === 'boolean');
  return { answers, results, score, completed };
}

export function readPulseStore(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(PULSE_KEY) || '{}');
    if (raw && typeof raw === 'object' && raw.days && typeof raw.days === 'object') {
      const preferredTier = PULSE_TIERS.includes(raw.preferredTier) ? raw.preferredTier : 'easy';
      return { days: raw.days, preferredTier };
    }
  } catch {}
  return { days: {}, preferredTier: 'easy' };
}

function writePulseStore(storage, store) {
  try {
    const keys = Object.keys(store.days || {}).sort().slice(-60);
    const trimmed = {};
    for (const k of keys) trimmed[k] = store.days[k];
    const preferredTier = PULSE_TIERS.includes(store.preferredTier) ? store.preferredTier : 'easy';
    storage?.setItem(PULSE_KEY, JSON.stringify({ days: trimmed, preferredTier }));
  } catch {}
}

function normalizeDayRecord(rec) {
  if (!rec || typeof rec !== 'object') {
    return { tiers: { easy: emptyTierState(), medium: emptyTierState(), hard: emptyTierState() } };
  }
  if (rec.tiers && typeof rec.tiers === 'object') {
    return {
      tiers: {
        easy: normalizeTierState(rec.tiers.easy),
        medium: normalizeTierState(rec.tiers.medium),
        hard: normalizeTierState(rec.tiers.hard),
      },
    };
  }
  // Transparent migration from v1 single-tier format into `easy`
  return {
    tiers: {
      easy: normalizeTierState(rec),
      medium: emptyTierState(),
      hard: emptyTierState(),
    },
  };
}

export function getPreferredPulseTier(storage) {
  return readPulseStore(storage).preferredTier || 'easy';
}

export function setPreferredPulseTier(storage, tier) {
  if (!PULSE_TIERS.includes(tier)) return;
  const store = readPulseStore(storage);
  store.preferredTier = tier;
  writePulseStore(storage, store);
}

export function getPulseTierState(storage, dayStr, tier = 'easy') {
  const safeTier = PULSE_TIERS.includes(tier) ? tier : 'easy';
  const store = readPulseStore(storage);
  return normalizeDayRecord(store.days?.[dayStr]).tiers[safeTier];
}

export function getPulseDaySummary(storage, dayStr) {
  const store = readPulseStore(storage);
  const { tiers } = normalizeDayRecord(store.days?.[dayStr]);
  let totalScore = 0;
  let totalAnswered = 0;
  let completedTiers = [];
  for (const t of PULSE_TIERS) {
    const st = tiers[t];
    totalScore += st.score;
    totalAnswered += st.results.filter(r => typeof r === 'boolean').length;
    if (st.completed) completedTiers.push(t);
  }
  return {
    tiers,
    totalScore,
    totalAnswered,
    completedTiers,
    completedCount: completedTiers.length,
    anyCompleted: completedTiers.length > 0,
    allCompleted: completedTiers.length === PULSE_TIERS.length,
  };
}

// Backwards-compatible helper returning easy tier state
export function getPulseDayState(storage, dayStr) {
  return getPulseTierState(storage, dayStr, 'easy');
}

export function savePulseStep(storage, dayStr, tier, qIndex, choice, isCorrect) {
  const safeTier = PULSE_TIERS.includes(tier) ? tier : 'easy';
  const store = readPulseStore(storage);
  const dayRec = normalizeDayRecord(store.days?.[dayStr]);
  const cur = dayRec.tiers[safeTier];
  cur.answers[qIndex] = choice;
  cur.results[qIndex] = Boolean(isCorrect);
  cur.score = cur.results.filter(Boolean).length;
  cur.completed = cur.results.every(r => typeof r === 'boolean');
  dayRec.tiers[safeTier] = cur;
  store.days[dayStr] = { ...dayRec, updatedAt: new Date().toISOString() };
  store.preferredTier = safeTier;
  writePulseStore(storage, store);
  return cur;
}

export function getPulseStreak(storage, now = new Date()) {
  const store = readPulseStore(storage);
  const doneDays = new Set(
    Object.entries(store.days || {})
      .filter(([, rec]) => {
        const d = normalizeDayRecord(rec);
        return PULSE_TIERS.some(t => d.tiers[t].completed);
      })
      .map(([d]) => d)
  );
  if (!doneDays.size) return 0;
  const today = amsterdamDayKey(now);
  const yesterday = amsterdamDayKey(new Date(now.getTime() - 86400000));
  let cursor = doneDays.has(today) ? now.getTime() : (doneDays.has(yesterday) ? now.getTime() - 86400000 : 0);
  if (!cursor) return 0;
  let streak = 0;
  while (doneDays.has(amsterdamDayKey(new Date(cursor)))) {
    streak++;
    cursor -= 86400000;
  }
  return streak;
}

export function pulseSquaresText(results = []) {
  return [0, 1, 2].map(i => (results[i] === true ? '🟩' : results[i] === false ? '🟥' : '⬜')).join('');
}

export function pulseRankInfo(score, tier = 'easy') {
  if (score >= 3) {
    if (tier === 'hard') return { title: '荷兰通天花板', emoji: '👑', tone: 'gold', desc: '困难档全对！本地人见了都要竖大拇指' };
    if (tier === 'medium') return { title: '独立生活高手', emoji: '👑', tone: 'gold', desc: '进阶 3 题稳稳拿下，欢迎冲击「难」档！' };
    return { title: '荷兰老司机', emoji: '👑', tone: 'gold', desc: '轻松满分通关！试试「中等」或「难」档？' };
  }
  if (score === 2) return { title: '在荷稳健派', emoji: '🌷', tone: 'sage', desc: '稳稳拿捏，只差一步就能本档满分！' };
  if (score === 1) return { title: '荷兰探索者', emoji: '🚲', tone: 'blue', desc: '顺手避开 2 个真实在荷小坑，超值！' };
  return { title: '荷兰萌新', emoji: '🌱', tone: 'blue', desc: '这 3 条全是干货，今天涨知识最多！' };
}

export function countdownToAmsterdamMidnight(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Amsterdam',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(now);
    const map = Object.fromEntries(parts.map(p => [p.type, Number(p.value)]));
    const secElapsed = (map.hour % 24) * 3600 + map.minute * 60 + map.second;
    const left = Math.max(1, 86400 - secElapsed);
    const hh = String(Math.floor(left / 3600)).padStart(2, '0');
    const mm = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  } catch {
    return '明天 00:00';
  }
}

function shortDayLabel(dayStr, todayStr) {
  const m = String(dayStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dayStr;
  const label = `${Number(m[2])}/${Number(m[3])}`;
  return dayStr === todayStr ? `${label} 今日` : label;
}

export function buildWordleShareText(edition, summary, activeTier, streak) {
  const origin = typeof location !== 'undefined' && location.origin && !/localhost|127\.0\.0\.1/.test(location.origin)
    ? location.origin.replace(/^https?:\/\//, '')
    : 'hebaogj.xyz';
  const streakPart = streak >= 2 ? ` · 🔥连续 ${streak} 天` : '';
  const doneTiers = summary.completedTiers || [];

  if (doneTiers.length > 1) {
    const rows = doneTiers.map(t => {
      const st = summary.tiers[t];
      const lbl = PULSE_TIER_META[t].label.padEnd(2, '　');
      return `${lbl} ${pulseSquaresText(st.results)} ${st.score}/3`;
    });
    const maxPossible = doneTiers.length * 3;
    const slam = summary.allCompleted ? ' · 全难通关' : '';
    return [
      `荷包 · 每日荷兰通 ${edition.issueLabel} (${edition.day.slice(5)})`,
      ...rows,
      `合计 ${summary.totalScore}/${maxPossible}${slam}${streakPart}`,
      `今日生存词：${edition.phrase.nl}（${edition.phrase.zh}）`,
      `来挑战 3 档难度 → ${origin}`,
    ].join('\n');
  }

  const tier = doneTiers[0] || activeTier || 'easy';
  const st = summary.tiers[tier];
  const meta = PULSE_TIER_META[tier];
  const rank = pulseRankInfo(st.score, tier);
  return [
    `荷包 · 每日荷兰通 ${edition.issueLabel} (${edition.day.slice(5)})`,
    `[${meta.label}] ${pulseSquaresText(st.results)} ${st.score}/3 · ${rank.title}${streakPart}`,
    `今日生存词：${edition.phrase.nl}（${edition.phrase.zh}）`,
    `30 秒测测你的在荷段位 → ${origin}`,
  ].join('\n');
}

function statsKeyFor(day, tier) {
  return `${day}:${tier}`;
}

function qIdsFor(day, tier) {
  return [1, 2, 3].map(n => `${day}-${tier}-q${n}`);
}

async function fetchPulseStats(day, tier) {
  try {
    const url = new URL('/api/delft', location.origin);
    url.searchParams.set('action', 'pulseStats');
    url.searchParams.set('day', statsKeyFor(day, tier));
    url.searchParams.set('qIds', qIdsFor(day, tier).join(','));
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function computeBeatPct(stats, score) {
  if (!stats || Number(stats.totalPlayers) < 3 || !Array.isArray(stats.scoreDist)) return null;
  const total = Number(stats.totalPlayers);
  let below = 0;
  for (let s = 0; s < score; s++) below += Number(stats.scoreDist[s] || 0);
  const equal = Number(stats.scoreDist[score] || 0);
  const pct = score === 3
    ? Math.max(Math.round((below / total) * 100), Math.min(99, Math.round(((below + equal * 0.5) / total) * 100)))
    : Math.round((below / total) * 100);
  return Math.max(1, Math.min(99, pct));
}

function findHardestQuestion(stats, qIds) {
  if (!stats?.questionStats) return null;
  let worst = null;
  qIds.forEach((qid, idx) => {
    const st = stats.questionStats[qid];
    if (st && Number(st.total) >= 3) {
      if (!worst || st.correctPct < worst.correctPct) {
        worst = { idx, correctPct: st.correctPct };
      }
    }
  });
  return worst && worst.correctPct <= 75 ? worst : null;
}

/**
 * Renders the sleek, single-layer Delft-Cobalt & Brass masthead (NO redundant date/weekday):
 * - Direct playable Daily Survival Phrase (native Dutch MP3 + scene tag + translation + expandable reply drawer)
 * - Warm-Gold '30秒挑战' CTA (shows live Wordle tiles / multi-tier X/9 progress badge once completed)
 */
export function renderIntegratedMasthead({
  newsStreak = 0,
  storage,
  ledger,
  phrasePeekOpen = false,
}) {
  const today = amsterdamDayKey();
  const pulse = pulseEditionForDay(today);
  const summary = getPulseDaySummary(storage, today);
  const pStreak = Math.max(getPulseStreak(storage), newsStreak || 0);
  const clipId = `${pulse.id}-phrase`;
  const isPlaying = currentClipId === clipId;
  const savedSet = new Set((ledger?.read?.()?.newsWords || []).map(w => String(w.nl || '').toLowerCase()));
  const phraseSaved = savedSet.has(pulse.phrase.nl.toLowerCase());

  let challengeBtn = '';
  if (summary.completedCount >= 2) {
    const maxPts = summary.completedCount * 3;
    const tierDots = PULSE_TIERS.map(t => {
      const st = summary.tiers[t];
      const cls = st.completed ? (st.score === 3 ? 'perfect' : 'done') : 'todo';
      return `<i class="tier-dot ${cls}" title="${PULSE_TIER_META[t].label}"></i>`;
    }).join('');
    challengeBtn = `<button type="button" class="masthead-pulse-cta is-done" data-pulse-open aria-label="查看今日荷兰通多档战绩">
      <span class="pulse-tier-dots" aria-hidden="true">${tierDots}</span>
      <span>${summary.totalScore}/${maxPts} · ${summary.allCompleted ? '全通关' : '继续'}</span>
    </button>`;
  } else if (summary.completedCount === 1) {
    const onlyTier = summary.completedTiers[0];
    const st = summary.tiers[onlyTier];
    const shortLbl = PULSE_TIER_META[onlyTier].short;
    challengeBtn = `<button type="button" class="masthead-pulse-cta is-done" data-pulse-open aria-label="查看今日荷兰通战绩">
      <span class="pulse-mini-tiles" aria-hidden="true">${st.results.map(ok => `<i class="${ok ? 'ok' : 'miss'}"></i>`).join('')}</span>
      <span>${shortLbl} ${st.score}/3 · 战绩</span>
    </button>`;
  } else {
    challengeBtn = `<button type="button" class="masthead-pulse-cta" data-pulse-open>
      ${ICON_SPARK}<span>${summary.totalAnswered > 0 ? `继续挑战 ${summary.totalAnswered}/3` : '30秒挑战'}</span>
    </button>`;
  }

  const peekCtaLabel = summary.allCompleted
    ? '查看今日 9 题战绩 →'
    : summary.anyCompleted
      ? '挑战下一难度档 →'
      : '去挑战今日 9 题（3 难度可选） →';

  const peekDrawer = phrasePeekOpen ? `<div class="masthead-phrase-peek">
    <div class="masthead-peek-copy">
      <span class="masthead-peek-reply"><b>救命回话：</b><span lang="nl">${esc(pulse.phrase.replyNl)}</span><em>（${esc(pulse.phrase.replyZh)}）</em></span>
      <p>${esc(pulse.phrase.tipZh)}</p>
    </div>
    <div class="masthead-peek-ops">
      <button type="button" class="masthead-peek-btn ${phraseSaved ? 'saved' : ''}" data-pulse-save-phrase="${esc(pulse.phrase.nl)}" data-pulse-save-zh="${esc(pulse.phrase.zh)}" data-pulse-save-note="${esc(pulse.phrase.replyNl + ' · ' + pulse.phrase.tipZh)}">${phraseSaved ? '★ 已存生词' : '☆ 存生词'}</button>
      <button type="button" class="masthead-peek-btn gold" data-pulse-open>${peekCtaLabel}</button>
    </div>
  </div>` : '';

  return `<header class="news-masthead is-pulse-integrated">
    <div class="masthead-bar-grid">
      <div class="masthead-kicker-row">
        <span class="masthead-daily-badge">每日一句</span>
        <span class="masthead-scene-tag">${esc(pulse.phrase.scene)}</span>
        ${pStreak >= 2 ? `<span class="masthead-streak-chip">🔥${pStreak}天</span>` : ''}
      </div>
      <div class="masthead-phrase-line ${isPlaying ? 'is-playing' : ''}">
        <button type="button" class="masthead-play-btn ${isPlaying ? 'is-playing' : ''}" data-pulse-play="${esc(clipId)}" data-pulse-text="${esc(pulse.phrase.nl)}" aria-label="${isPlaying ? '停止朗读今日生存词' : '朗读今日生存词'}">${isPlaying ? ICON_STOP : ICON_PLAY}</button>
        <button type="button" class="masthead-phrase-body" data-pulse-peek aria-expanded="${phrasePeekOpen}" title="点击查看场景用法与救命回话">
          <strong lang="nl">${esc(pulse.phrase.nl)}</strong>
          <span class="masthead-phrase-zh">${esc(pulse.phrase.zh)}</span>
        </button>
        <button type="button" class="masthead-peek-toggle ${phrasePeekOpen ? 'open' : ''}" data-pulse-peek aria-expanded="${phrasePeekOpen}" aria-label="${phrasePeekOpen ? '收起今日生存词用法' : '展开今日生存词用法'}"><span class="masthead-peek-hint">${phrasePeekOpen ? '收起' : '救命回话'}</span>${ICON_CHEVRON}</button>
      </div>
      <div class="news-masthead-actions">
        ${challengeBtn}
        <button type="button" class="masthead-ghost-btn" data-news-copy-link title="复制今日荷报链接">分享</button>
      </div>
    </div>
    ${peekDrawer}
  </header>`;
}

/**
 * Mounts the reusable Daily Survival Phrase & 3-Tier (Easy / Medium / Hard, 9 questions/day) Wordle Challenge modal.
 */
export function createDailyPulseModal({ storage, ledger, hooks = {}, onStateChange = () => {} } = {}) {
  document.getElementById('dailyPulseModal')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'dailyPulseModal';
  overlay.className = 'overlay pulse-overlay';
  overlay.hidden = true;
  overlay.innerHTML = '<div class="modal pulse-modal" role="dialog" aria-modal="true" aria-labelledby="pulseModalTitle"></div>';
  document.body.appendChild(overlay);
  const dialog = overlay.querySelector('.pulse-modal');

  let activeDay = amsterdamDayKey();
  let activeTier = getPreferredPulseTier(storage);
  let step = 0; // 0, 1, 2 for current tier's questions, 3 for current tier's result
  let showArchive = false;
  let showComments = false;
  let statsCache = new Map(); // `${day}:${tier}` -> pulseStats response
  let countdownTimer = null;
  let unsubscribeAudio = null;

  function isOpen() {
    return !overlay.hidden;
  }

  function close() {
    stopPulseAudio();
    overlay.hidden = true;
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (unsubscribeAudio) { unsubscribeAudio(); unsubscribeAudio = null; }
  }

  function syncAudioButtons() {
    if (!isOpen()) return;
    dialog.querySelectorAll('[data-pulse-clip]').forEach(btn => {
      const cid = btn.dataset.pulseClip;
      const playing = currentClipId === cid;
      btn.classList.toggle('is-playing', playing);
      if (btn.classList.contains('pulse-audio-hero-btn')) {
        btn.innerHTML = playing
          ? `${ICON_STOP}<span>正在播放荷兰原声…</span>`
          : `${ICON_SPEAK}<span>点此听 3 秒荷兰原声</span>`;
      } else if (btn.classList.contains('pulse-mini-play')) {
        btn.innerHTML = playing ? ICON_STOP : ICON_PLAY;
      }
    });
  }

  async function refreshCommunityData(day, tier) {
    const key = statsKeyFor(day, tier);
    const [stats] = await Promise.all([
      fetchPulseStats(day, tier),
      fetchEngagementBatch('pulse', [day]),
    ]);
    if (stats) statsCache.set(key, stats);
    if (isOpen() && activeDay === day && activeTier === tier) render();
  }

  function startCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
      const el = dialog.querySelector('#pulseCountdown');
      if (el) el.textContent = countdownToAmsterdamMidnight();
    }, 1000);
  }

  function computeInitialStep(tierState) {
    if (tierState.completed) return 3;
    const nextUnanswered = tierState.answers.findIndex(a => a < 0);
    return nextUnanswered >= 0 ? nextUnanswered : 0;
  }

  function renderSignVisual(q) {
    const cls = `pulse-sign-card is-${esc(q.signStyle || 'sign')}`;
    return `<div class="${cls}">
      <span class="pulse-sign-badge">${esc(q.badge || '实景牌')}</span>
      <strong lang="nl">${esc(q.signText || '')}</strong>
    </div>`;
  }

  function renderQuestionBody(edition, tierState) {
    const list = edition.tiers?.[activeTier] || edition.questions;
    const q = list[step];
    const picked = tierState.answers[step];
    const locked = picked >= 0;
    const isCorrect = tierState.results[step] === true;
    const letters = ['A', 'B', 'C'];
    const tierLbl = PULSE_TIER_META[activeTier].label;
    const kindMeta = [
      { label: `🎧 ${tierLbl} · 第 1 题 听音猜场景`, tone: 'listen' },
      { label: `🏷️ ${tierLbl} · 第 2 题 实景直觉`, tone: 'sign' },
      { label: `🌷 ${tierLbl} · 第 3 题 荷兰生存知识`, tone: 'culture' },
    ][step];

    const clipId = q.clip || pulseClipIdFor(edition.id, activeTier);
    const isPlayingQ1 = currentClipId === clipId;

    let stimulusHtml = '';
    if (q.kind === 'listen') {
      stimulusHtml = `<div class="pulse-audio-stage">
        <button type="button" class="pulse-audio-hero-btn ${isPlayingQ1 ? 'is-playing' : ''}" data-pulse-clip="${esc(clipId)}" data-pulse-rate="1" data-pulse-text="${esc(q.nl)}">
          ${isPlayingQ1 ? `${ICON_STOP}<span>正在播放荷兰原声…</span>` : `${ICON_SPEAK}<span>点此听 3 秒荷兰原声</span>`}
        </button>
        <button type="button" class="pulse-slow-btn" data-pulse-clip="${esc(clipId)}" data-pulse-rate="0.82" data-pulse-text="${esc(q.nl)}">0.8x 慢速</button>
      </div>`;
    } else if (q.kind === 'sign') {
      stimulusHtml = renderSignVisual(q);
    }

    const qId = `${edition.day}-${activeTier}-q${step + 1}`;
    const qStat = statsCache.get(statsKeyFor(edition.day, activeTier))?.questionStats?.[qId];
    const statLine = locked && qStat && Number(qStat.total) >= 3
      ? `<span class="pulse-q-stat">已有 ${qStat.correctPct}% 荷友答对本题</span>`
      : '';

    const feedbackHtml = locked ? `<div class="pulse-feedback ${isCorrect ? 'ok' : 'miss'}">
      <div class="pulse-fb-head">
        <strong>${isCorrect ? '✓ 答对了！' : '✗ 差点踩坑！'}</strong>
        ${statLine}
      </div>
      ${q.kind === 'listen' ? `<p class="pulse-transcript" lang="nl">原句：${esc(q.nl)}</p>` : ''}
      <p>${esc(q.whyZh)}</p>
      <button type="button" class="primary-btn wide pulse-next-btn" data-pulse-next>
        ${step < 2 ? `下一题 (${step + 2}/3) →` : `揭晓「${tierLbl}」战绩卡 →`}
      </button>
    </div>` : '';

    return `<div class="pulse-q-panel">
      <div class="pulse-q-kicker is-${kindMeta.tone}">${kindMeta.label}</div>
      ${stimulusHtml}
      <h3 class="pulse-q-prompt">${esc(q.promptZh)}</h3>
      <div class="pulse-opts">
        ${q.options.map((opt, oi) => {
          const right = locked && oi === q.answer;
          const wrong = locked && picked === oi && oi !== q.answer;
          return `<button type="button" class="pulse-opt ${right ? 'is-right' : wrong ? 'is-wrong' : ''}" data-pulse-opt="${oi}" ${locked ? 'disabled' : ''}>
            <b class="opt-letter" aria-hidden="true">${letters[oi]}</b>
            <span>${esc(opt)}</span>
          </button>`;
        }).join('')}
      </div>
      ${feedbackHtml}
    </div>`;
  }

  function renderResultBody(edition, tierState, summary, isToday) {
    const meta = PULSE_TIER_META[activeTier];
    const rank = pulseRankInfo(tierState.score, activeTier);
    const streak = getPulseStreak(storage);
    const stats = statsCache.get(statsKeyFor(edition.day, activeTier));
    const qIds = qIdsFor(edition.day, activeTier);
    const beatPct = computeBeatPct(stats, tierState.score);
    const hardest = findHardestQuestion(stats, qIds);
    const eng = getCachedEngagement('pulse', edition.day);
    const cCount = Number(eng.comments || 0);
    const tierQs = edition.tiers?.[activeTier] || edition.questions;

    const compareHtml = beatPct != null
      ? `<p class="pulse-compare"><span>「${meta.label}」档击败 <strong>${beatPct}%</strong> 在荷荷友</span>${hardest ? `<span class="pulse-compare-hard">第 ${hardest.idx + 1} 题最易翻车（仅 ${hardest.correctPct}% 答对）</span>` : ''}</p>`
      : `<p class="pulse-compare">你是今天「${meta.label}」档最早打卡的荷友之一，快发群里拉朋友来比一比！</p>`;

    // Suggest next unfinished tier or show 9-question Grand Slam banner
    const nextOrder = activeTier === 'easy'
      ? ['medium', 'hard']
      : activeTier === 'medium'
        ? ['hard', 'easy']
        : ['medium', 'easy'];
    const nextTodo = nextOrder.find(t => !summary.tiers[t].completed);

    let progressionHtml = '';
    if (summary.allCompleted) {
      progressionHtml = `<div class="pulse-slam-banner">
        <strong>🏆 今日 3 档大满贯 · 总分 ${summary.totalScore}/9</strong>
        <span>${PULSE_TIERS.map(t => `${PULSE_TIER_META[t].label} ${summary.tiers[t].score}/3`).join(' · ')}</span>
      </div>`;
    } else if (nextTodo) {
      const nextMeta = PULSE_TIER_META[nextTodo];
      progressionHtml = `<button type="button" class="pulse-next-tier-btn wide" data-pulse-tier="${nextTodo}">
        <span>意犹未尽？继续挑战「${nextMeta.label}」3 题</span>
        <em>${nextMeta.hint} →</em>
      </button>`;
    }

    return `<div class="pulse-result-card">
      <div class="pulse-result-tiles" aria-label="${meta.label}档得分 ${tierState.score}/3">
        ${tierState.results.map((ok, i) => `<span class="pulse-tile ${ok ? 'ok' : 'miss'}" style="--i:${i}">${ok ? '✓' : '✕'}</span>`).join('')}
      </div>
      <div class="pulse-rank-badge is-${rank.tone}"><span>${rank.emoji}</span> <strong>${rank.title}</strong> · ${meta.label} ${tierState.score}/3</div>
      <p class="pulse-rank-desc">${esc(rank.desc)}</p>
      ${compareHtml}
      ${progressionHtml}
      <div class="pulse-meta-strip">
        <span>🔥 ${streak >= 1 ? `已连续挑战 ${streak} 天` : '今日已完成打卡'}</span>
        ${isToday ? `<span>距明日换题 <b id="pulseCountdown">${esc(countdownToAmsterdamMidnight())}</b></span>` : '<span>往期回顾（连胜仅计今日）</span>'}
      </div>
      <div class="pulse-result-actions">
        <button type="button" class="pulse-gold-btn wide" data-pulse-copy-wordle>复制 Wordle 战绩（无剧透发群）</button>
        ${hooks.onSharePoster ? '<button type="button" class="outline-btn wide" data-pulse-poster>生成今日战绩打卡图</button>' : ''}
      </div>
      <details class="pulse-review-details">
        <summary>回看「${meta.label}」档 3 题解析</summary>
        <ol class="pulse-review-list">
          ${tierQs.map((q, i) => `<li>
            <strong>${tierState.results[i] ? '🟩' : '🟥'} ${esc(q.promptZh)}</strong>
            ${q.nl ? `<div class="pulse-review-nl" lang="nl">${esc(q.nl)}</div>` : q.signText ? `<div class="pulse-review-nl" lang="nl">${esc(q.signText)}</div>` : ''}
            <p>正解：<b>${esc(q.options[q.answer])}</b> — ${esc(q.whyZh)}</p>
          </li>`).join('')}
        </ol>
      </details>
      ${shouldShowResultInstallNudge() ? `<div class="pwa-result-nudge">
        <button type="button" class="pwa-nudge-trigger" data-pulse-pwa-install>📲 添加到手机桌面 · 明天 1 秒打开打卡 →</button>
        <button type="button" class="pwa-nudge-x" data-pulse-pwa-dismiss aria-label="暂不提示">✕</button>
      </div>` : ''}
      <div class="pulse-result-foot">
        <button type="button" class="text-btn pulse-cmt-toggle ${showComments ? 'active' : ''}" data-pulse-toggle-comments aria-expanded="${showComments}">${ICON_CHAT}<span>聊聊今天的题${cCount > 0 ? ` (${cCount})` : ''}</span></button>
        <button type="button" class="text-btn pulse-suggest-btn" data-pulse-suggest>投稿地道荷兰口语 →</button>
      </div>
      ${showComments ? '<div id="pulseCommentsSlot" class="pulse-comments-slot"></div>' : ''}
    </div>`;
  }

  function render() {
    const today = amsterdamDayKey();
    const isToday = activeDay === today;
    const edition = pulseEditionForDay(activeDay);
    const summary = getPulseDaySummary(storage, activeDay);
    const tierState = summary.tiers[activeTier];
    const phraseClip = `${edition.id}-phrase`;
    const isPlayingPhrase = currentClipId === phraseClip;
    const eng = getCachedEngagement('pulse', activeDay);
    const learnedCount = Number(eng.reactions?.learned || 0);
    const learned = eng.mine.has('learned');
    const savedSet = new Set((ledger?.read?.()?.newsWords || []).map(w => String(w.nl || '').toLowerCase()));
    const saved = savedSet.has(edition.phrase.nl.toLowerCase());
    const archiveDays = recentPulseDays(7);

    dialog.innerHTML = `
      <div class="pulse-modal-head">
        <div class="pulse-head-left">
          <h2 id="pulseModalTitle">每日荷兰通 <span>${esc(edition.issueLabel)}</span></h2>
          <button type="button" class="pulse-archive-btn ${showArchive ? 'active' : ''}" data-pulse-archive-toggle aria-expanded="${showArchive}">近 7 期 ${ICON_CHEVRON}</button>
        </div>
        <button type="button" class="modal-x" data-pulse-close aria-label="关闭每日挑战">✕</button>
      </div>
      ${showArchive ? `<div class="pulse-archive-strip" role="tablist" aria-label="切换近 7 天期号">
        ${archiveDays.map(d => {
          const sum = getPulseDaySummary(storage, d);
          const badge = sum.anyCompleted ? ` · ${sum.totalScore}/${sum.completedCount * 3}` : '';
          return `<button type="button" class="pulse-arch-chip ${d === activeDay ? 'active' : ''} ${sum.anyCompleted ? 'done' : ''}" data-pulse-day="${esc(d)}">${esc(shortDayLabel(d, today))}${badge}</button>`;
        }).join('')}
      </div>` : ''}
      <div class="pulse-phrase-card">
        <div class="pulse-phrase-head">
          <span class="pill">${esc(edition.phrase.scene)}</span>
          <div class="pulse-phrase-ops">
            <button type="button" class="pulse-chip-act ${learned ? 'active' : ''}" data-pulse-learned aria-pressed="${learned}">${ICON_THUMB}<span>学到了${learnedCount > 0 ? ` ${learnedCount}` : ''}</span></button>
            <button type="button" class="pulse-chip-act ${saved ? 'saved' : ''}" data-pulse-save-modal>${saved ? '★ 已存' : '☆ 存词'}</button>
          </div>
        </div>
        <div class="pulse-phrase-main">
          <button type="button" class="pulse-mini-play ${isPlayingPhrase ? 'is-playing' : ''}" data-pulse-clip="${esc(phraseClip)}" data-pulse-rate="1" data-pulse-text="${esc(edition.phrase.nl)}" aria-label="播放今日生存词">${isPlayingPhrase ? ICON_STOP : ICON_PLAY}</button>
          <div>
            <strong class="pulse-phrase-nl" lang="nl">${esc(edition.phrase.nl)}</strong>
            <span class="pulse-phrase-zh">${esc(edition.phrase.zh)}</span>
          </div>
        </div>
        <div class="pulse-phrase-extra">
          <span class="pulse-reply-line"><b>救命回话：</b><span lang="nl">${esc(edition.phrase.replyNl)}</span>（${esc(edition.phrase.replyZh)}）</span>
          <p>${esc(edition.phrase.tipZh)}</p>
        </div>
      </div>
      <div class="pulse-tier-bar" role="tablist" aria-label="选择挑战难度">
        ${PULSE_TIERS.map(t => {
          const meta = PULSE_TIER_META[t];
          const st = summary.tiers[t];
          const active = t === activeTier;
          const badge = st.completed ? `${st.score}/3` : '3题';
          return `<button type="button" role="tab" aria-selected="${active}" class="pulse-tier-tab is-${t} ${active ? 'active' : ''} ${st.completed ? 'done' : ''}" data-pulse-tier="${t}">
            <span>${meta.label}</span>
            <small>${badge}</small>
          </button>`;
        }).join('')}
      </div>
      <div class="pulse-stepper" aria-label="当前难度进度">
        ${[0, 1, 2].map(i => {
          const res = tierState.results[i];
          const cls = ['pulse-step-dot', step === i ? 'current' : '', res === true ? 'ok' : res === false ? 'miss' : ''].filter(Boolean).join(' ');
          return `<button type="button" class="${cls}" data-pulse-step="${i}" ${!tierState.completed && i > step && tierState.answers[i] < 0 ? 'disabled' : ''}>${i + 1}</button>`;
        }).join('')}
        ${tierState.completed ? `<button type="button" class="pulse-step-dot is-res ${step === 3 ? 'current' : ''}" data-pulse-step="3">战绩</button>` : ''}
      </div>
      ${step === 3 && tierState.completed ? renderResultBody(edition, tierState, summary, isToday) : renderQuestionBody(edition, tierState)}
    `;

    if (step === 3 && tierState.completed && isToday) startCountdown();
    if (step === 3 && tierState.completed && showComments) {
      const slot = dialog.querySelector('#pulseCommentsSlot');
      if (slot) {
        mountCommentThread(slot, {
          targetType: 'pulse',
          targetId: activeDay,
          engagementType: 'pulse',
          targetLabel: `每日荷兰通 ${edition.issueLabel}`,
          promptText: `聊聊今天 ${edition.issueLabel} 哪个难度或哪道题最坑，或者你听过的类似荷兰口语`,
          emptyText: '还没有吐槽，来留第一条吧！',
          placeholder: '吐槽今天被哪题坑了，或补充荷兰生活经验…',
          submitLabel: '发送',
          variant: 'compact',
          requireAuth: hooks.requireAuth,
          onReport: hooks.onReport,
          toast: hooks.toast,
          onCountChange: count => {
            const btn = dialog.querySelector('[data-pulse-toggle-comments]');
            if (btn) btn.innerHTML = `${ICON_CHAT}<span>聊聊今天的题${count > 0 ? ` (${count})` : ''}</span>`;
          },
        });
      }
    }
  }

  function open(day = amsterdamDayKey(), preferredTier = '') {
    activeDay = day || amsterdamDayKey();
    activeTier = PULSE_TIERS.includes(preferredTier) ? preferredTier : getPreferredPulseTier(storage);
    showArchive = false;
    showComments = false;
    const summary = getPulseDaySummary(storage, activeDay);
    // If user clicked "挑战下一难度档" or already completed preferred tier but hasn't finished another?
    // Respect preferredTier so revisiting their score card is intuitive!
    step = computeInitialStep(summary.tiers[activeTier]);
    overlay.hidden = false;
    if (!unsubscribeAudio) unsubscribeAudio = subscribePulseAudio(syncAudioButtons);
    render();
    refreshCommunityData(activeDay, activeTier);
  }

  overlay.addEventListener('click', e => {
    if (e.target === overlay || e.target.closest('[data-pulse-close]')) {
      close();
      return;
    }
    const playBtn = e.target.closest('[data-pulse-clip]');
    if (playBtn) {
      playPulseClip(playBtn.dataset.pulseClip, {
        rate: Number(playBtn.dataset.pulseRate || 1),
        fallbackText: playBtn.dataset.pulseText || '',
      });
      return;
    }
    if (e.target.closest('[data-pulse-archive-toggle]')) {
      showArchive = !showArchive;
      render();
      return;
    }
    const dayBtn = e.target.closest('[data-pulse-day]');
    if (dayBtn) {
      stopPulseAudio();
      activeDay = dayBtn.dataset.pulseDay;
      showComments = false;
      const st = getPulseTierState(storage, activeDay, activeTier);
      step = computeInitialStep(st);
      render();
      refreshCommunityData(activeDay, activeTier);
      return;
    }
    const tierBtn = e.target.closest('[data-pulse-tier]');
    if (tierBtn) {
      const nextTier = tierBtn.dataset.pulseTier;
      if (PULSE_TIERS.includes(nextTier)) {
        stopPulseAudio();
        activeTier = nextTier;
        setPreferredPulseTier(storage, nextTier);
        showComments = false;
        const st = getPulseTierState(storage, activeDay, activeTier);
        step = computeInitialStep(st);
        render();
        refreshCommunityData(activeDay, activeTier);
      }
      return;
    }
    const stepBtn = e.target.closest('[data-pulse-step]');
    if (stepBtn && !stepBtn.disabled) {
      stopPulseAudio();
      step = Number(stepBtn.dataset.pulseStep);
      render();
      return;
    }
    const optBtn = e.target.closest('[data-pulse-opt]');
    if (optBtn && !optBtn.disabled) {
      const choice = Number(optBtn.dataset.pulseOpt);
      const edition = pulseEditionForDay(activeDay);
      const tierQs = edition.tiers?.[activeTier] || edition.questions;
      const q = tierQs[step];
      if (!q) return;
      const isCorrect = choice === q.answer;
      const updated = savePulseStep(storage, activeDay, activeTier, step, choice, isCorrect);
      onStateChange();
      render();
      const tierAtAnswer = activeTier;
      const qId = `${activeDay}-${tierAtAnswer}-q${step + 1}`;
      const sKey = statsKeyFor(activeDay, tierAtAnswer);
      recordQuizStat('pulse_q', qId, isCorrect, choice).then(stat => {
        if (!stat) return;
        const cached = statsCache.get(sKey) || { totalPlayers: 0, scoreDist: [0, 0, 0, 0], questionStats: {} };
        cached.questionStats[qId] = stat;
        statsCache.set(sKey, cached);
        if (isOpen() && activeDay === edition.day && activeTier === tierAtAnswer && step < 3) {
          render();
        }
      });
      if (updated.completed) {
        recordQuizStat('pulse_score', sKey, updated.score === 3, updated.score).then(() => {
          refreshCommunityData(activeDay, tierAtAnswer);
        });
        hooks.onPulseCompleted?.({ ...updated, tier: tierAtAnswer });
      }
      return;
    }
    if (e.target.closest('[data-pulse-next]')) {
      stopPulseAudio();
      step = step < 2 ? step + 1 : 3;
      render();
      if (step === 3) refreshCommunityData(activeDay, activeTier);
      return;
    }
    if (e.target.closest('[data-pulse-learned]')) {
      const day = activeDay;
      toggleReaction('pulse', day, 'learned').then(() => {
        if (isOpen() && activeDay === day) render();
      }).catch(err => hooks.toast?.(err.message || '操作失败'));
      render();
      return;
    }
    if (e.target.closest('[data-pulse-save-modal]')) {
      const edition = pulseEditionForDay(activeDay);
      const saved = ledger.toggleNewsWord({
        nl: edition.phrase.nl,
        zh: edition.phrase.zh,
        note: `${edition.phrase.replyNl} · ${edition.phrase.tipZh}`,
      });
      hooks.onChange?.();
      onStateChange();
      hooks.toast?.(saved ? '已存入生词本' : '已移出生词本');
      render();
      return;
    }
    if (e.target.closest('[data-pulse-copy-wordle]')) {
      const edition = pulseEditionForDay(activeDay);
      const sum = getPulseDaySummary(storage, activeDay);
      const text = buildWordleShareText(edition, sum, activeTier, getPulseStreak(storage));
      navigator.clipboard?.writeText(text).then(
        () => hooks.toast?.('已复制战绩，直接粘贴发群即可！'),
        () => hooks.toast?.('复制失败，请手动长按复制')
      );
      return;
    }
    if (e.target.closest('[data-pulse-poster]')) {
      const edition = pulseEditionForDay(activeDay);
      const sum = getPulseDaySummary(storage, activeDay);
      const st = sum.tiers[activeTier];
      const meta = PULSE_TIER_META[activeTier];
      const rank = pulseRankInfo(st.score, activeTier);
      const streak = getPulseStreak(storage);
      const tierQs = edition.tiers?.[activeTier] || edition.questions;
      const multi = sum.completedCount > 1;
      hooks.onSharePoster?.({
        badge: `荷包 · 每日荷兰通 ${edition.issueLabel} (${edition.day})`,
        title: multi
          ? `${sum.allCompleted ? '🏆 全难通关' : '每日挑战'} · ${sum.totalScore}/${sum.completedCount * 3}`
          : `${pulseSquaresText(st.results)} ${rank.title} · ${meta.label} ${st.score}/3`,
        subtitle: `今日生存词：${edition.phrase.nl}（${edition.phrase.zh}）`,
        stat: streak >= 2 ? `已连续挑战 ${streak} 天 · 每日 9 题（简/中/难 3 档）` : '每日 9 题 · 简单 / 中等 / 难 3 档测测在荷段位',
        highlights: multi
          ? sum.completedTiers.map(t => `${PULSE_TIER_META[t].label} ${pulseSquaresText(sum.tiers[t].results)} ${sum.tiers[t].score}/3`)
          : [
              `救命回话：${edition.phrase.replyNl}（${edition.phrase.replyZh}）`,
              ...tierQs.slice(0, 2).map((q, i) => `${st.results[i] ? '✓' : '✗'} ${q.promptZh}`),
            ],
        url: `${location.origin}/news`,
      });
      return;
    }
    if (e.target.closest('[data-pulse-toggle-comments]')) {
      showComments = !showComments;
      render();
      if (showComments) dialog.querySelector('#pulseCommentsSlot')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (e.target.closest('[data-pulse-pwa-install]')) {
      triggerPwaInstall({ toast: hooks.toast }).then(outcome => {
        if (outcome === 'accepted' && isOpen()) render();
      });
      return;
    }
    if (e.target.closest('[data-pulse-pwa-dismiss]')) {
      dismissResultInstallNudge();
      render();
      return;
    }
    if (e.target.closest('[data-pulse-suggest]')) {
      close();
      hooks.onSuggestPhrase?.();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) close();
  });

  return { open, close, isOpen };
}
