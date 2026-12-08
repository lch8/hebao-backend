// Interactive real-life Dutch AI scenario roleplay — Ligne Claire comic theater studio.
// Features: bespoke Delftware comic stage for all 10 scenarios, AI-driven mood & SFX stickers,
// clickable real-world vocabulary hotspots, single-page dialogue, mixed Chinese-Dutch rescue,
// restrained coaching, 3-tier next-reply hints, slow/street dual audio, & 4-panel comic export.

import { DIALOG_CATEGORIES, PERSONAS, SCENARIOS, getScenarioById } from './dutch-scenarios.js';
import { renderComicStripDataUrl } from './comic-strip.js';

export const DIALOG_KEY = 'hebao_dialog_v1';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const MOOD_META = {
  friendly: { label: '微笑接待', cls: 'is-friendly' },
  curious: { label: '好奇追问', cls: 'is-curious' },
  impatient: { label: '有点着急', cls: 'is-impatient' },
  happy: { label: '满意点赞', cls: 'is-happy' },
  surprised: { label: '有点意外', cls: 'is-surprised' },
};

const ICO = {
  chevron: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  bookmark: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>',
  refresh: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5"/><path d="M20 4v4.5h-4.5"/></svg>',
  volume: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  bolt: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  mic: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
  send: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  close: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  spark: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9z"/></svg>',
  comic: '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M12 4v16M3 12h18"/></svg>',
};

export function freshDialogStore() {
  return {
    version: 1,
    level: 'a1',
    scaffold: 'starter', // 'starter' | 'keywords' | 'solo'
    lastScenarioId: SCENARIOS[0]?.id || 'ah_kassa',
    lastPersonaId: 'friendly',
    completed: {},       // { [scenarioId]: { friendly?: true, normal?: true, tough?: true, count: number, lastAt: string } }
    weakSpots: {},       // { [tag]: count }
    pocket: [],          // [{ nl, zh, scenarioTitle, addedAt }]
  };
}

