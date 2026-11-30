// 《运河骗子酒馆》2–4 人实时在线吹牛牌 UI（Delft 蓝金牌桌 + 矢量花色牌 + 实时弹幕 + 黑甘草 6 杯盲盒轮盘）
import { escapeHtml as esc } from './activity-view.js';
import { pulseEditionForDay } from './daily-pulse-bank.js';
import { getPlayingPulseClip } from './daily-pulse.js';
import { amsterdamInput } from './city-events.js';
import {
  TAVERN_CARDS, TAVERN_MAX_PLAYERS, TAVERN_MIN_PLAYERS, TAVERN_MAX_PLAY,
  TAVERN_TAUNTS, RANDOM_ALIASES,
  sanitizeRoomCode, sanitizePlayerName, tavernInviteCopy, tavernResultCopy,
} from './tavern-rules.js';

const PID_KEY = 'hebao_tavern_pid_v1';
const NICK_KEY = 'hebao_tavern_nick_v1';
const LAST_ROOM_KEY = 'hebao_tavern_room_v1';

const ICON_PLAY = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg>';
const ICON_STOP = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/></svg>';
const ICON_CHEVRON = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
const ICON_CARDS = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="12" height="16" rx="2.5"/><path d="M9 3h9a2.5 2.5 0 0 1 2.5 2.5v12"/></svg>';

