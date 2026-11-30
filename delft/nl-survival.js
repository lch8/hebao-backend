// 《在荷生存模拟器》交互模块 — Reigns 左右滑卡 + 12 种奇葩结局图鉴 + 微信群同剧本 PK 裂变
import { escapeHtml as esc } from './activity-view.js';
import { pulseEditionForDay } from './daily-pulse-bank.js';
import { getPlayingPulseClip } from './daily-pulse.js';
import { ICON_CHAT, ICON_SPARK, mountCommentThread, getCachedEngagement, fetchEngagementBatch } from './engage.js';
import {
  SURVIVAL_DAYS, SURVIVAL_STATS, SURVIVAL_ROLES, SURVIVAL_ENDINGS, SURVIVAL_ENDING_LIST,
  amsterdamTodayKey, dailySeedForDay, parseSeedMeta, randomSurvivalSeed,
  getRoleByIdOrCode, buildSurvivalDeck, applySurvivalChoice,
  checkMidRunEnding, resolveVictoryEnding, compareSurvivalRuns,
  buildSurvivalShareCopy, sanitizeChallengerName,
} from './nl-survival-bank.js';

const STORAGE_KEY = 'hebao_nl_survival_v1';

const ICON_PLAY = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg>';
const ICON_STOP = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/></svg>';
const ICON_CHEVRON = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
const ICON_VOL = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';

function speakDutchPhrase(text) {
  try {
    if (!window.speechSynthesis) return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || ''));
    u.lang = 'nl-NL';
    u.rate = 0.92;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const nl = voices.find(v => /^nl/i.test(v.lang));
    if (nl) u.voice = nl;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function readSurvivalStore(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem?.(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        unlocked: Array.isArray(raw.unlocked) ? [...new Set(raw.unlocked.filter(id => SURVIVAL_ENDINGS[id]))] : [],
        daily: raw.daily && typeof raw.daily === 'object' ? raw.daily : {},
        bestDays: Number(raw.bestDays || 0),
        runs: Number(raw.runs || 0),
        nickname: sanitizeChallengerName(raw.nickname || ''),
        lastRole: SURVIVAL_ROLES.some(r => r.id === raw.lastRole) ? raw.lastRole : 'student',
      };
    }
  } catch {}
  return { unlocked: [], daily: {}, bestDays: 0, runs: 0, nickname: '', lastRole: 'student' };
}