export function loadDialogStore(storage) {
  const base = freshDialogStore();
  if (!storage) return base;
  try {
    const raw = JSON.parse(storage.getItem(DIALOG_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return base;
    if (['a0', 'a1', 'a2'].includes(raw.level)) base.level = raw.level;
    if (['starter', 'keywords', 'solo'].includes(raw.scaffold)) base.scaffold = raw.scaffold;
    if (typeof raw.lastScenarioId === 'string' && getScenarioById(raw.lastScenarioId)) {
      base.lastScenarioId = raw.lastScenarioId;
    }
    if (typeof raw.lastPersonaId === 'string' && Object.prototype.hasOwnProperty.call(PERSONAS, raw.lastPersonaId)) {
      base.lastPersonaId = raw.lastPersonaId;
    }
    if (raw.completed && typeof raw.completed === 'object') {
      for (const s of SCENARIOS) {
        const entry = raw.completed[s.id];
        if (entry && typeof entry === 'object') {
          base.completed[s.id] = {
            friendly: Boolean(entry.friendly),
            normal: Boolean(entry.normal),
            tough: Boolean(entry.tough),
            count: Math.max(0, Number(entry.count) || 0),
            lastAt: String(entry.lastAt || ''),
          };
        }
      }
    }
    if (raw.weakSpots && typeof raw.weakSpots === 'object') {
      for (const [k, v] of Object.entries(raw.weakSpots)) {
        const n = Number(v);
        if (typeof k === 'string' && k.trim() && Number.isFinite(n) && n > 0) {
          base.weakSpots[k.trim().slice(0, 30)] = Math.min(999, Math.floor(n));
        }
      }
    }
    if (Array.isArray(raw.pocket)) {
      base.pocket = raw.pocket
        .filter(p => p && typeof p === 'object' && typeof p.nl === 'string' && p.nl.trim())
        .slice(0, 80)
        .map(p => ({
          nl: p.nl.trim().slice(0, 240),
          zh: String(p.zh || '').trim().slice(0, 140),
          scenarioTitle: String(p.scenarioTitle || '').trim().slice(0, 60),
          addedAt: String(p.addedAt || ''),
        }));
    }
  } catch { /* ignore corrupt storage */ }
  return base;
}

export function saveDialogStore(storage, data) {
  if (!storage) return false;
  try {
    storage.setItem(DIALOG_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function addPocketPhrase(store, { nl, zh = '', scenarioTitle = '' }) {
  const cleanNl = String(nl || '').trim().slice(0, 240);
  if (!cleanNl) return false;
  if (store.pocket.some(p => p.nl.toLowerCase() === cleanNl.toLowerCase())) return false;
  store.pocket.unshift({
    nl: cleanNl,
    zh: String(zh || '').trim().slice(0, 140),
    scenarioTitle: String(scenarioTitle || '').trim().slice(0, 60),
    addedAt: new Date().toISOString().slice(0, 10),
  });
  if (store.pocket.length > 80) store.pocket.length = 80;
  return true;
}

export function recordWeakSpot(store, tag) {
  const clean = String(tag || '').trim().slice(0, 30);
  if (!clean) return;
  store.weakSpots[clean] = (store.weakSpots[clean] || 0) + 1;
}

export function recordScenarioDone(store, scenarioId, personaId = 'friendly') {
  if (!getScenarioById(scenarioId)) return;
  const p = Object.prototype.hasOwnProperty.call(PERSONAS, personaId) ? personaId : 'friendly';
  const cur = store.completed[scenarioId] || { friendly: false, normal: false, tough: false, count: 0, lastAt: '' };
  cur[p] = true;
  cur.count = (cur.count || 0) + 1;
  cur.lastAt = new Date().toISOString().slice(0, 10);
  store.completed[scenarioId] = cur;
}

export function topWeakSpots(store, limit = 3) {
  return Object.entries(store?.weakSpots || {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, count]) => ({ tag, count }));
}

export function dialogStats(store) {
  const doneIds = Object.keys(store?.completed || {}).filter(id => store.completed[id]?.count > 0);
  const toughCount = doneIds.filter(id => store.completed[id]?.tough).length;
  return {
    doneCount: doneIds.length,
    totalScenarios: SCENARIOS.length,
    toughCount,
    pocketCount: (store?.pocket || []).length,
  };
}

export function mountDutchDialog(root, storage, hooks = {}) {
  let store = loadDialogStore(storage);
  let activeCategory = 'all';
  let activeSheet = null; // null | 'scenarios' | 'pocket' | 'comic'
  let comicPreviewUrl = '';
  let comicBuilding = false;
  let stageCollapsed = false;
  let session = null;
  let speakingBtn = null;
  let recognition = null;
  let sttActive = false;
  let sttLang = 'nl-NL';

  const SpeechRec = typeof window !== 'undefined'
    ? (window.SpeechRecognition || window.webkitSpeechRecognition || null)
    : null;

  function persist() {
    saveDialogStore(storage, store);
    hooks.onChange?.();
  }

  function stopSpeech() {
    try { window.speechSynthesis?.cancel(); } catch {}
    if (speakingBtn) {
      speakingBtn.classList.remove('is-speaking');
      speakingBtn = null;
    }
  }

  function stopStt() {
    sttActive = false;
    try { recognition?.stop(); } catch {}
    recognition = null;
    const btn = root.querySelector('[data-dlg-action="stt"]');
    if (btn) btn.classList.remove('is-recording');
  }

  function pauseMedia() {
    stopSpeech();
    stopStt();
  }

  function speakDutch(text, { street = false, btn = null } = {}) {
    if (!text) return;
    stopSpeech();
    if (!('speechSynthesis' in window)) {
      hooks.toast?.('当前浏览器暂不支持荷语语音合成，可直接看文字与谐音练习');
      return;
    }
    try {
      const voices = window.speechSynthesis.getVoices();
      const nlVoice = voices.find(v => v.lang === 'nl-NL') || voices.find(v => v.lang?.toLowerCase().startsWith('nl')) || null;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'nl-NL';
      if (nlVoice) u.voice = nlVoice;
      u.rate = street ? 1.04 : 0.78;
      u.pitch = 1.0;
      if (btn) {
        speakingBtn = btn;
        btn.classList.add('is-speaking');
      }
      u.onend = u.onerror = () => {
        if (speakingBtn === btn) {
          btn?.classList.remove('is-speaking');
          speakingBtn = null;
        }
      };
      window.speechSynthesis.speak(u);
    } catch {
      hooks.toast?.('语音播放失败，请稍后重试');
    }
  }

  function startScenario(scenarioId, personaId = store.lastPersonaId || 'friendly', { persistChoice = true } = {}) {
    const scenario = getScenarioById(scenarioId) || SCENARIOS[0];
    if (!scenario) return;
    pauseMedia();
    const pid = Object.prototype.hasOwnProperty.call(PERSONAS, personaId) ? personaId : 'friendly';
    const open = scenario.openings[pid] || scenario.openings.friendly;
    activeSheet = null;
    comicPreviewUrl = '';
    session = {
      scenario,
      personaId: pid,
      completedGoals: [],
      turns: [
        {
          id: 'open-0',
          role: 'npc',
          nl: open.nl,
          spokenNl: open.spokenNl,
          zh: open.zh,
          npcMood: pid === 'tough' ? 'impatient' : 'friendly',
          comicSfx: scenario.comic?.openSfx || 'HOI!',
          showStreet: false,
          showZh: store.level === 'a0',
        },
      ],
      hints: scenario.initialHints,
      openHintIdx: null,
      activeSpotIdx: null,
      soloPeek: false,
      draft: '',
      sending: false,
      error: '',
      done: false,
      closingSummary: null,
      sessionCorrections: [],
    };
    if (persistChoice && (store.lastScenarioId !== scenario.id || store.lastPersonaId !== pid)) {
      store.lastScenarioId = scenario.id;
      store.lastPersonaId = pid;
      persist();
    }
    render();
    scrollChatBottom();
  }

  function fitInput() {
    const input = root.querySelector('#dlgInput');
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(Math.max(input.scrollHeight, 34), 112)}px`;
  }

  async function openComicStrip() {
    if (!session || comicBuilding) return;
    comicBuilding = true;
    activeSheet = 'comic';
    comicPreviewUrl = '';
    render();
    try {
      comicPreviewUrl = await renderComicStripDataUrl(session);
    } catch {
      hooks.toast?.('生成四格漫画失败，请重试');
      activeSheet = null;
    } finally {
      comicBuilding = false;
      render();
    }
  }

  async function sendMessage(overrideText = null) {
    if (!session || session.sending) return;
    const input = root.querySelector('#dlgInput');
    const text = String(overrideText ?? input?.value ?? session.draft ?? '').trim();
    if (!text) {
      hooks.toast?.('先说一句或写一句话，不会的词可直接夹杂中文');
      input?.focus();
      return;
    }

    session.draft = text;
    if (hooks.isSignedIn && !hooks.isSignedIn() && hooks.requireAuth) {
      hooks.requireAuth(() => sendMessage(text));
      return;
    }

    stopStt();
    stopSpeech();

    const history = session.turns.map(t => ({
      role: t.role,
      text: t.role === 'user' ? (t.understoodUserNl || t.text) : t.nl,
    }));

    const userMsgId = `u-${Date.now()}`;
    session.turns.push({
      id: userMsgId,
      role: 'user',
      text,
      pending: true,
    });
    session.draft = '';
    session.sending = true;
    session.error = '';
    session.openHintIdx = null;
    session.activeSpotIdx = null;
    session.soloPeek = false;
    render();
    scrollChatBottom();

    try {
      const turn = await hooks.roleplayTurn?.({
        scenarioId: session.scenario.id,
        persona: session.personaId,
        level: store.level,
        history,
        userMessage: text,
        completedGoals: session.completedGoals,
        weakSpots: topWeakSpots(store, 3).map(w => w.tag),
      });
      if (!turn) {
        session.turns.pop();
        session.draft = text;
        session.sending = false;
        render();
        return;
      }

      const userTurn = session.turns.find(t => t.id === userMsgId);
      if (userTurn) {
        userTurn.pending = false;
        userTurn.understoodUserNl = turn.understoodUserNl || '';
        userTurn.wasMixedChinese = Boolean(turn.wasMixedChinese);
        userTurn.coaching = turn.coaching || { needed: false, severity: 'none' };
        userTurn.coachingOpen = turn.coaching?.severity === 'fix';
        userTurn.nativeUpgrade = turn.nativeUpgrade || null;
        userTurn.upgradeOpen = false;
      }

      if (turn.coaching?.needed) {
        session.sessionCorrections.push({
          original: turn.coaching.original || text,
          better: turn.coaching.better,
          reasonZh: turn.coaching.reasonZh,
          weakSpotTag: turn.coaching.weakSpotTag,
        });
        if (turn.coaching.weakSpotTag) recordWeakSpot(store, turn.coaching.weakSpotTag);
      }

      session.completedGoals = turn.completedGoalIds || session.completedGoals;
      session.turns.push({
        id: `n-${Date.now()}`,
        role: 'npc',
        nl: turn.npcReply.nl,
        spokenNl: turn.npcReply.spokenNl,
        zh: turn.npcReply.zh,
        npcMood: turn.npcMood || (turn.allGoalsDone ? 'happy' : 'friendly'),
        comicSfx: turn.comicSfx || (turn.allGoalsDone ? 'TOP!' : ''),
        showStreet: false,
        showZh: store.level === 'a0',
        newlyGoals: turn.newlyCompletedGoalIds || [],
      });
      session.hints = Array.isArray(turn.nextHints) ? turn.nextHints : [];

      if (turn.allGoalsDone) {
        session.done = true;
        session.closingSummary = turn.closingSummary;
        recordScenarioDone(store, session.scenario.id, session.personaId);
      }

      persist();
      session.sending = false;
      render();
      scrollChatBottom();
    } catch (err) {
      session.turns.pop();
      session.draft = text;
      session.sending = false;
      session.error = err?.message || 'AI 对话暂时不可用，请重试';
      render();
    }
  }

  function scrollChatBottom() {
    const stream = root.querySelector('#dlgStream');
    if (stream) {
      stream.scrollTop = stream.scrollHeight;
      requestAnimationFrame(() => {
        const s2 = root.querySelector('#dlgStream');
        if (s2) s2.scrollTop = s2.scrollHeight;
      });
    }
  }

  function renderComicStage(activeNpc, isSaved) {
    const s = session.scenario;
    const comic = s.comic || { image: '', openSfx: 'HOI!', hotspots: [] };
    const moodKey = activeNpc?.npcMood || 'friendly';
    const mood = MOOD_META[moodKey] || MOOD_META.friendly;
    const sfx = activeNpc?.comicSfx || '';
    const spots = Array.isArray(comic.hotspots) ? comic.hotspots : [];
    const openSpot = (session.activeSpotIdx !== null && spots[session.activeSpotIdx]) ? spots[session.activeSpotIdx] : null;
    const diffStreet = Boolean(activeNpc?.spokenNl && activeNpc.spokenNl !== activeNpc.nl);
    const saved = activeNpc ? isSaved(activeNpc.showStreet && diffStreet ? activeNpc.spokenNl : activeNpc.nl) : false;

    if (stageCollapsed) {
      return `
        <div class="dlg-stage-mini">
          <div class="dlg-stage-mini-left">
            ${comic.image ? `<img src="${esc(comic.image)}" alt="" />` : ''}
            <span lang="nl">${esc(activeNpc?.nl || '')}</span>
          </div>
          <div class="dlg-stage-mini-right">
            ${activeNpc ? `<button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(activeNpc.nl)}" data-dlg-street="0">${ICO.volume}</button>` : ''}
            <button type="button" class="dlg-ghost-btn is-active" data-dlg-action="toggle-stage">展开漫画 ▾</button>
          </div>
        </div>
      `;
    }

    return `
      <section class="dlg-comic-stage ${mood.cls}" aria-label="情景漫画舞台">
        <div class="dlg-comic-frame">
          <div class="dlg-comic-art">
            ${comic.image ? `<img class="dlg-comic-img" src="${esc(comic.image)}" alt="${esc(s.title)}情景漫画" />` : ''}
            <div class="dlg-comic-vignette" aria-hidden="true"></div>

            ${sfx ? `<span class="dlg-comic-sfx ${mood.cls}">${esc(sfx)}</span>` : ''}
            ${!openSpot ? `<span class="dlg-mood-badge ${mood.cls}">${esc(s.npcName.split('（')[0])} · ${esc(mood.label)}</span>` : ''}

            <button type="button" class="dlg-stage-fold" data-dlg-action="toggle-stage" title="收起漫画留出更多聊天区">收起 ▴</button>

            ${spots.map((sp, idx) => `
              <button
                type="button"
                class="dlg-hotspot ${session.activeSpotIdx === idx ? 'is-open' : ''}"
                style="left:${sp.x}%;top:${sp.y}%"
                data-dlg-spot="${idx}"
                aria-label="查看实景词：${esc(sp.nl)}（${esc(sp.zh)}）"
                title="${esc(sp.nl)} · ${esc(sp.zh)}"
              ><span></span></button>
            `).join('')}

            ${openSpot ? `
              <div class="dlg-spot-pop" role="status">
                <div class="dlg-spot-pop-copy">
                  <strong lang="nl">${esc(openSpot.nl)}</strong>
                  <span>${openSpot.phon ? `[${esc(openSpot.phon)}] · ` : ''}${esc(openSpot.zh)}</span>
                </div>
                <div class="dlg-spot-pop-btns">
                  <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(openSpot.nl)}" data-dlg-street="0">${ICO.volume}</button>
                  <button type="button" class="dlg-fill-btn" data-dlg-insert-kw="${esc(openSpot.nl)}">填入</button>
                  <button type="button" class="dlg-ghost-btn" data-dlg-action="close-spot" aria-label="关闭">×</button>
                </div>
              </div>
            ` : ''}
          </div>

          <div class="dlg-comic-bubble ${session.sending ? 'is-thinking' : ''}">
            ${session.sending ? `
              <div class="dlg-bubble-thinking" aria-label="对方正在回应">
                <span></span><span></span><span></span>
                <em>${esc(s.npcName.split('（')[0])} 正在组织回复…</em>
              </div>
            ` : activeNpc ? `
              <p class="dlg-stage-nl" lang="nl">${esc(activeNpc.nl)}</p>
              ${activeNpc.showStreet && diffStreet ? `<p class="dlg-street-text" lang="nl"><span>街头连读</span>${esc(activeNpc.spokenNl)}</p>` : ''}
              ${activeNpc.showZh ? `<p class="dlg-stage-zh">${esc(activeNpc.zh)}</p>` : ''}
              <div class="dlg-stage-actions">
                <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(activeNpc.nl)}" data-dlg-street="0">${ICO.volume}慢读</button>
                <button type="button" class="dlg-ghost-btn ${activeNpc.showStreet ? 'is-gold' : ''}" data-dlg-speak-street="${activeNpc.id}">${ICO.bolt}街头</button>
                <button type="button" class="dlg-ghost-btn ${activeNpc.showZh ? 'is-active' : ''}" data-dlg-toggle-zh="${activeNpc.id}">${activeNpc.showZh ? '藏译' : '译文'}</button>
                <button type="button" class="dlg-ghost-btn ${saved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(activeNpc.showStreet && diffStreet ? activeNpc.spokenNl : activeNpc.nl)}" data-dlg-save-zh="${esc(activeNpc.zh)}">${saved ? '★ 已存' : '☆ 收藏'}</button>
              </div>
            ` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function renderScenarioSheet() {
    const stats = dialogStats(store);
    const weak = topWeakSpots(store, 3);
    const filtered = activeCategory === 'all'
      ? SCENARIOS
      : SCENARIOS.filter(s => s.category === activeCategory);
    const levelBtns = [
      { id: 'a0', label: 'A0 零基础' },
      { id: 'a1', label: 'A1 日常' },
      { id: 'a2', label: 'A2 进阶' },
    ];

    return `
      <div class="dlg-sheet-mask" role="dialog" aria-modal="true" aria-label="切换对话情景">
        <div class="dlg-sheet">
          <div class="dlg-sheet-head">
            <div>
              <h3>选择漫画情景</h3>
              <span>已通关 ${stats.doneCount}/${stats.totalScenarios} · 点选章节立刻开聊</span>
            </div>
            <button type="button" class="dlg-icon-btn" data-dlg-action="close-sheet" aria-label="关闭">${ICO.close}</button>
          </div>

          <div class="dlg-sheet-controls">
            <div class="dlg-seg" role="group" aria-label="目标水平">
              ${levelBtns.map(b => `<button type="button" class="${store.level === b.id ? 'active' : ''}" data-dlg-level="${b.id}" aria-pressed="${store.level === b.id}">${b.label}</button>`).join('')}
            </div>
            <div class="dlg-cat-pills" role="tablist" aria-label="场景分类">
              ${DIALOG_CATEGORIES.map(c => `<button type="button" role="tab" class="${activeCategory === c.id ? 'active' : ''}" aria-selected="${activeCategory === c.id}" data-dlg-cat="${c.id}">${esc(c.label)}</button>`).join('')}
            </div>
          </div>

          <div class="dlg-scene-list">
            ${filtered.map(s => {
              const isCur = session?.scenario?.id === s.id;
              const rec = store.completed[s.id];
              const doneBadge = rec?.tough ? '✓ 硬核' : rec?.normal ? '✓ 本地人' : rec?.friendly ? '✓ 已通' : '';
              return `
                <button type="button" class="dlg-scene-row ${isCur ? 'is-current' : ''} ${doneBadge ? 'is-done' : ''}" data-dlg-start="${s.id}">
                  ${s.comic?.image ? `<img class="dlg-scene-thumb" src="${esc(s.comic.image)}" alt="" loading="lazy" />` : ''}
                  <div class="dlg-scene-row-main">
                    <div class="dlg-scene-row-top">
                      <span class="dlg-level-tag">${esc(s.level)}</span>
                      <strong>${esc(s.title)}</strong>
                    </div>
                    <span class="dlg-scene-row-sub">${esc(s.npcName)} · ${esc(s.subtitle)}</span>
                  </div>
                  <div class="dlg-scene-row-end">
                    ${isCur ? '<span class="dlg-cur-pill">当前</span>' : doneBadge ? `<span class="dlg-done-pill">${doneBadge}</span>` : '<span class="dlg-go-arrow" aria-hidden="true">→</span>'}
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          ${weak.length ? `
            <div class="dlg-sheet-weak">
              <span>薄弱点雷达（AI 将自动复练）</span>
              <div class="dlg-weak-tags">${weak.map(w => `<span>${esc(w.tag)} <b>×${w.count}</b></span>`).join('')}</div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderPocketSheet() {
    return `
      <div class="dlg-sheet-mask" role="dialog" aria-modal="true" aria-label="我的荷语口袋句">
        <div class="dlg-sheet">
          <div class="dlg-sheet-head">
            <div>
              <h3>口袋句本（${store.pocket.length}）</h3>
              <span>对话中收藏的地道表达，出门前随时回听</span>
            </div>
            <button type="button" class="dlg-icon-btn" data-dlg-action="close-sheet" aria-label="关闭">${ICO.close}</button>
          </div>

          <div class="dlg-pocket-body">
            ${!store.pocket.length
              ? '<p class="dlg-pocket-empty">还没有收藏句子。点漫画气泡下方的「☆ 收藏」，就会存到这里方便随时听读。</p>'
              : store.pocket.map((p, idx) => `
                <div class="dlg-pocket-item">
                  <div class="dlg-pocket-copy">
                    <strong lang="nl">${esc(p.nl)}</strong>
                    <span>${esc(p.zh)}${p.scenarioTitle ? ` · ${esc(p.scenarioTitle)}` : ''}</span>
                  </div>
                  <div class="dlg-pocket-btns">
                    <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(p.nl)}" data-dlg-street="0">${ICO.volume}慢读</button>
                    <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(p.nl)}" data-dlg-street="1">${ICO.bolt}原速</button>
                    <button type="button" class="dlg-ghost-btn danger" data-dlg-del-pocket="${idx}" aria-label="移除">×</button>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderComicSheet() {
    const fname = `荷包-荷语四格漫画-${session?.scenario?.id || 'dialog'}.jpg`;
    return `
      <div class="dlg-sheet-mask" role="dialog" aria-modal="true" aria-label="我的荷语四格漫画">
        <div class="dlg-sheet is-comic-sheet">
          <div class="dlg-sheet-head">
            <div>
              <h3>我的荷语实景四格漫画</h3>
              <span>3:4 高清画幅 · 可直接保存发小红书或朋友圈打卡</span>
            </div>
            <button type="button" class="dlg-icon-btn" data-dlg-action="close-sheet" aria-label="关闭">${ICO.close}</button>
          </div>

          <div class="dlg-comic-preview-body">
            ${comicBuilding || !comicPreviewUrl
              ? '<p class="dlg-pocket-empty">正在把本场对话排成四格漫画…</p>'
              : `<img class="dlg-comic-preview-img" src="${comicPreviewUrl}" alt="荷语实景四格漫画预览" />`}
          </div>

          ${comicPreviewUrl ? `
            <div class="dlg-comic-preview-foot">
              <a class="primary-btn" href="${comicPreviewUrl}" download="${esc(fname)}">保存四格漫画 (3:4)</a>
              <button type="button" class="outline-btn" data-dlg-action="close-sheet">继续练习</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderSummaryCard() {
    const s = session.scenario;
    const summary = session.closingSummary || {
      headlineZh: `漂亮！你已经完成「${s.title}」的实战对话演练！`,
      takeaways: [],
    };
    const nextScenario = SCENARIOS[(SCENARIOS.indexOf(s) + 1) % SCENARIOS.length];
    const takeaways = summary.takeaways?.length
      ? summary.takeaways
      : session.turns
          .filter(t => t.role === 'user' && (t.nativeUpgrade?.nl || t.understoodUserNl))
          .slice(0, 3)
          .map(t => ({ nl: t.nativeUpgrade?.nl || t.understoodUserNl, zh: t.nativeUpgrade?.noteZh || t.text }));

    return `
      <section class="dlg-summary-card">
        <div class="dlg-summary-head">
          <span class="dlg-done-pill">✓ 本场漫画通关</span>
          <h3>${esc(summary.headlineZh)}</h3>
          <p>${esc(PERSONAS[session.personaId]?.label || '')} · 达成 ${session.completedGoals.length}/${s.goals.length} 个目标</p>
        </div>

        ${takeaways.length ? `
          <div class="dlg-takeaways">
            <div class="dlg-takeaway-head">
              <strong>最值得带出门的荷语金句</strong>
              <button type="button" class="text-btn" data-dlg-action="save-all-takeaways">一键存入口袋 →</button>
            </div>
            ${takeaways.map(tk => `
              <div class="dlg-takeaway-row">
                <div><strong lang="nl">${esc(tk.nl)}</strong><span>${esc(tk.zh)}</span></div>
                <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(tk.nl)}" data-dlg-street="1">${ICO.volume}听读</button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="dlg-summary-review">
          ${session.sessionCorrections.length ? `
            <strong>本场仅轻柔提醒了 ${session.sessionCorrections.length} 处关键点：</strong>
            <ul>
              ${session.sessionCorrections.slice(0, 3).map(c => `<li><span lang="nl">${esc(c.better)}</span> — ${esc(c.reasonZh)}</li>`).join('')}
            </ul>
          ` : '<p>全程表达清晰自然，没有影响沟通的语法硬伤！</p>'}
        </div>

        <div class="dlg-summary-actions">
          <button type="button" class="primary-btn" data-dlg-action="make-comic">${ICO.comic}生成四格漫画</button>
          <button type="button" class="outline-btn" data-dlg-start="${nextScenario.id}" data-dlg-persona="${session.personaId}">下一话：${esc(nextScenario.title)} →</button>
          ${session.personaId !== 'tough' ? `<button type="button" class="outline-btn" data-dlg-start="${s.id}" data-dlg-persona="tough">挑战硬核版</button>` : ''}
          <button type="button" class="text-btn" data-dlg-action="restart">再演一次</button>
        </div>
      </section>
    `;
  }

  function renderDock() {
    if (session.done) {
      const nextScenario = SCENARIOS[(SCENARIOS.indexOf(session.scenario) + 1) % SCENARIOS.length];
      return `
        <div class="dlg-dock is-done-dock">
          <button type="button" class="outline-btn" data-dlg-action="make-comic">${ICO.comic}生成四格漫画</button>
          <button type="button" class="primary-btn" data-dlg-start="${nextScenario.id}" data-dlg-persona="${session.personaId}">下一话：${esc(nextScenario.title)} →</button>
        </div>
      `;
    }

    const hints = session.hints || [];
    const scf = store.scaffold;
    const activeHint = (session.openHintIdx !== null && hints[session.openHintIdx]) ? hints[session.openHintIdx] : null;
    const showHintChips = hints.length > 0 && (scf !== 'solo' || session.soloPeek);
    const signedIn = hooks.isSignedIn ? hooks.isSignedIn() : true;

    return `
      <div class="dlg-dock">
        ${hints.length ? `
          <div class="dlg-hint-bar">
            <div class="dlg-hint-chips">
              ${showHintChips
                ? hints.map((h, idx) => `<button type="button" class="dlg-intent-chip ${session.openHintIdx === idx ? 'is-open' : ''}" data-dlg-hint-idx="${idx}">${esc(h.intent)}</button>`).join('')
                : `<span class="dlg-solo-note">脱拐模式 · 先试着自己开口</span><button type="button" class="dlg-intent-chip" data-dlg-action="solo-peek">偷看提示</button>`}
            </div>
            <div class="dlg-scf-mini" role="group" aria-label="提示强度">
              <button type="button" class="${scf === 'starter' ? 'active' : ''}" data-dlg-scaffold="starter">模板</button>
              <button type="button" class="${scf === 'keywords' ? 'active' : ''}" data-dlg-scaffold="keywords">词块</button>
              <button type="button" class="${scf === 'solo' ? 'active' : ''}" data-dlg-scaffold="solo">脱拐</button>
            </div>
          </div>
        ` : ''}

        ${activeHint && showHintChips ? `
          <div class="dlg-hint-tray">
            ${scf === 'starter' && activeHint.starter ? `
              <div class="dlg-hint-tray-top">
                <p class="dlg-hint-starter" lang="nl">${esc(activeHint.starter)}</p>
                <div class="dlg-hint-tray-btns">
                  <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(activeHint.starter)}" data-dlg-street="0">${ICO.volume}听</button>
                  <button type="button" class="dlg-fill-btn" data-dlg-fill="${esc(activeHint.starter)}">填入</button>
                </div>
              </div>
            ` : ''}
            ${activeHint.keywords?.length ? `
              <div class="dlg-kw-row">
                ${activeHint.keywords.map(k => `<button type="button" class="dlg-kw-chip" data-dlg-insert-kw="${esc(k.nl)}" title="点击听发音并插入"><b>${esc(k.nl)}</b>${k.phon ? `<em>${esc(k.phon)}</em>` : ''}<span>${esc(k.zh)}</span></button>`).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${session.error ? `<p class="dlg-error" role="alert">${esc(session.error)}</p>` : ''}

        <div class="dlg-composer">
          <textarea id="dlgInput" rows="1" maxlength="420" placeholder="回复荷语，不会可写中文…" ${session.sending ? 'disabled' : ''}>${esc(session.draft)}</textarea>
          <div class="dlg-composer-actions">
            ${SpeechRec ? `
              <button type="button" class="dlg-mic-btn ${sttActive ? 'is-recording' : ''}" data-dlg-action="stt" ${session.sending ? 'disabled' : ''} aria-label="${sttActive ? '停止语音输入' : '语音输入'}" title="${sttActive ? '点击停止' : '语音输入'}">${ICO.mic}</button>
              <button type="button" class="dlg-lang-chip" data-dlg-action="toggle-stt-lang" title="切换语音识别语言">${sttLang === 'nl-NL' ? '荷' : '中荷'}</button>
            ` : ''}
            <button type="button" class="dlg-send-btn" data-dlg-action="send" ${session.sending ? 'disabled' : ''} title="${signedIn ? '发送回复 (Enter)' : '登录后发送'}">
              ${session.sending ? '<span>…</span>' : `${ICO.send}<span>${signedIn ? '发送' : '登录发送'}</span>`}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    if (!session) return;
    const prevScroll = root.querySelector('#dlgStream')?.scrollTop ?? null;
    const s = session.scenario;
    const doneCount = session.completedGoals.length;
    const totalGoals = s.goals.length;
    const userTurnCount = session.turns.filter(t => t.role === 'user').length;
    const isSaved = nl => store.pocket.some(p => p.nl.toLowerCase() === String(nl || '').trim().toLowerCase());
    const levelLabel = store.level.toUpperCase();

    // Latest NPC turn lives in the Comic Stage speech bubble; all prior turns + all user turns flow in the stream below.
    const activeNpc = [...session.turns].reverse().find(t => t.role === 'npc') || null;
    const streamTurns = session.turns.filter(t => t !== activeNpc);

    root.innerHTML = `
      <div class="dlg-app">
        <header class="dlg-header">
          <button type="button" class="dlg-scene-trigger" data-dlg-action="open-scenarios" aria-haspopup="dialog" aria-expanded="${activeSheet === 'scenarios'}">
            <span class="dlg-scene-trigger-title">
              <strong>${esc(s.title)}</strong>
              ${ICO.chevron}
            </span>
            <span class="dlg-scene-trigger-meta">${esc(s.npcName)} · ${levelLabel}<span class="dlg-hide-xs"> · 点击切换漫画章节</span></span>
          </button>

          <div class="dlg-header-right">
            <select class="dlg-persona-select" id="dlgPersonaSelect" aria-label="NPC 性格难度">
              ${Object.values(PERSONAS).map(p => `<option value="${p.id}" ${p.id === session.personaId ? 'selected' : ''}>${p.label}</option>`).join('')}
            </select>
            ${userTurnCount >= 1 ? `<button type="button" class="dlg-icon-btn" data-dlg-action="make-comic" aria-label="生成四格漫画" title="把本场对话生成四格漫画">${ICO.comic}</button>` : ''}
            <button type="button" class="dlg-pill-btn ${activeSheet === 'pocket' ? 'is-active' : ''}" data-dlg-action="open-pocket" aria-label="打开口袋句本" title="我的口袋句本">
              ${ICO.bookmark}<span>${store.pocket.length}</span>
            </button>
            <button type="button" class="dlg-icon-btn" data-dlg-action="restart" aria-label="重新开始本场" title="重新开始本场">${ICO.refresh}</button>
          </div>
        </header>

        <div class="dlg-goals-rail" aria-label="本场办事目标">
          <span class="dlg-goals-count ${doneCount >= totalGoals ? 'is-complete' : ''}">目标 ${doneCount}/${totalGoals}</span>
          <div class="dlg-goal-chips">
            ${s.goals.map(g => {
              const ok = session.completedGoals.includes(g.id);
              return `<span class="dlg-goal-chip ${ok ? 'is-ok' : ''}"><i>${ok ? '✓' : '○'}</i>${esc(g.label)}</span>`;
            }).join('')}
          </div>
          ${userTurnCount >= 2 && !session.done ? '<button type="button" class="dlg-finish-link" data-dlg-action="finish-now">复盘 →</button>' : ''}
        </div>

        ${renderComicStage(activeNpc, isSaved)}

        <div class="dlg-stream" id="dlgStream" role="log" aria-live="polite">
          ${streamTurns.length === 0 ? `
            <div class="dlg-scene-whisper">点击画中蓝色圆点可学实景词汇，或直接回复（不会的词可夹杂中文）</div>
          ` : ''}

          ${streamTurns.map(t => {
            if (t.role === 'npc') {
              const saved = isSaved(t.nl);
              return `
                <article class="dlg-msg is-npc is-history">
                  <div class="dlg-bubble">
                    <p class="dlg-nl-text" lang="nl">${esc(t.nl)}</p>
                    ${t.showZh ? `<p class="dlg-zh-text">${esc(t.zh)}</p>` : ''}
                  </div>
                  <div class="dlg-msg-actions">
                    <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(t.nl)}" data-dlg-street="0">${ICO.volume}慢读</button>
                    <button type="button" class="dlg-ghost-btn ${t.showZh ? 'is-active' : ''}" data-dlg-toggle-zh="${t.id}">${t.showZh ? '藏译' : '译文'}</button>
                    <button type="button" class="dlg-ghost-btn ${saved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(t.nl)}" data-dlg-save-zh="${esc(t.zh)}">${saved ? '★' : '☆'}</button>
                  </div>
                </article>
              `;
            }

            const coach = t.coaching;
            const up = t.nativeUpgrade;
            const mixedSaved = t.understoodUserNl ? isSaved(t.understoodUserNl) : false;
            const upSaved = up ? isSaved(up.nl) : false;
            return `
              <article class="dlg-msg is-user">
                <div class="dlg-bubble">
                  <p class="dlg-user-text">${esc(t.text)}</p>
                  ${t.pending ? '<span class="dlg-pending-note">发送中…</span>' : ''}
                </div>

                ${t.wasMixedChinese && t.understoodUserNl ? `
                  <div class="dlg-note-card is-rescue">
                    <div class="dlg-note-head">
                      <span>旁白救场 · 自然荷语</span>
                      <div class="dlg-note-btns">
                        <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(t.understoodUserNl)}" data-dlg-street="0">${ICO.volume}跟读</button>
                        <button type="button" class="dlg-ghost-btn ${mixedSaved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(t.understoodUserNl)}" data-dlg-save-zh="${esc(t.text)}">${mixedSaved ? '★' : '☆'}</button>
                      </div>
                    </div>
                    <p lang="nl">${esc(t.understoodUserNl)}</p>
                  </div>
                ` : ''}

                ${coach?.needed && coach.severity === 'fix' ? `
                  <div class="dlg-note-card is-fix">
                    <div class="dlg-note-head">
                      <span>旁白提醒${coach.weakSpotTag ? ` · ${esc(coach.weakSpotTag)}` : ''}</span>
                      <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(coach.better)}" data-dlg-street="0">${ICO.volume}听</button>
                    </div>
                    <div class="dlg-coach-diff">
                      ${coach.original ? `<span class="dlg-diff-old" lang="nl">${esc(coach.original)}</span><i aria-hidden="true">→</i>` : ''}
                      <strong class="dlg-diff-new" lang="nl">${esc(coach.better)}</strong>
                    </div>
                    <p class="dlg-note-reason">${esc(coach.reasonZh)}</p>
                  </div>
                ` : ''}

                ${!t.pending && ((coach?.needed && coach.severity === 'tip') || up) ? `
                  <div class="dlg-quiet-badges">
                    ${coach?.needed && coach.severity === 'tip' ? `<button type="button" class="dlg-quiet-pill" data-dlg-toggle-coach="${t.id}">${t.coachingOpen ? '收起细节' : '小细节'}</button>` : ''}
                    ${up ? `<button type="button" class="dlg-quiet-pill is-gold" data-dlg-toggle-upgrade="${t.id}">${ICO.spark}${t.upgradeOpen ? '收起地道版' : '更地道说法'}</button>` : ''}
                  </div>
                ` : ''}

                ${coach?.needed && coach.severity === 'tip' && t.coachingOpen ? `
                  <div class="dlg-note-card is-tip">
                    <div class="dlg-coach-diff">
                      ${coach.original ? `<span class="dlg-diff-old" lang="nl">${esc(coach.original)}</span><i aria-hidden="true">→</i>` : ''}
                      <strong class="dlg-diff-new" lang="nl">${esc(coach.better)}</strong>
                    </div>
                    <p class="dlg-note-reason">${esc(coach.reasonZh)}</p>
                  </div>
                ` : ''}

                ${up && t.upgradeOpen ? `
                  <div class="dlg-note-card is-upgrade">
                    <div class="dlg-note-head">
                      <span>荷兰人常这么说</span>
                      <div class="dlg-note-btns">
                        <button type="button" class="dlg-ghost-btn" data-dlg-speak="${esc(up.nl)}" data-dlg-street="1">${ICO.volume}听</button>
                        <button type="button" class="dlg-ghost-btn ${upSaved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(up.nl)}" data-dlg-save-zh="${esc(up.noteZh || '地道口语升级')}">${upSaved ? '★' : '☆'}</button>
                      </div>
                    </div>
                    <p lang="nl">${esc(up.nl)}</p>
                    ${up.noteZh ? `<span class="dlg-note-reason">${esc(up.noteZh)}</span>` : ''}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}

          ${session.done ? renderSummaryCard() : ''}
        </div>

        ${renderDock()}
        ${activeSheet === 'scenarios'
          ? renderScenarioSheet()
          : activeSheet === 'pocket'
            ? renderPocketSheet()
            : activeSheet === 'comic'
              ? renderComicSheet()
              : ''}
      </div>
    `;

    const nextStream = root.querySelector('#dlgStream');
    if (nextStream && prevScroll !== null) nextStream.scrollTop = prevScroll;
    if (session.draft) fitInput();
  }

  function toggleStt() {
    if (!SpeechRec) return;
    if (sttActive) {
      stopStt();
      return;
    }
    stopSpeech();
    try {
      const rec = new SpeechRec();
      rec.lang = sttLang;
      rec.interimResults = true;
      rec.continuous = false;
      recognition = rec;
      sttActive = true;
      render();
      const baseText = session?.draft ? `${session.draft.trim()} ` : '';
      rec.onresult = event => {
        let heard = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          heard += event.results[i][0]?.transcript || '';
        }
        const combined = `${baseText}${heard}`.trim();
        if (session) session.draft = combined;
        const input = root.querySelector('#dlgInput');
        if (input) {
          input.value = combined;
          fitInput();
        }
      };
      rec.onerror = () => {
        stopStt();
        hooks.toast?.('未识别到清晰语音，可以直接打字或重试');
        render();
      };
      rec.onend = () => {
        sttActive = false;
        recognition = null;
        render();
      };
      rec.start();
    } catch {
      stopStt();
      hooks.toast?.('无法启动麦克风，请检查浏览器权限或直接打字');
    }
  }

  root.addEventListener('input', event => {
    if (event.target.id === 'dlgInput' && session) {
      session.draft = event.target.value;
      fitInput();
    }
  });

  root.addEventListener('keydown', event => {
    if (event.target.id === 'dlgInput' && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    } else if (event.key === 'Escape' && activeSheet) {
      activeSheet = null;
      render();
    }
  });

  root.addEventListener('change', event => {
    if (event.target.id === 'dlgPersonaSelect' && session) {
      startScenario(session.scenario.id, event.target.value);
    }
  });

  root.addEventListener('click', event => {
    if (event.target.classList?.contains('dlg-sheet-mask')) {
      activeSheet = null;
      render();
      return;
    }
    const btn = event.target.closest('button');
    if (!btn || btn.disabled) return;

    if (btn.dataset.dlgSpot !== undefined && session) {
      const idx = Number(btn.dataset.dlgSpot);
      const sp = session.scenario.comic?.hotspots?.[idx];
      if (sp) {
        session.activeSpotIdx = session.activeSpotIdx === idx ? null : idx;
        if (session.activeSpotIdx !== null) speakDutch(sp.nl, { street: false });
        render();
      }
      return;
    }
    if (btn.dataset.dlgLevel) {
      store.level = btn.dataset.dlgLevel;
      if (session && store.level === 'a0') {
        const lastNpc = [...session.turns].reverse().find(t => t.role === 'npc');
        if (lastNpc) lastNpc.showZh = true;
      }
      persist();
      render();
      return;
    }
    if (btn.dataset.dlgCat) {
      activeCategory = btn.dataset.dlgCat;
      render();
      return;
    }
    if (btn.dataset.dlgStart) {
      startScenario(btn.dataset.dlgStart, btn.dataset.dlgPersona || session?.personaId || store.lastPersonaId || 'friendly');
      return;
    }
    if (btn.dataset.dlgScaffold) {
      store.scaffold = btn.dataset.dlgScaffold;
      if (session) {
        session.soloPeek = false;
        if (store.scaffold === 'solo') session.openHintIdx = null;
      }
      persist();
      render();
      return;
    }
    if (btn.dataset.dlgHintIdx !== undefined && session) {
      const idx = Number(btn.dataset.dlgHintIdx);
      session.openHintIdx = session.openHintIdx === idx ? null : idx;
      render();
      return;
    }
    if (btn.dataset.dlgSpeak) {
      speakDutch(btn.dataset.dlgSpeak, { street: btn.dataset.dlgStreet === '1', btn });
      return;
    }
    if (btn.dataset.dlgSpeakStreet && session) {
      const t = session.turns.find(x => x.id === btn.dataset.dlgSpeakStreet);
      if (t) {
        const hasDiff = Boolean(t.spokenNl && t.spokenNl !== t.nl);
        if (hasDiff && !t.showStreet) {
          t.showStreet = true;
          render();
        }
        const liveBtn = root.querySelector(`[data-dlg-speak-street="${t.id}"]`);
        speakDutch(t.spokenNl || t.nl, { street: true, btn: liveBtn || btn });
      }
      return;
    }
    if (btn.dataset.dlgSaveNl) {
      const added = addPocketPhrase(store, {
        nl: btn.dataset.dlgSaveNl,
        zh: btn.dataset.dlgSaveZh || '',
        scenarioTitle: session?.scenario?.title || '',
      });
      if (added) {
        persist();
        hooks.toast?.('已收进口袋句本');
        render();
      } else {
        hooks.toast?.('这句话已经在口袋句本里啦');
      }
      return;
    }
    if (btn.dataset.dlgDelPocket !== undefined) {
      const idx = Number(btn.dataset.dlgDelPocket);
      if (Number.isInteger(idx) && idx >= 0 && idx < store.pocket.length) {
        store.pocket.splice(idx, 1);
        persist();
        render();
      }
      return;
    }
    if (btn.dataset.dlgToggleZh && session) {
      const t = session.turns.find(x => x.id === btn.dataset.dlgToggleZh);
      if (t) { t.showZh = !t.showZh; render(); }
      return;
    }
    if (btn.dataset.dlgToggleCoach && session) {
      const t = session.turns.find(x => x.id === btn.dataset.dlgToggleCoach);
      if (t) { t.coachingOpen = !t.coachingOpen; render(); }
      return;
    }
    if (btn.dataset.dlgToggleUpgrade && session) {
      const t = session.turns.find(x => x.id === btn.dataset.dlgToggleUpgrade);
      if (t) { t.upgradeOpen = !t.upgradeOpen; render(); }
      return;
    }
    if (btn.dataset.dlgFill && session) {
      session.draft = btn.dataset.dlgFill;
      session.openHintIdx = null;
      render();
      const input = root.querySelector('#dlgInput');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
      return;
    }
    if (btn.dataset.dlgInsertKw && session) {
      const kw = btn.dataset.dlgInsertKw;
      speakDutch(kw, { street: false });
      const cur = (session.draft || '').trim();
      session.draft = cur ? `${cur} ${kw}` : kw;
      session.activeSpotIdx = null;
      render();
      const input = root.querySelector('#dlgInput');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
      return;
    }

    const action = btn.dataset.dlgAction;
    if (action === 'open-scenarios') {
      activeSheet = activeSheet === 'scenarios' ? null : 'scenarios';
      render();
    } else if (action === 'open-pocket') {
      activeSheet = activeSheet === 'pocket' ? null : 'pocket';
      render();
    } else if (action === 'close-sheet') {
      activeSheet = null;
      render();
    } else if (action === 'toggle-stage') {
      stageCollapsed = !stageCollapsed;
      if (session) session.activeSpotIdx = null;
      render();
    } else if (action === 'close-spot' && session) {
      session.activeSpotIdx = null;
      render();
    } else if (action === 'make-comic') {
      openComicStrip();
    } else if (action === 'restart' && session) {
      startScenario(session.scenario.id, session.personaId, { persistChoice: false });
    } else if (action === 'send') {
      sendMessage();
    } else if (action === 'stt') {
      toggleStt();
    } else if (action === 'toggle-stt-lang') {
      sttLang = sttLang === 'nl-NL' ? 'zh-CN' : 'nl-NL';
      render();
    } else if (action === 'solo-peek' && session) {
      session.soloPeek = true;
      render();
    } else if (action === 'finish-now' && session) {
      session.done = true;
      if (session.completedGoals.length >= session.scenario.goals.length) {
        recordScenarioDone(store, session.scenario.id, session.personaId);
        persist();
      }
      render();
      scrollChatBottom();
    } else if (action === 'save-all-takeaways' && session) {
      const list = session.closingSummary?.takeaways || [];
      let added = 0;
      list.forEach(tk => {
        if (addPocketPhrase(store, { nl: tk.nl, zh: tk.zh, scenarioTitle: session.scenario.title })) added++;
      });
      persist();
      hooks.toast?.(added ? `已收藏 ${added} 句到口袋句本` : '这些表达都已经在口袋句本里啦');
      render();
    }
  });

  return {
    open(scenarioId = '') {
      if (scenarioId) {
        startScenario(scenarioId, store.lastPersonaId, { persistChoice: true });
      } else if (!session) {
        startScenario(store.lastScenarioId, store.lastPersonaId, { persistChoice: false });
      } else {
        render();
      }
    },
    hide() {
      pauseMedia();
      activeSheet = null;
    },
    pause: pauseMedia,
    inSession: () => Boolean(session),
    getStats: () => dialogStats(store),
    reset() {
      pauseMedia();
      activeSheet = null;
      store = freshDialogStore();
      persist();
      startScenario(store.lastScenarioId, store.lastPersonaId, { persistChoice: false });
    },
  };
}