function getPlayerId(storage = globalThis.localStorage) {
  try {
    let pid = storage?.getItem?.(PID_KEY);
    if (!pid) {
      pid = `tv_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      storage?.setItem?.(PID_KEY, pid);
    }
    return pid;
  } catch {
    return `tv_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function getSavedNickname(storage = globalThis.localStorage, fallback = '') {
  try {
    const saved = sanitizePlayerName(storage?.getItem?.(NICK_KEY) || '');
    if (saved) return saved;
    const fromAccount = sanitizePlayerName(fallback);
    if (fromAccount) return fromAccount;
    const picked = RANDOM_ALIASES[Math.floor(Math.random() * RANDOM_ALIASES.length)];
    storage?.setItem?.(NICK_KEY, picked);
    return picked;
  } catch {
    return RANDOM_ALIASES[0];
  }
}

function saveNickname(name, storage = globalThis.localStorage) {
  const clean = sanitizePlayerName(name);
  if (!clean) return;
  try { storage?.setItem?.(NICK_KEY, clean); } catch {}
}

function suitSvg(suitId, cls = 'tv-suit-svg') {
  if (suitId === 'tulip') {
    return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 25C11.5 24 11.5 14 15.5 10l3 5L20 7l1.5 8 3-5c4 4 4 14-4.5 15Z" fill="currentColor"/><path d="M20 25v10M20 31c-4-1-6-3-7-5M20 32c4-1 6-3 7-5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>`;
  }
  if (suitId === 'bike') {
    return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="11" cy="26" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="29" cy="26" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M11 26l7-10h9l2 10M18 16l2 10h-9M25 11h5M15 16h5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (suitId === 'cheese') {
    return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 29h28V18L17 10 6 29Z" fill="currentColor"/><circle cx="19" cy="23" r="2.7" fill="#FFF8E6"/><circle cx="27" cy="24.5" r="2.1" fill="#FFF8E6"/><circle cx="24" cy="18.5" r="1.8" fill="#FFF8E6"/></svg>`;
  }
  return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><path d="M7 29L5 14l9 6 6-11 6 11 9-6-2 15H7Z" fill="currentColor"/><rect x="7" y="31" width="26" height="3" rx="1.5" fill="currentColor"/></svg>`;
}

function renderCardHtml(suitId, { selected = false, matchTarget = false, small = false, idx = -1, badge = '' } = {}) {
  const spec = TAVERN_CARDS[suitId] || TAVERN_CARDS.tulip;
  const tag = idx >= 0 ? 'button' : 'div';
  const attrs = idx >= 0
    ? `type="button" data-tv-card-idx="${idx}" aria-pressed="${selected}"`
    : '';
  return `<${tag} class="tv-card suit-${spec.id} ${selected ? 'is-selected' : ''} ${matchTarget ? 'is-match' : ''} ${small ? 'is-sm' : ''}" ${attrs}>
    ${matchTarget ? '<span class="tv-card-mark" aria-hidden="true">✓</span>' : ''}
    ${badge ? `<span class="tv-card-judge ${badge === '真' ? 'ok' : 'bad'}">${badge}</span>` : ''}
    <span class="tv-card-art">${suitSvg(spec.id)}</span>
    <strong class="tv-card-name">${esc(spec.short)}</strong>
    <em class="tv-card-en">${spec.wild ? '万能' : esc(spec.en)}</em>
  </${tag}>`;
}

/**
 * 保留「每日一句」极简朗读与救命回话，将右侧按钮升级为实时联机《运河骗子酒馆》
 */
export function renderTavernMasthead({
  storage,
  phrasePeekOpen = false,
  phraseSaved = false,
  now = new Date(),
} = {}) {
  const today = amsterdamInput(now).slice(0, 10);
  const pulse = pulseEditionForDay(today);
  const clipId = `${pulse.id}-phrase`;
  const isPlaying = getPlayingPulseClip() === clipId;

  let activeCode = '';
  try { activeCode = sanitizeRoomCode(storage?.getItem?.(LAST_ROOM_KEY) || ''); } catch {}

  const ctaBtn = `<button type="button" class="masthead-pulse-cta" data-tavern-open>
    ${ICON_CARDS}<span>${activeCode ? `酒馆 ${activeCode}` : '骗子酒馆'}</span>
  </button>`;

  const peekDrawer = phrasePeekOpen ? `<div class="masthead-phrase-peek">
    <div class="masthead-peek-copy">
      <span class="masthead-peek-reply"><b>救命回话：</b><span lang="nl">${esc(pulse.phrase.replyNl)}</span><em>（${esc(pulse.phrase.replyZh)}）</em></span>
      <p>${esc(pulse.phrase.tipZh)}</p>
    </div>
    <div class="masthead-peek-ops">
      <button type="button" class="masthead-peek-btn ${phraseSaved ? 'saved' : ''}" data-pulse-save-phrase="${esc(pulse.phrase.nl)}" data-pulse-save-zh="${esc(pulse.phrase.zh)}" data-pulse-save-note="${esc(pulse.phrase.replyNl + ' · ' + pulse.phrase.tipZh)}">${phraseSaved ? '★ 已存生词' : '☆ 存生词'}</button>
      <button type="button" class="masthead-peek-btn gold" data-tavern-open>邀好友来《运河骗子酒馆》实时吹牛 →</button>
    </div>
  </div>` : '';

  return `<header class="news-masthead is-pulse-integrated">
    <div class="masthead-bar-grid">
      <div class="masthead-kicker-row">
        <span class="masthead-daily-badge">每日一句</span>
        <span class="masthead-scene-tag">${esc(pulse.phrase.scene)}</span>
        <span class="masthead-streak-chip">2–4人联机</span>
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
        ${ctaBtn}
        <button type="button" class="masthead-ghost-btn" data-news-copy-link title="复制今日荷报链接">分享</button>
      </div>
    </div>
    ${peekDrawer}
  </header>`;
}

async function tavernApi(action, { method = 'POST', query = {}, body = null } = {}) {
  const url = new URL('/api/delft', location.origin);
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(query)) {
    if (v != null && v !== '') url.searchParams.set(k, String(v));
  }
  const resp = await fetch(url.pathname + url.search, {
    method,
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: method === 'POST' ? JSON.stringify(body || {}) : undefined,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data.error || `请求失败 (${resp.status})`);
    err.status = resp.status;
    throw err;
  }
  return data;
}

export function createTavernModal({ storage = globalThis.localStorage, hooks = {}, onStateChange = () => {} } = {}) {
  document.getElementById('nlTavernModal')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'nlTavernModal';
  overlay.className = 'overlay tv-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<div class="modal tv-modal" role="dialog" aria-modal="true" aria-labelledby="tvHeading"></div>`;
  document.body.appendChild(overlay);
  const dialog = overlay.querySelector('.tv-modal');

  const pid = getPlayerId(storage);
  let openState = false;
  let room = null;
  let pendingInviteCode = '';
  let pendingInvitePreview = null;
  let selectedIndices = new Set();
  let busyAction = false;
  let pollTimer = null;
  let pollInFlight = false;
  let rulesOpen = false;
  let lastRenderKey = '';

  function rememberRoom(code) {
    try {
      if (code) storage?.setItem?.(LAST_ROOM_KEY, sanitizeRoomCode(code));
      else storage?.removeItem?.(LAST_ROOM_KEY);
    } catch {}
    onStateChange();
  }

  function currentNick() {
    const inp = dialog.querySelector('#tvNickInput');
    const typed = inp ? sanitizePlayerName(inp.value) : '';
    if (typed) { saveNickname(typed, storage); return typed; }
    return getSavedNickname(storage, hooks.getNickname?.() || '');
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function startPolling() {
    stopPolling();
    if (!openState || !room?.code) return;
    pollTimer = setInterval(async () => {
      if (!openState || !room?.code || document.hidden || pollInFlight || busyAction) return;
      pollInFlight = true;
      try {
        const res = await tavernApi('tavernRoom', {
          method: 'GET',
          query: { code: room.code, pid, v: room.version },
        });
        if (res.room && res.room.version !== room.version) {
          applyRoomUpdate(res.room);
        }
      } catch (err) {
        if (err?.status === 404) {
          room = null;
          rememberRoom('');
          stopPolling();
          hooks.toast?.('房间已关闭或过期');
          render();
        }
      } finally {
        pollInFlight = false;
      }
    }, 900);
  }

  function applyRoomUpdate(nextRoom) {
    const handChanged = JSON.stringify(room?.myHand || []) !== JSON.stringify(nextRoom?.myHand || []);
    const phaseChanged = room?.phase !== nextRoom?.phase;
    room = nextRoom;
    if (handChanged || phaseChanged || !room.isMyTurn) selectedIndices.clear();
    if (room?.code) rememberRoom(room.code);
    render();
    startPolling();
  }

  function syncUrlRoom(code) {
    try {
      const url = new URL(code ? `/play?room=${sanitizeRoomCode(code)}` : '/', location.origin);
      if (url.href !== location.href) history.replaceState(history.state, '', url);
    } catch {}
  }

  function renderCupDots(pulled, chambers = 6, alive = true) {
    return `<span class="tv-cups" aria-label="已喝 ${pulled}/${chambers} 杯">${Array.from({ length: chambers }, (_, i) => {
      const hit = !alive && i === pulled - 1;
      const drunk = i < pulled;
      return `<i class="${hit ? 'hit' : drunk ? 'drunk' : ''}"></i>`;
    }).join('')}</span>`;
  }

  function renderHome() {
    const nick = getSavedNickname(storage, hooks.getNickname?.() || '');
    const savedCode = (() => { try { return sanitizeRoomCode(storage?.getItem?.(LAST_ROOM_KEY) || ''); } catch { return ''; } })();

    const inviteCard = pendingInviteCode ? `<div class="tv-invite-banner">
      <div class="tv-invite-badge">收到牌局邀请</div>
      <strong>${pendingInvitePreview
        ? `${esc(pendingInvitePreview.hostName)} 邀你加入房间 ${esc(pendingInviteCode)}（${pendingInvitePreview.playerCount}/${TAVERN_MAX_PLAYERS} 人）`
        : `加入房间 ${esc(pendingInviteCode)}`}</strong>
      <p>${pendingInvitePreview?.phase === 'lobby'
        ? '点击下方按钮 3 秒入座，实时同屏开打！'
        : pendingInvitePreview?.phase === 'finished'
          ? '本局刚结束，入座即可原班人马开下一局！'
          : '点下方立即进入房间查看牌桌状态'}</p>
      <button type="button" class="primary-btn tv-big-btn" data-tv-join-code="${esc(pendingInviteCode)}" ${busyAction ? 'disabled' : ''}>🚀 坐下加入房间 ${esc(pendingInviteCode)} →</button>
    </div>` : '';

    return `
      ${inviteCard}
      <div class="tv-felt-hero">
        <div class="tv-hero-suits">
          ${['tulip', 'bike', 'cheese', 'crown'].map(id => renderCardHtml(id, { small: true })).join('')}
        </div>
        <p class="tv-hero-desc">每轮暗扣出 <b>1–3 张目标牌</b>（真出还是吹牛全凭演技），下家可 <b>掀桌质疑</b>，输家抽 <b>6 杯荷兰盲盒</b>——躲过热可可，喝中超咸黑甘草出局！</p>
      </div>

      <label class="tv-nick-field">
        <span>酒馆昵称</span>
        <input id="tvNickInput" type="text" maxlength="12" value="${esc(nick)}" placeholder="输入你在牌桌上的名字" autocomplete="nickname" />
      </label>

      ${!pendingInviteCode ? `
        <button type="button" class="primary-btn tv-big-btn" data-tv-create ${busyAction ? 'disabled' : ''}>🃏 创建房间 · 邀微信好友实时开打</button>
        <div class="tv-join-row">
          <input id="tvJoinCodeInput" type="text" maxlength="4" value="${esc(savedCode)}" placeholder="输入 4 位房间号" autocapitalize="characters" autocomplete="off" />
          <button type="button" class="outline-btn" data-tv-join-input ${busyAction ? 'disabled' : ''}>进房 →</button>
        </div>
        <button type="button" class="outline-btn tv-solo-btn" data-tv-quick-ai ${busyAction ? 'disabled' : ''}>🤖 先和 2 位 AI 开一局热身（3 秒体验玩法）</button>
      ` : `
        <button type="button" class="outline-btn" data-tv-clear-invite>我也要自己开一个新房间</button>
      `}
    `;
  }

  function renderLobby() {
    const canStart = room.players.length >= TAVERN_MIN_PLAYERS;
    const canAddBot = room.isHost && room.players.length < TAVERN_MAX_PLAYERS;
    const seats = Array.from({ length: TAVERN_MAX_PLAYERS }, (_, i) => {
      const p = room.players[i];
      if (!p) {
        return `<div class="tv-seat is-empty">
          <span class="tv-seat-ava">＋</span>
          <div class="tv-seat-meta"><strong>空位</strong><span>等微信好友扫码入座</span></div>
        </div>`;
      }
      return `<div class="tv-seat ${p.isMe ? 'is-me' : ''}">
        <span class="tv-seat-ava">${esc(p.avatar)}</span>
        <div class="tv-seat-meta">
          <strong>${esc(p.name)}${p.isMe ? '（我）' : ''}</strong>
          <span>${p.isHost ? '👑 房主' : p.isBot ? '🤖 AI 陪练' : '✓ 已入座'}${p.wins ? ` · ${p.wins}胜` : ''}</span>
        </div>
        ${room.isHost && p.isBot ? `<button type="button" class="tv-kick-btn" data-tv-remove-bot="${esc(p.id)}" aria-label="移除 ${esc(p.name)}">✕</button>` : ''}
      </div>`;
    }).join('');

    return `
      <div class="tv-lobby-code-card">
        <div class="tv-lobby-code-left">
          <span>房间号（发给微信好友即可进房）</span>
          <strong>${esc(room.code)}</strong>
        </div>
        <button type="button" class="tv-code-copy-btn" data-tv-copy-code>复制房间号</button>
      </div>

      <div class="tv-lobby-share-row">
        <button type="button" class="primary-btn" data-tv-copy-invite>📤 复制微信邀请链接</button>
        <button type="button" class="outline-btn" data-tv-poster="invite">📸 生成开房海报</button>
      </div>

      <div class="tv-seats-grid">${seats}</div>

      <div class="tv-lobby-ops">
        ${canAddBot ? `<button type="button" class="outline-btn" data-tv-add-bot ${busyAction ? 'disabled' : ''}>🤖 + 加一位 AI 陪练凑人头</button>` : ''}
        ${room.isHost
          ? `<button type="button" class="primary-btn tv-start-btn" data-tv-start ${!canStart || busyAction ? 'disabled' : ''}>${canStart ? `🔥 开始发牌！（${room.players.length}/${TAVERN_MAX_PLAYERS} 人）` : `还差 1 人开局（邀好友或点上方加 AI）`}</button>`
          : `<div class="tv-wait-host">⏳ 已入座，等待房主点击「开始发牌」…</div>`}
      </div>

      <div class="tv-lobby-foot">
        <button type="button" class="text-btn" data-tv-toggle-rules>${rulesOpen ? '收起规则' : '📖 15 秒看懂规则'}</button>
        <button type="button" class="text-btn" data-tv-leave>退出房间</button>
      </div>
      ${rulesOpen ? `<div class="tv-rules-box">
        <p><b>① 牌堆共 20 张</b>：6 郁金香 + 6 自行车 + 6 奶酪 + <b>2 国王王冠（万能癞子）</b>，每人每轮发 5 张。</p>
        <p><b>② 吹牛出牌</b>：每轮指定 1 种目标牌，轮流暗扣出 1–3 张（可以全真，也可以浑水摸鱼吹牛）。</p>
        <p><b>③ 掀桌质疑</b>：下家可选择「继续跟牌」或「掀桌质疑！LIAR!」。抓到假牌则出牌者受罚，全是真牌则质疑者受罚！</p>
        <p><b>④ 黑甘草 6 杯轮盘</b>：每人面前 6 杯盲盒，藏着 1 杯超咸黑甘草糖水，喝中当场淘汰，活到最后的封神！</p>
      </div>` : ''}
    `;
  }

  function renderTable() {
    const target = TAVERN_CARDS[room.targetCard] || TAVERN_CARDS.tulip;
    const opponents = room.players.filter(p => !p.isMe);
    const me = room.players.find(p => p.isMe) || null;
    const activeP = room.players.find(p => p.id === room.activePlayerId);

    const oppHtml = `<div class="tv-opponents count-${opponents.length}">
      ${opponents.map(p => {
        const isActive = room.phase === 'playing' && p.id === room.activePlayerId;
        const isPenalized = room.phase === 'penalty' && room.penalty?.playerId === p.id;
        return `<div class="tv-opp ${!p.alive ? 'is-out' : ''} ${isActive ? 'is-turn' : ''} ${isPenalized ? 'is-danger' : ''}">
          ${p.emote ? `<div class="tv-bubble">${esc(p.emote.text)}</div>` : ''}
          <div class="tv-opp-top">
            <span class="tv-opp-ava">${esc(p.avatar)}</span>
            <strong class="tv-opp-name">${esc(p.name)}</strong>
          </div>
          <div class="tv-opp-meta">
            <span>${p.alive ? `🃏 ${p.handCount}` : '🤢 出局'}</span>
            ${renderCupDots(p.pulled, p.chambers, p.alive)}
          </div>
        </div>`;
      }).join('')}
    </div>`;

    let centerHtml = '';
    if (room.phase === 'playing') {
      const lp = room.lastPlay;
      centerHtml = `
        <div class="tv-center-playing">
          ${lp ? `
            <div class="tv-pile-backs" aria-hidden="true">
              ${Array.from({ length: lp.count }, (_, i) => `<span class="tv-card-back" style="--i:${i}"></span>`).join('')}
            </div>
            <p class="tv-pile-claim"><b>${esc(lp.playerName)}</b> 暗扣出了 <strong>${lp.count} 张「${esc(target.name)}」</strong></p>
          ` : `
            <p class="tv-pile-empty">新的一轮开始 · 牌桌空白</p>
          `}
          <div class="tv-turn-pill ${room.isMyTurn ? 'is-mine' : ''}">
            ${room.mustCallLiar
              ? '🔥 对手已出完最后手牌！必须掀桌检验真假！'
              : room.isMyTurn
                ? (lp ? '⚡ 轮到你了！选牌跟进 或 掀桌质疑' : '⚡ 轮到你先手！选 1–3 张牌暗扣打出')
                : `⏳ 等待 ${esc(activeP?.name || '玩家')} ${activeP?.isBot ? '思考中…' : '出牌…'}`}
          </div>
        </div>
      `;
    } else if (room.phase === 'reveal' && room.reveal) {
      const rev = room.reveal;
      centerHtml = `
        <div class="tv-center-reveal ${rev.wasLiar ? 'is-caught' : 'is-wrong'}">
          <div class="tv-rev-banner">${rev.wasLiar ? `🚨 抓包成功！${esc(rev.accusedName)} 在吹牛！` : `💥 冤枉好人！${esc(rev.accusedName)} 全是真牌！`}</div>
          <div class="tv-rev-cards">
            ${rev.cards.map(cid => {
              const ok = cid === rev.targetCard || cid === 'crown';
              return renderCardHtml(cid, { small: true, badge: ok ? '真' : '假' });
            }).join('')}
          </div>
          <p class="tv-rev-sub"><b>${esc(rev.loserName)}</b> 必须接受黑甘草盲盒惩罚！</p>
          <button type="button" class="outline-btn tv-step-btn" data-tv-next>立刻抽盲盒 →</button>
        </div>
      `;
    } else if (room.phase === 'penalty' && room.penalty) {
      const pen = room.penalty;
      const isMeLoser = pen.playerId === pid;
      const loserObj = room.players.find(p => p.id === pen.playerId);
      const remainingCups = Math.max(1, pen.chambers - pen.pulledBefore);
      centerHtml = `
        <div class="tv-center-penalty">
          <div class="tv-pen-title">🥃 黑甘草 6 杯盲盒轮盘</div>
          <p class="tv-pen-sub"><b>${esc(pen.playerName)}</b> 准备喝第 <b>${pen.pulledBefore + 1}/6</b> 杯（中招概率 <b>1/${remainingCups}</b>）</p>
          <div class="tv-cup-tray">
            ${Array.from({ length: pen.chambers }, (_, i) => {
              const done = i < pen.pulledBefore;
              const next = i === pen.pulledBefore;
              return `<span class="tv-tray-cup ${done ? 'is-safe' : next ? 'is-next' : ''}">${done ? '✓' : '🥃'}</span>`;
            }).join('')}
          </div>
          ${isMeLoser
            ? `<button type="button" class="primary-btn tv-drink-btn" data-tv-drink ${busyAction ? 'disabled' : ''}>🥃 咬牙喝下这一杯！</button>`
            : `<p class="tv-pen-wait">${loserObj?.isBot ? `🤖 ${esc(pen.playerName)} 正在颤抖举杯…` : `⏳ 等待 ${esc(pen.playerName)} 举杯…`}</p>`}
        </div>
      `;
    } else if (room.phase === 'round_end' && room.penalty) {
      const pen = room.penalty;
      centerHtml = `
        <div class="tv-center-roundend ${pen.hitDrop ? 'is-hit' : 'is-safe'}">
          <div class="tv-re-ico">${pen.hitDrop ? '🤢' : '😮‍💨'}</div>
          <strong>${pen.hitDrop
            ? `${esc(pen.playerName)} 喝中超咸黑甘草糖水，当场出局！`
            : `呼！${esc(pen.playerName)} 抽到「${esc(pen.drinkName)}」躲过一劫！`}</strong>
          <button type="button" class="outline-btn tv-step-btn" data-tv-next>立刻开始下一轮 →</button>
        </div>
      `;
    }

    const latestLog = room.log?.[room.log.length - 1]?.text || '';

    // Selection preview copy on play button
    const selList = [...selectedIndices].filter(i => i >= 0 && i < room.myHand.length);
    const hasBluffInSel = selList.some(i => {
      const c = room.myHand[i];
      return c !== room.targetCard && c !== 'crown';
    });
    const playBtnLabel = selList.length
      ? `暗扣出 ${selList.length} 张「${target.short}」${hasBluffInSel ? ' · 吹牛' : ' · 全真'}`
      : `选 1–${TAVERN_MAX_PLAY} 张牌打出`;

    return `
      ${oppHtml}
      <div class="tv-table-felt">
        <div class="tv-table-head">
          <span class="tv-round-tag">第 ${room.round} 轮 · 桌底 ${room.tableCount} 张</span>
          <span class="tv-target-pill suit-${target.id}">
            <span>目标牌</span>
            ${suitSvg(target.id, 'tv-mini-svg')}
            <strong>${esc(target.name)}</strong>
          </span>
        </div>
        ${centerHtml}
        ${latestLog ? `<div class="tv-table-log">${esc(latestLog)}</div>` : ''}
      </div>

      ${room.isSeated ? `
        <div class="tv-taunt-strip" role="group" aria-label="快捷牌桌弹幕">
          ${TAVERN_TAUNTS.map(t => `<button type="button" class="tv-taunt-chip" data-tv-emote="${esc(t.id)}">${esc(t.text)}</button>`).join('')}
        </div>
      ` : `<div class="tv-spectator-note">👀 正在观战（房间 ${esc(room.code)}），本局结束后可一键加入下一局</div>`}

      ${me ? `
        <div class="tv-my-dock ${room.isMyTurn ? 'is-my-turn' : ''} ${!me.alive ? 'is-out' : ''}">
          ${me.emote ? `<div class="tv-my-bubble">${esc(me.emote.text)}</div>` : ''}
          <div class="tv-my-head">
            <span>${esc(me.avatar)} <b>${esc(me.name)}</b>（我）${!me.alive ? ' · 🤢 已出局观战' : ''}</span>
            <span class="tv-my-cups-wrap"><em>黑甘草轮盘</em> ${renderCupDots(me.pulled, me.chambers, me.alive)} <b>${me.pulled}/6</b></span>
          </div>
          ${me.alive ? `
            <div class="tv-hand-fan">
              ${room.myHand.length
                ? room.myHand.map((cid, idx) => renderCardHtml(cid, {
                    idx,
                    selected: selectedIndices.has(idx),
                    matchTarget: cid === room.targetCard || cid === 'crown',
                  })).join('')
                : '<p class="tv-hand-empty">手牌已出完，等待本轮结算…</p>'}
            </div>
            <div class="tv-action-row">
              <button type="button" class="tv-liar-btn ${room.mustCallLiar ? 'is-pulse' : ''}" data-tv-liar ${!room.canCallLiar || busyAction ? 'disabled' : ''}>🚨 掀桌质疑！LIAR!</button>
              <button type="button" class="primary-btn tv-play-btn" data-tv-play ${!room.canPlayCards || selList.length === 0 || busyAction ? 'disabled' : ''}>${esc(playBtnLabel)}</button>
            </div>
          ` : ''}
        </div>
      ` : ''}
    `;
  }

  function renderFinished() {
    const winner = room.players.find(p => p.id === room.winnerId) || room.players.find(p => p.alive);
    const ordered = [...room.players].sort((a, b) => Number(b.alive) - Number(a.alive) || (b.stats?.caught || 0) - (a.stats?.caught || 0));
    return `
      <div class="tv-win-hero">
        <div class="tv-win-stamp">运河赌神</div>
        <span class="tv-win-kicker">房间 ${esc(room.code)} · 激战 ${room.round} 轮</span>
        <h3>👑 ${esc(winner?.name || '本桌赢家')} 活到最后！</h3>
        <p>${winner?.isMe ? '全场被你骗得团团转，这把太 Lekker 了！' : '不服气？原班人马点下方直接开下一把！'}</p>
      </div>

      <div class="tv-standings">
        ${ordered.map((p, i) => `
          <div class="tv-rank-row ${p.alive ? 'is-win' : ''}">
            <span class="tv-rank-num">${i + 1}</span>
            <span class="tv-rank-ava">${esc(p.avatar)}</span>
            <div class="tv-rank-info">
              <strong>${esc(p.name)}${p.isMe ? '（我）' : ''} ${p.wins ? `<em>${p.wins}胜</em>` : ''}</strong>
              <span>吹牛成功 ${p.stats?.bluffs || 0} · 抓包 ${p.stats?.caught || 0} · 喝 ${p.pulled}/6 杯</span>
            </div>
            <span class="tv-rank-tag ${p.alive ? 'win' : 'out'}">${p.alive ? '赌神' : '喝黑甘草'}</span>
          </div>
        `).join('')}
      </div>

      <div class="tv-finish-primary">
        ${room.isSeated
          ? `<button type="button" class="primary-btn tv-big-btn" data-tv-rematch ${busyAction ? 'disabled' : ''}>🔄 原班人马再来一局！</button>`
          : `<button type="button" class="primary-btn tv-big-btn" data-tv-join-code="${esc(room.code)}" ${busyAction ? 'disabled' : ''}>🚀 加入本房开下一局！</button>`}
      </div>
      <div class="tv-finish-share">
        <button type="button" class="outline-btn" data-tv-poster="result">📸 生成战报海报发群</button>
        <button type="button" class="outline-btn" data-tv-copy-result>📋 复制战报发群</button>
      </div>
      <div class="tv-lobby-foot">
        <button type="button" class="text-btn" data-tv-back-home>← 换个新房间</button>
        <button type="button" class="text-btn" data-tv-leave>退出酒馆</button>
      </div>
    `;
  }

  function render() {
    let body = '';
    let subTag = '2–4 人实时吹牛牌';
    if (!room) {
      body = renderHome();
    } else if (room.phase === 'lobby') {
      subTag = `大厅 · ${room.code}`;
      body = renderLobby();
    } else if (room.phase === 'finished') {
      subTag = `结算 · ${room.code}`;
      body = renderFinished();
    } else {
      subTag = `房间 ${room.code}`;
      body = renderTable();
    }

    const nextKey = room ? `${room.code}:${room.phase}` : 'home';
    const viewChanged = nextKey !== lastRenderKey;
    lastRenderKey = nextKey;

    dialog.innerHTML = `
      <div class="tv-top-bar">
        <div class="tv-top-left">
          <h2 id="tvHeading">运河骗子酒馆</h2>
          <span class="tv-top-pill">${esc(subTag)}</span>
        </div>
        <button type="button" class="modal-x tv-close-btn" data-tv-close aria-label="关闭运河骗子酒馆">✕</button>
      </div>
      <div class="tv-body">${body}</div>
    `;
    if (viewChanged) dialog.scrollTop = 0;
  }

  async function runAction(fn) {
    if (busyAction) return;
    busyAction = true;
    try {
      await fn();
    } catch (err) {
      hooks.toast?.(err?.message || '操作失败，请重试');
    } finally {
      busyAction = false;
      if (openState) render();
    }
  }

  dialog.addEventListener('click', async e => {
    if (e.target.closest('[data-tv-close]')) { close(); return; }

    if (e.target.closest('[data-tv-create]')) {
      await runAction(async () => {
        const name = currentNick();
        const res = await tavernApi('tavernCreate', { body: { pid, name } });
        hooks.onTavernCreate?.();
        pendingInviteCode = '';
        pendingInvitePreview = null;
        syncUrlRoom(res.room.code);
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-quick-ai]')) {
      await runAction(async () => {
        const name = currentNick();
        const created = await tavernApi('tavernCreate', { body: { pid, name } });
        const code = created.room.code;
        await tavernApi('tavernAddBot', { body: { code, pid } });
        await tavernApi('tavernAddBot', { body: { code, pid } });
        const started = await tavernApi('tavernStart', { body: { code, pid } });
        hooks.onTavernStart?.();
        pendingInviteCode = '';
        pendingInvitePreview = null;
        syncUrlRoom(code);
        applyRoomUpdate(started.room);
      });
      return;
    }

    const joinCodeBtn = e.target.closest('[data-tv-join-code]');
    if (joinCodeBtn) {
      const code = sanitizeRoomCode(joinCodeBtn.dataset.tvJoinCode);
      await runAction(async () => {
        const name = currentNick();
        const res = await tavernApi('tavernJoin', { body: { code, pid, name } });
        pendingInviteCode = '';
        pendingInvitePreview = null;
        syncUrlRoom(res.room.code);
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-join-input]')) {
      const inp = dialog.querySelector('#tvJoinCodeInput');
      const code = sanitizeRoomCode(inp?.value || '');
      if (code.length < 4) { hooks.toast?.('请输入 4 位房间号'); inp?.focus(); return; }
      await runAction(async () => {
        const name = currentNick();
        const res = await tavernApi('tavernJoin', { body: { code, pid, name } });
        syncUrlRoom(res.room.code);
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-clear-invite]')) {
      pendingInviteCode = '';
      pendingInvitePreview = null;
      syncUrlRoom('');
      render();
      return;
    }

    if (e.target.closest('[data-tv-copy-code]') && room) {
      hooks.onCopyText?.(room.code, `房间号 ${room.code} 已复制`);
      return;
    }

    if (e.target.closest('[data-tv-copy-invite]') && room) {
      const host = room.players.find(p => p.isHost) || room.players[0];
      const copy = tavernInviteCopy({ code: room.code, hostName: host?.name, playerCount: room.players.length });
      hooks.onCopyText?.(copy, '开房邀请已复制，发进微信群拉好友入座！');
      return;
    }

    if (e.target.closest('[data-tv-copy-result]') && room) {
      const winner = room.players.find(p => p.id === room.winnerId) || room.players.find(p => p.alive);
      const copy = tavernResultCopy({ code: room.code, winnerName: winner?.name, round: room.round, players: room.players });
      hooks.onCopyText?.(copy, '酒馆战报已复制，发群里拉下一局！');
      return;
    }

    const posterBtn = e.target.closest('[data-tv-poster]');
    if (posterBtn && room) {
      const mode = posterBtn.dataset.tvPoster === 'result' ? 'result' : 'invite';
      const host = room.players.find(p => p.isHost) || room.players[0];
      const winner = room.players.find(p => p.id === room.winnerId) || room.players.find(p => p.alive);
      const shareCopy = mode === 'result'
        ? tavernResultCopy({ code: room.code, winnerName: winner?.name, round: room.round, players: room.players })
        : tavernInviteCopy({ code: room.code, hostName: host?.name, playerCount: room.players.length });
      hooks.onShareTavernPoster?.({
        mode,
        code: room.code,
        hostName: host?.name || '房主',
        winnerName: winner?.name || '',
        round: room.round || 1,
        players: room.players,
        shareCopy,
      });
      return;
    }

    if (e.target.closest('[data-tv-add-bot]') && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernAddBot', { body: { code: room.code, pid } });
        applyRoomUpdate(res.room);
      });
      return;
    }

    const remBot = e.target.closest('[data-tv-remove-bot]');
    if (remBot && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernRemoveBot', { body: { code: room.code, pid, botId: remBot.dataset.tvRemoveBot } });
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-start]') && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernStart', { body: { code: room.code, pid } });
        hooks.onTavernStart?.();
        applyRoomUpdate(res.room);
      });
      return;
    }

    const cardBtn = e.target.closest('[data-tv-card-idx]');
    if (cardBtn && room?.canPlayCards) {
      const idx = Number(cardBtn.dataset.tvCardIdx);
      if (selectedIndices.has(idx)) {
        selectedIndices.delete(idx);
      } else {
        if (selectedIndices.size >= TAVERN_MAX_PLAY) {
          hooks.toast?.(`每次最多暗扣出 ${TAVERN_MAX_PLAY} 张牌`);
          return;
        }
        selectedIndices.add(idx);
      }
      render();
      return;
    }

    if (e.target.closest('[data-tv-play]') && room) {
      const indices = [...selectedIndices];
      if (!indices.length) return;
      await runAction(async () => {
        const res = await tavernApi('tavernPlay', { body: { code: room.code, pid, indices } });
        selectedIndices.clear();
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-liar]') && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernCallLiar', { body: { code: room.code, pid } });
        selectedIndices.clear();
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-drink]') && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernDrink', { body: { code: room.code, pid } });
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-next]') && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernNext', { body: { code: room.code, pid } });
        applyRoomUpdate(res.room);
      });
      return;
    }

    const emoteBtn = e.target.closest('[data-tv-emote]');
    if (emoteBtn && room) {
      tavernApi('tavernEmote', { body: { code: room.code, pid, emoteId: emoteBtn.dataset.tvEmote } })
        .then(res => { if (res.room) applyRoomUpdate(res.room); })
        .catch(() => {});
      return;
    }

    if (e.target.closest('[data-tv-rematch]') && room) {
      await runAction(async () => {
        const res = await tavernApi('tavernRematch', { body: { code: room.code, pid } });
        hooks.onTavernStart?.();
        applyRoomUpdate(res.room);
      });
      return;
    }

    if (e.target.closest('[data-tv-toggle-rules]')) {
      rulesOpen = !rulesOpen;
      render();
      return;
    }

    if (e.target.closest('[data-tv-back-home]')) {
      stopPolling();
      room = null;
      rememberRoom('');
      syncUrlRoom('');
      render();
      return;
    }

    if (e.target.closest('[data-tv-leave]') && room) {
      const leavingCode = room.code;
      stopPolling();
      room = null;
      rememberRoom('');
      syncUrlRoom('');
      render();
      tavernApi('tavernLeave', { body: { code: leavingCode, pid } }).catch(() => {});
      return;
    }
  });

  dialog.addEventListener('input', e => {
    if (e.target.id === 'tvNickInput') saveNickname(e.target.value, storage);
  });

  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });

  document.addEventListener('keydown', e => {
    if (openState && e.key === 'Escape') { e.preventDefault(); close(); }
  });

  async function open({ roomCode = '' } = {}) {
    openState = true;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    const clean = sanitizeRoomCode(roomCode);
    let resumeCode = clean;
    if (!resumeCode && !room) {
      try { resumeCode = sanitizeRoomCode(storage?.getItem?.(LAST_ROOM_KEY) || ''); } catch {}
    }

    if (resumeCode) {
      try {
        const res = await tavernApi('tavernRoom', { method: 'GET', query: { code: resumeCode, pid } });
        if (res.room?.isSeated) {
          pendingInviteCode = '';
          pendingInvitePreview = null;
          applyRoomUpdate(res.room);
          return;
        }
        if (clean && res.room) {
          // Arrived via friend's room link and not seated yet -> show 1-tap join card with live preview!
          room = null;
          pendingInviteCode = clean;
          const host = res.room.players.find(p => p.isHost) || res.room.players[0];
          pendingInvitePreview = {
            hostName: host?.name || '好友',
            playerCount: res.room.players.length,
            phase: res.room.phase,
          };
          render();
          return;
        }
      } catch {
        if (!clean) rememberRoom('');
      }
    }

    if (room) {
      render();
      startPolling();
    } else {
      pendingInviteCode = clean;
      pendingInvitePreview = null;
      render();
    }
  }

  function close() {
    if (!openState) return;
    openState = false;
    overlay.hidden = true;
    document.body.style.overflow = '';
    stopPolling();
    onStateChange();
  }

  return { open, close, isOpen: () => openState };
}