export function writeSurvivalStore(data, storage = globalThis.localStorage) {
  try {
    storage?.setItem?.(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

/**
 * 保留「每日一句」极简朗读与救命回话，将右侧挑战主按钮升级为《在荷生存模拟器》入口
 */
export function renderSurvivalMasthead({
  storage,
  phrasePeekOpen = false,
  phraseSaved = false,
  now = new Date(),
} = {}) {
  const today = amsterdamTodayKey(now);
  const pulse = pulseEditionForDay(today);
  const clipId = `${pulse.id}-phrase`;
  const isPlaying = getPlayingPulseClip() === clipId;
  const store = readSurvivalStore(storage);
  const todayRec = store.daily?.[today] || null;
  const todayEnding = todayRec ? SURVIVAL_ENDINGS[todayRec.endingId] : null;
  const unlockedCount = store.unlocked.length;

  let gameBtn = '';
  if (todayRec && todayEnding) {
    const isWin = todayEnding.kind === 'win' || todayEnding.kind === 'secret';
    gameBtn = `<button type="button" class="masthead-pulse-cta is-done" data-survival-open aria-label="查看今日在荷生存战报">
      <span>${isWin ? '🏆' : '💀'} ${isWin ? '今日通关' : `活${todayRec.days}天`} · 战报</span>
    </button>`;
  } else {
    gameBtn = `<button type="button" class="masthead-pulse-cta" data-survival-open>
      ${ICON_SPARK}<span>在荷生存</span>
    </button>`;
  }

  const peekCtaLabel = todayRec
    ? `查看今日生存战报（图鉴 ${unlockedCount}/${SURVIVAL_ENDING_LIST.length}） →`
    : '来玩 60 秒《在荷生存模拟器》 →';

  const peekDrawer = phrasePeekOpen ? `<div class="masthead-phrase-peek">
    <div class="masthead-peek-copy">
      <span class="masthead-peek-reply"><b>救命回话：</b><span lang="nl">${esc(pulse.phrase.replyNl)}</span><em>（${esc(pulse.phrase.replyZh)}）</em></span>
      <p>${esc(pulse.phrase.tipZh)}</p>
    </div>
    <div class="masthead-peek-ops">
      <button type="button" class="masthead-peek-btn ${phraseSaved ? 'saved' : ''}" data-pulse-save-phrase="${esc(pulse.phrase.nl)}" data-pulse-save-zh="${esc(pulse.phrase.zh)}" data-pulse-save-note="${esc(pulse.phrase.replyNl + ' · ' + pulse.phrase.tipZh)}">${phraseSaved ? '★ 已存生词' : '☆ 存生词'}</button>
      <button type="button" class="masthead-peek-btn gold" data-survival-open>${peekCtaLabel}</button>
    </div>
  </div>` : '';

  return `<header class="news-masthead is-pulse-integrated">
    <div class="masthead-bar-grid">
      <div class="masthead-kicker-row">
        <span class="masthead-daily-badge">每日一句</span>
        <span class="masthead-scene-tag">${esc(pulse.phrase.scene)}</span>
        ${unlockedCount > 0 ? `<span class="masthead-streak-chip">图鉴 ${unlockedCount}/${SURVIVAL_ENDING_LIST.length}</span>` : ''}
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
        ${gameBtn}
        <button type="button" class="masthead-ghost-btn" data-news-copy-link title="复制今日荷报链接">分享</button>
      </div>
    </div>
    ${peekDrawer}
  </header>`;
}

export function createSurvivalModal({ storage = globalThis.localStorage, hooks = {}, onStateChange = () => {} } = {}) {
  document.getElementById('nlSurvivalModal')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'nlSurvivalModal';
  overlay.className = 'overlay surv-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<div class="modal surv-modal" role="dialog" aria-modal="true" aria-labelledby="survHeading"></div>`;
  document.body.appendChild(overlay);
  const dialog = overlay.querySelector('.surv-modal');

  let openState = false;
  let phase = 'intro'; // 'intro' | 'play' | 'outcome' | 'result' | 'gallery'
  let prevPhaseBeforeGallery = 'intro';
  let seed = dailySeedForDay(amsterdamTodayKey());
  let roleId = readSurvivalStore(storage).lastRole || 'student';
  let challenger = null;

  // Run state
  let deck = [];
  let dayIdx = 0; // 0..SURVIVAL_DAYS-1
  let stats = { money: 50, sanity: 50, dutch: 50, energy: 50 };
  let lastDelta = null;
  let lastCard = null;
  let lastChoice = null;
  let lastChoiceSide = '';
  let phraseSavedInOutcome = false;
  let ending = null;
  let newlyUnlocked = false;
  let survivedDays = 0;
  let previewSide = ''; // 'left' | 'right' | ''
  let showComments = false;

  // Drag state
  let dragState = null;

  function playerNickname() {
    const store = readSurvivalStore(storage);
    return store.nickname || sanitizeChallengerName(hooks.getNickname?.() || '');
  }

  function resetToIntro({ nextSeed, nextChallenger = null, keepGallery = false } = {}) {
    seed = nextSeed || dailySeedForDay(amsterdamTodayKey());
    challenger = nextChallenger;
    deck = [];
    dayIdx = 0;
    lastDelta = null;
    lastCard = null;
    lastChoice = null;
    lastChoiceSide = '';
    ending = null;
    newlyUnlocked = false;
    survivedDays = 0;
    previewSide = '';
    showComments = false;
    phase = keepGallery ? 'gallery' : 'intro';
    render();
  }

  function startRun() {
    const role = getRoleByIdOrCode(roleId);
    const store = readSurvivalStore(storage);
    store.lastRole = role.id;
    writeSurvivalStore(store, storage);

    deck = buildSurvivalDeck(seed, SURVIVAL_DAYS);
    dayIdx = 0;
    stats = { ...role.stats };
    lastDelta = null;
    lastCard = null;
    lastChoice = null;
    lastChoiceSide = '';
    phraseSavedInOutcome = false;
    ending = null;
    newlyUnlocked = false;
    survivedDays = 0;
    previewSide = '';
    showComments = false;
    phase = 'play';
    hooks.onSurvivalStart?.({ seed, role: role.id, hasChallenger: Boolean(challenger) });
    render();
  }

  function commitChoice(side) {
    if (phase !== 'play') return;
    const card = deck[dayIdx];
    if (!card) return;
    const choice = side === 'left' ? card.left : card.right;
    if (!choice) return;

    const prevStats = { ...stats };
    stats = applySurvivalChoice(stats, choice.delta);
    lastDelta = {
      money: stats.money - prevStats.money,
      sanity: stats.sanity - prevStats.sanity,
      dutch: stats.dutch - prevStats.dutch,
      energy: stats.energy - prevStats.energy,
    };
    lastCard = card;
    lastChoice = choice;
    lastChoiceSide = side;
    phraseSavedInOutcome = false;
    previewSide = '';
    survivedDays = dayIdx + 1;

    const midEnd = checkMidRunEnding(stats);
    if (midEnd) {
      ending = midEnd;
    } else if (dayIdx >= deck.length - 1) {
      ending = resolveVictoryEnding(stats);
    } else {
      ending = null;
    }

    phase = 'outcome';
    render();
  }

  function finishOutcomeStep() {
    if (phase !== 'outcome') return;
    if (ending) {
      finalizeRun();
    } else {
      dayIdx += 1;
      phase = 'play';
      render();
    }
  }

  function finalizeRun() {
    const store = readSurvivalStore(storage);
    newlyUnlocked = !store.unlocked.includes(ending.id);
    if (newlyUnlocked) store.unlocked.push(ending.id);
    store.runs = (store.runs || 0) + 1;
    if (survivedDays > store.bestDays) store.bestDays = survivedDays;

    const meta = parseSeedMeta(seed);
    if (meta.mode === 'daily') {
      const prev = store.daily[meta.day];
      const myGood = ending.kind === 'win' || ending.kind === 'secret';
      const prevGood = prev && (SURVIVAL_ENDINGS[prev.endingId]?.kind === 'win' || SURVIVAL_ENDINGS[prev.endingId]?.kind === 'secret');
      if (!prev || (myGood && !prevGood) || (myGood === prevGood && survivedDays >= prev.days)) {
        store.daily[meta.day] = {
          days: survivedDays,
          endingId: ending.id,
          roleId,
          stats: { ...stats },
          lastCardId: lastCard?.id || '',
          lastChoiceSide,
          playedAt: new Date().toISOString(),
        };
      }
    }
    writeSurvivalStore(store, storage);
    phase = 'result';
    hooks.onSurvivalComplete?.({
      seed,
      role: roleId,
      days: survivedDays,
      endingId: ending.id,
      hasChallenger: Boolean(challenger),
    });
    onStateChange();
    render();
    fetchEngagementBatch('pulse', [amsterdamTodayKey()]).then(() => {
      if (openState && phase === 'result') updateCommentCountLabel();
    });
  }

  function openTodayReport() {
    const today = amsterdamTodayKey();
    const store = readSurvivalStore(storage);
    const rec = store.daily?.[today];
    if (!rec || !SURVIVAL_ENDINGS[rec.endingId]) {
      resetToIntro({ nextSeed: dailySeedForDay(today), nextChallenger: null });
      return;
    }
    seed = dailySeedForDay(today);
    roleId = rec.roleId || 'student';
    stats = { ...(rec.stats || getRoleByIdOrCode(roleId).stats) };
    survivedDays = rec.days || 1;
    ending = SURVIVAL_ENDINGS[rec.endingId];
    const savedDeck = buildSurvivalDeck(seed, SURVIVAL_DAYS);
    lastCard = savedDeck.find(c => c.id === rec.lastCardId) || savedDeck[Math.max(0, survivedDays - 1)] || null;
    lastChoice = lastCard ? (rec.lastChoiceSide === 'left' ? lastCard.left : lastCard.right) : null;
    newlyUnlocked = false;
    phase = 'result';
    render();
    fetchEngagementBatch('pulse', [today]).then(() => {
      if (openState && phase === 'result') updateCommentCountLabel();
    });
  }

  function updateCommentCountLabel() {
    const btn = dialog.querySelector('[data-surv-toggle-comments]');
    if (!btn) return;
    const cCount = Number(getCachedEngagement('pulse', amsterdamTodayKey()).comments || 0);
    btn.innerHTML = `${ICON_CHAT}<span>聊聊今天第几天挂的${cCount > 0 ? ` (${cCount})` : ''}</span>`;
  }

  function renderStatsBar(previewDelta = null, showDeltaBadges = false) {
    return `<div class="surv-stats-grid" role="group" aria-label="四项在荷生存指标">
      ${SURVIVAL_STATS.map(st => {
        const val = stats[st.key] ?? 50;
        const affected = Boolean(previewDelta && previewDelta[st.key]);
        const d = showDeltaBadges && lastDelta ? lastDelta[st.key] : 0;
        const danger = val <= 20;
        const high = val >= 85;
        return `<div class="surv-stat ${danger ? 'is-danger' : ''} ${high ? 'is-high' : ''} ${affected ? 'is-affected' : ''}" data-stat-key="${st.key}">
          <div class="surv-stat-head">
            <span class="surv-stat-dot ${affected ? 'show' : ''}" aria-hidden="true"></span>
            <span class="surv-stat-lbl">${st.label}</span>
            <strong class="surv-stat-num">${val}</strong>
            ${d ? `<em class="surv-delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? `+${d}` : d}</em>` : ''}
          </div>
          <div class="surv-stat-track"><i style="width:${val}%;background:${danger ? '#C25637' : st.color}"></i></div>
        </div>`;
      }).join('')}
    </div>`;
  }

  function updateStatPreviewDots(side) {
    if (previewSide === side) return;
    previewSide = side;
    const card = deck[dayIdx];
    const delta = side === 'left' ? card?.left?.delta : side === 'right' ? card?.right?.delta : null;
    dialog.querySelectorAll('.surv-stat').forEach(el => {
      const k = el.dataset.statKey;
      const hit = Boolean(delta && delta[k]);
      el.classList.toggle('is-affected', hit);
      el.querySelector('.surv-stat-dot')?.classList.toggle('show', hit);
    });
  }

  function renderChallengerBanner() {
    if (!challenger) return '';
    const statusTxt = challenger.ending.kind === 'fail'
      ? `活了 ${challenger.days} 天（${challenger.ending.title}）`
      : `通关解锁【${challenger.ending.title}】`;
    return `<div class="surv-pk-banner">
      <span class="surv-pk-badge">好友战书</span>
      <p><strong>${esc(challenger.name)}</strong> 在本剧本${statusTxt}，你能活过 TA 吗？</p>
    </div>`;
  }

  function renderIntro() {
    const meta = parseSeedMeta(seed);
    const store = readSurvivalStore(storage);
    const today = amsterdamTodayKey();
    const hasTodayRec = Boolean(store.daily?.[today] && meta.isToday);
    const startLabel = challenger
      ? `接下${challenger.name}的战书 · 出发 →`
      : '落地史基浦 · 开始生存 →';

    return `
      ${renderChallengerBanner()}
      <div class="surv-intro-hero">
        <div class="surv-mode-pills" role="tablist" aria-label="剧本模式">
          <button type="button" class="surv-mode-pill ${meta.mode === 'daily' ? 'active' : ''}" data-surv-mode="daily">🔥 ${meta.isToday ? '今日全荷同剧本' : meta.label}</button>
          <button type="button" class="surv-mode-pill ${meta.mode === 'random' ? 'active' : ''}" data-surv-mode="random">🎲 随机抽剧本</button>
        </div>
        <p class="surv-intro-sub">左右滑卡撑过 <b>${SURVIVAL_DAYS} 天</b> 荷兰修罗场！任意指标归零即寄，拉满有隐藏结局。</p>
      </div>
      <div class="surv-role-section">
        <div class="surv-sec-label"><span>选择开局身份</span><em>已解锁 ${store.unlocked.length}/${SURVIVAL_ENDING_LIST.length} 结局</em></div>
        <div class="surv-role-grid">
          ${SURVIVAL_ROLES.map(r => `
            <button type="button" class="surv-role-card ${roleId === r.id ? 'active' : ''}" data-surv-role="${r.id}" aria-pressed="${roleId === r.id}">
              <span class="surv-role-ico" aria-hidden="true">${r.badge}</span>
              <div class="surv-role-info">
                <strong>${esc(r.name)}</strong>
                <span>${esc(r.tag)}</span>
              </div>
              <span class="surv-role-check" aria-hidden="true">${roleId === r.id ? '✓' : ''}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="surv-intro-actions">
        <button type="button" class="primary-btn surv-start-btn" data-surv-start>${esc(startLabel)}</button>
        ${hasTodayRec && !challenger ? '<button type="button" class="text-btn surv-last-report" data-surv-today-report>查看今日结案报告 →</button>' : ''}
      </div>
    `;
  }

  function renderPlay() {
    const card = deck[dayIdx];
    const role = getRoleByIdOrCode(roleId);
    const meta = parseSeedMeta(seed);
    const pct = Math.round(((dayIdx + 1) / SURVIVAL_DAYS) * 100);
    return `
      ${challenger ? `<div class="surv-pk-mini">⚔️ 目标：超越 <b>${esc(challenger.name)}</b>（${challenger.days}天·${esc(challenger.ending.title)}）</div>` : ''}
      ${renderStatsBar(null, false)}
      <div class="surv-progress-row">
        <span>第 <b>${dayIdx + 1}</b> / ${SURVIVAL_DAYS} 天</span>
        <div class="surv-day-track" aria-hidden="true"><i style="width:${pct}%"></i></div>
        <em>${role.badge} ${esc(role.name)}</em>
      </div>
      <div class="surv-stage">
        <article class="surv-card tone-${card.tone || 'blue'}" id="survActiveCard" data-card-id="${esc(card.id)}">
          <div class="surv-swipe-stamp is-left" aria-hidden="true">${esc(card.left.label)}</div>
          <div class="surv-swipe-stamp is-right" aria-hidden="true">${esc(card.right.label)}</div>
          <div class="surv-card-head">
            <span class="surv-card-badge">${esc(card.badge)}</span>
            <span class="surv-card-seed">${esc(meta.label)}</span>
          </div>
          <p class="surv-card-prompt">${esc(card.prompt)}</p>
          ${dayIdx === 0 ? '<p class="surv-swipe-tip">← 左右拖拽卡片 或 点击下方选项 · 顶部圆点预告受影响指标 →</p>' : ''}
        </article>
      </div>
      <div class="surv-choice-pair">
        <button type="button" class="surv-choice-btn is-left" data-surv-choice="left">
          <span class="surv-choice-dir" aria-hidden="true">←</span>
          <span>${esc(card.left.label)}</span>
        </button>
        <button type="button" class="surv-choice-btn is-right" data-surv-choice="right">
          <span>${esc(card.right.label)}</span>
          <span class="surv-choice-dir" aria-hidden="true">→</span>
        </button>
      </div>
    `;
  }

  function renderOutcome() {
    const card = lastCard;
    const choice = lastChoice;
    const isFinal = Boolean(ending);
    const phrase = card?.nlPhrase || null;

    const deltaChips = SURVIVAL_STATS.map(st => {
      const d = lastDelta?.[st.key] || 0;
      if (!d) return '';
      return `<span class="surv-out-chip ${d > 0 ? 'up' : 'down'}">${st.label} ${d > 0 ? `+${d}` : d}</span>`;
    }).filter(Boolean).join('');

    return `
      ${renderStatsBar(null, true)}
      <div class="surv-outcome-card">
        <div class="surv-outcome-top">
          <span class="surv-card-badge">${esc(card?.badge || '')}</span>
          <span class="surv-outcome-day">第 ${survivedDays} 天回执</span>
        </div>
        <p class="surv-outcome-picked">你选择了：<b>${esc(choice?.label || '')}</b></p>
        <p class="surv-outcome-text">${esc(choice?.outcome || '')}</p>
        ${deltaChips ? `<div class="surv-out-chips">${deltaChips}</div>` : ''}
        ${phrase ? `<div class="surv-nl-gem">
          <div class="surv-nl-gem-head">
            <span class="surv-nl-gem-tag">🗣️ 顺手记住这句救命荷语</span>
            <div class="surv-nl-gem-ops">
              <button type="button" class="surv-gem-btn" data-surv-speak="${esc(phrase.nl)}" aria-label="朗读荷语">${ICON_VOL}<span>听发音</span></button>
              ${hooks.onSaveWord ? `<button type="button" class="surv-gem-btn ${phraseSavedInOutcome ? 'saved' : ''}" data-surv-save-nl="${esc(phrase.nl)}" data-surv-save-zh="${esc(phrase.zh)}" data-surv-save-tip="${esc(phrase.tip)}">${phraseSavedInOutcome ? '★ 已存' : '☆ 存生词'}</button>` : ''}
            </div>
          </div>
          <strong lang="nl">${esc(phrase.nl)}</strong> <em>${esc(phrase.zh)}</em>
          <p>${esc(phrase.tip)}</p>
        </div>` : ''}
      </div>
      <div class="surv-outcome-actions">
        <button type="button" class="primary-btn surv-next-btn ${isFinal ? 'is-final' : ''}" data-surv-next>
          ${isFinal
            ? (ending.kind === 'fail' ? `💀 ${ending.stamp} · 查看结案报告 →` : `🏆 ${ending.stamp} · 揭晓结局 →`)
            : `继续下一天（第 ${dayIdx + 2}/${SURVIVAL_DAYS} 天） →`}
        </button>
      </div>
    `;
  }

  function renderResult() {
    const store = readSurvivalStore(storage);
    const meta = parseSeedMeta(seed);
    const role = getRoleByIdOrCode(roleId);
    const isFail = ending.kind === 'fail';
    const isSecret = ending.kind === 'secret';
    const vs = compareSurvivalRuns({ days: survivedDays, ending }, challenger);
    const nick = playerNickname();
    const cCount = Number(getCachedEngagement('pulse', amsterdamTodayKey()).comments || 0);

    return `
      <div class="surv-result-hero is-${ending.kind}">
        <div class="surv-result-stamp">${esc(ending.stamp)}</div>
        <p class="surv-result-kicker">${esc(meta.label)} · ${role.badge} ${esc(role.name)} · 存活 <b>${survivedDays}/${SURVIVAL_DAYS}</b> 天</p>
        <h3 class="surv-result-title">【${esc(ending.title)}】</h3>
        <p class="surv-result-epi">${esc(ending.epitaph)}</p>
        ${newlyUnlocked ? `<span class="surv-new-badge">✨ 解锁新结局 · 图鉴 ${store.unlocked.length}/${SURVIVAL_ENDING_LIST.length}</span>` : ''}
      </div>

      ${vs ? `<div class="surv-pk-result is-${vs.outcome}">
        <div class="surv-pk-versus">
          <div class="surv-pk-side">
            <em>你</em>
            <strong>${survivedDays} 天</strong>
            <span>${esc(ending.title)}</span>
          </div>
          <span class="surv-pk-vs" aria-hidden="true">VS</span>
          <div class="surv-pk-side">
            <em>${esc(challenger.name)}</em>
            <strong>${challenger.days} 天</strong>
            <span>${esc(challenger.ending.title)}</span>
          </div>
        </div>
        <p class="surv-pk-verdict"><b>${esc(vs.headline)}</b> — ${esc(vs.subline)}</p>
      </div>` : ''}

      ${renderStatsBar(null, false)}

      ${lastCard ? `<div class="surv-moment-box">
        <span>${isFail ? '💥 压死骆驼的最后一根稻草' : isSecret ? '⚡ 触发隐藏结局的关键一击' : '✨ 本局难忘瞬间'} · ${esc(lastCard.badge)}</span>
        <p>${esc(lastCard.prompt)}</p>
      </div>` : ''}

      <label class="surv-nick-row">
        <span>战书署名</span>
        <input type="text" id="survNickInput" maxlength="12" value="${esc(nick)}" placeholder="输入昵称发给群友 PK（选填）" autocomplete="nickname" />
      </label>

      <div class="surv-result-primary">
        <button type="button" class="primary-btn surv-poster-cta" data-surv-poster>${vs ? (vs.outcome === 'win' ? '📸 生成反杀海报发群' : '📸 生成 PK 战报海报') : '📸 生成结案海报发群 PK'}</button>
        <button type="button" class="outline-btn" data-surv-copy>${vs ? (vs.outcome === 'win' ? '复制反杀战书' : '复制战报发群') : '复制战书发群'}</button>
      </div>

      <div class="surv-result-secondary">
        <button type="button" class="outline-btn" data-surv-replay-random>🎲 随机剧本再活一局</button>
        <button type="button" class="outline-btn" data-surv-replay-same>🔄 换身份重玩本剧本</button>
      </div>

      <div class="surv-result-foot">
        <button type="button" class="text-btn ${showComments ? 'active' : ''}" data-surv-toggle-comments aria-expanded="${showComments}">${ICON_CHAT}<span>聊聊今天第几天挂的${cCount > 0 ? ` (${cCount})` : ''}</span></button>
        <button type="button" class="text-btn" data-surv-gallery>🏆 结局图鉴 ${store.unlocked.length}/${SURVIVAL_ENDING_LIST.length}</button>
      </div>
      ${showComments ? '<div id="survCommentsSlot" class="pulse-comments-slot"></div>' : ''}
    `;
  }

  function renderGallery() {
    const store = readSurvivalStore(storage);
    const unlockedSet = new Set(store.unlocked);
    return `
      <div class="surv-gallery-head">
        <div>
          <h3>奇葩在荷结局图鉴</h3>
          <p>已解锁 <b>${store.unlocked.length}</b> / ${SURVIVAL_ENDING_LIST.length} 种结局 · 共游玩 ${store.runs || 0} 局</p>
        </div>
        <button type="button" class="outline-btn surv-back-btn" data-surv-gallery-back>← 返回</button>
      </div>
      <div class="surv-gallery-grid">
        ${SURVIVAL_ENDING_LIST.map(ed => {
          const got = unlockedSet.has(ed.id);
          return `<div class="surv-gal-item ${got ? `is-got is-${ed.kind}` : 'is-locked'}">
            <div class="surv-gal-top">
              <span class="surv-gal-stamp">${got ? esc(ed.stamp) : '未解锁'}</span>
            </div>
            <strong>${got ? esc(ed.title) : '???'}</strong>
            <p>${got ? esc(ed.epitaph) : `解锁提示：${esc(ed.hint)}`}</p>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function bindCardSwipe() {
    const cardEl = dialog.querySelector('#survActiveCard');
    if (!cardEl) return;
    const leftStamp = cardEl.querySelector('.surv-swipe-stamp.is-left');
    const rightStamp = cardEl.querySelector('.surv-swipe-stamp.is-right');

    cardEl.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragState = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dx: 0,
        locked: false,
        axis: null,
      };
      cardEl.setPointerCapture?.(e.pointerId);
      cardEl.style.transition = 'none';
    });

    cardEl.addEventListener('pointermove', e => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (!dragState.axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        dragState.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
      if (dragState.axis !== 'x') return;
      dragState.dx = dx;
      const deg = Math.max(-14, Math.min(14, dx * 0.045));
      cardEl.style.transform = `translate3d(${dx}px, ${Math.min(14, Math.abs(dx) * 0.06)}px, 0) rotate(${deg}deg)`;
      const ratio = Math.min(1, Math.max(0, (Math.abs(dx) - 18) / 60));
      if (dx < -18) {
        leftStamp.style.opacity = String(ratio);
        rightStamp.style.opacity = '0';
        updateStatPreviewDots('left');
      } else if (dx > 18) {
        rightStamp.style.opacity = String(ratio);
        leftStamp.style.opacity = '0';
        updateStatPreviewDots('right');
      } else {
        leftStamp.style.opacity = '0';
        rightStamp.style.opacity = '0';
        updateStatPreviewDots('');
      }
    });

    const release = e => {
      if (!dragState || (e && e.pointerId !== dragState.id)) return;
      const dx = dragState.dx;
      dragState = null;
      if (Math.abs(dx) >= 68) {
        const side = dx < 0 ? 'left' : 'right';
        cardEl.style.transition = 'transform .22s ease-out, opacity .22s ease-out';
        cardEl.style.transform = `translate3d(${side === 'left' ? -360 : 360}px, 18px, 0) rotate(${side === 'left' ? -15 : 15}deg)`;
        cardEl.style.opacity = '0';
        setTimeout(() => commitChoice(side), 160);
      } else {
        cardEl.style.transition = 'transform .22s cubic-bezier(.22,1,.36,1)';
        cardEl.style.transform = '';
        if (leftStamp) leftStamp.style.opacity = '0';
        if (rightStamp) rightStamp.style.opacity = '0';
        updateStatPreviewDots('');
      }
    };
    cardEl.addEventListener('pointerup', release);
    cardEl.addEventListener('pointercancel', release);
  }

  let lastRenderedPhase = '';
  function render() {
    const phaseChanged = phase !== lastRenderedPhase;
    lastRenderedPhase = phase;
    const store = readSurvivalStore(storage);
    let body = '';
    if (phase === 'intro') body = renderIntro();
    else if (phase === 'play') body = renderPlay();
    else if (phase === 'outcome') body = renderOutcome();
    else if (phase === 'result') body = renderResult();
    else if (phase === 'gallery') body = renderGallery();

    dialog.innerHTML = `
      <div class="surv-top-bar">
        <div class="surv-top-title">
          <h2 id="survHeading">在荷生存模拟器</h2>
        </div>
        <div class="surv-top-ops">
          ${phase !== 'gallery' ? `<button type="button" class="surv-gal-pill" data-surv-gallery title="查看结局图鉴">🏆 ${store.unlocked.length}/${SURVIVAL_ENDING_LIST.length}</button>` : ''}
          <button type="button" class="modal-x surv-close-btn" data-surv-close aria-label="关闭在荷生存模拟器">✕</button>
        </div>
      </div>
      <div class="surv-body">${body}</div>
    `;
    if (phaseChanged) dialog.scrollTop = 0;

    if (phase === 'play') bindCardSwipe();
    if (phase === 'result' && showComments) {
      const slot = dialog.querySelector('#survCommentsSlot');
      if (slot) {
        mountCommentThread(slot, {
          targetType: 'pulse',
          targetId: amsterdamTodayKey(),
          engagementType: 'pulse',
          targetLabel: '在荷生存模拟器',
          title: '今日剧本阵亡交流区',
          emptyText: '你是第几天栽在哪个奇葩事件上的？来聊聊！',
          placeholder: '吐槽一下压死你的最后一根稻草…',
          submitLabel: '发送',
          variant: 'compact',
          requireAuth: hooks.requireAuth,
          onReport: hooks.onReport,
          toast: hooks.toast,
        });
      }
    }
  }

  function readAndSaveNick() {
    const inp = dialog.querySelector('#survNickInput');
    if (!inp) return playerNickname();
    const clean = sanitizeChallengerName(inp.value);
    const store = readSurvivalStore(storage);
    store.nickname = clean;
    writeSurvivalStore(store, storage);
    return clean;
  }

  // Hover preview on desktop choice buttons
  dialog.addEventListener('pointerover', e => {
    if (phase !== 'play' || e.pointerType === 'touch') return;
    const btn = e.target.closest('[data-surv-choice]');
    if (btn) updateStatPreviewDots(btn.dataset.survChoice);
  });
  dialog.addEventListener('pointerout', e => {
    if (phase !== 'play' || e.pointerType === 'touch') return;
    const btn = e.target.closest('[data-surv-choice]');
    if (btn && !btn.contains(e.relatedTarget)) updateStatPreviewDots('');
  });

  dialog.addEventListener('input', e => {
    if (e.target.id === 'survNickInput') {
      const store = readSurvivalStore(storage);
      store.nickname = sanitizeChallengerName(e.target.value);
      writeSurvivalStore(store, storage);
    }
  });

  dialog.addEventListener('click', async e => {
    if (e.target.closest('[data-surv-close]')) { close(); return; }

    const modeBtn = e.target.closest('[data-surv-mode]');
    if (modeBtn) {
      challenger = null;
      seed = modeBtn.dataset.survMode === 'random'
        ? randomSurvivalSeed()
        : dailySeedForDay(amsterdamTodayKey());
      render();
      return;
    }

    const roleBtn = e.target.closest('[data-surv-role]');
    if (roleBtn) {
      roleId = roleBtn.dataset.survRole;
      render();
      return;
    }

    if (e.target.closest('[data-surv-start]')) {
      startRun();
      return;
    }

    if (e.target.closest('[data-surv-today-report]')) {
      openTodayReport();
      return;
    }

    const choiceBtn = e.target.closest('[data-surv-choice]');
    if (choiceBtn) {
      commitChoice(choiceBtn.dataset.survChoice);
      return;
    }

    if (e.target.closest('[data-surv-next]')) {
      finishOutcomeStep();
      return;
    }

    const speakBtn = e.target.closest('[data-surv-speak]');
    if (speakBtn) {
      speakDutchPhrase(speakBtn.dataset.survSpeak);
      return;
    }

    const saveNlBtn = e.target.closest('[data-surv-save-nl]');
    if (saveNlBtn && hooks.onSaveWord) {
      const added = hooks.onSaveWord({
        nl: saveNlBtn.dataset.survSaveNl,
        zh: saveNlBtn.dataset.survSaveZh || '',
        note: saveNlBtn.dataset.survSaveTip || '',
      });
      phraseSavedInOutcome = true;
      hooks.toast?.(added === false ? '已在你的生词本里啦' : '已存入生词本，随时可复习');
      render();
      return;
    }

    if (e.target.closest('[data-surv-copy]')) {
      const name = readAndSaveNick();
      const role = getRoleByIdOrCode(roleId);
      const vs = compareSurvivalRuns({ days: survivedDays, ending }, challenger);
      const copy = buildSurvivalShareCopy({ seed, name, days: survivedDays, ending, role, lastCard, vsComparison: vs });
      hooks.onCopyText?.(copy, '战书已复制，发进微信群看看好友能活几天！');
      return;
    }

    if (e.target.closest('[data-surv-poster]')) {
      const name = readAndSaveNick();
      const role = getRoleByIdOrCode(roleId);
      const store = readSurvivalStore(storage);
      const vs = compareSurvivalRuns({ days: survivedDays, ending }, challenger);
      const shareCopy = buildSurvivalShareCopy({ seed, name, days: survivedDays, ending, role, lastCard, vsComparison: vs });
      hooks.onShareSurvivalPoster?.({
        seed,
        name,
        role,
        days: survivedDays,
        stats: { ...stats },
        ending,
        lastCard,
        lastChoice,
        vsComparison: vs,
        unlockedCount: store.unlocked.length,
        totalEndings: SURVIVAL_ENDING_LIST.length,
        shareCopy,
      });
      return;
    }

    if (e.target.closest('[data-surv-replay-random]')) {
      challenger = null;
      seed = randomSurvivalSeed();
      startRun();
      return;
    }

    if (e.target.closest('[data-surv-replay-same]')) {
      resetToIntro({ nextSeed: seed, nextChallenger: challenger });
      return;
    }

    if (e.target.closest('[data-surv-gallery]')) {
      if (phase !== 'gallery') {
        prevPhaseBeforeGallery = phase;
        phase = 'gallery';
        render();
      }
      return;
    }

    if (e.target.closest('[data-surv-gallery-back]')) {
      phase = prevPhaseBeforeGallery || 'intro';
      render();
      return;
    }

    if (e.target.closest('[data-surv-toggle-comments]')) {
      showComments = !showComments;
      render();
      return;
    }
  });

  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });

  document.addEventListener('keydown', e => {
    if (!openState) return;
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (phase === 'play') {
      if (e.key === 'ArrowLeft') { e.preventDefault(); commitChoice('left'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); commitChoice('right'); }
    } else if (phase === 'outcome' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      finishOutcomeStep();
    }
  });

  function open(opts = {}) {
    openState = true;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    if (opts.challenger || opts.seed) {
      resetToIntro({
        nextSeed: opts.seed || dailySeedForDay(amsterdamTodayKey()),
        nextChallenger: opts.challenger || null,
      });
    } else {
      const today = amsterdamTodayKey();
      const store = readSurvivalStore(storage);
      if (opts.showReportIfDone && store.daily?.[today] && !challenger) {
        openTodayReport();
      } else {
        resetToIntro({ nextSeed: dailySeedForDay(today), nextChallenger: null });
      }
    }
  }

  function close() {
    if (!openState) return;
    openState = false;
    overlay.hidden = true;
    document.body.style.overflow = '';
    try { window.speechSynthesis?.cancel?.(); } catch {}
    onStateChange();
  }

  return { open, close, isOpen: () => openState };
}
