// Interactive real-life Dutch AI scenario roleplay module.
// Features: task-driven stories, mixed Chinese-Dutch rescue, restrained coaching,
// 3-tier next-reply scaffold, slow/street dual listening, weak-spot radar & pocket phrasebook.

import { DIALOG_CATEGORIES, PERSONAS, SCENARIOS, getScenarioById } from './dutch-scenarios.js';

export const DIALOG_KEY = 'hebao_dialog_v1';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function freshDialogStore() {
  return {
    version: 1,
    level: 'a1',
    scaffold: 'starter', // 'starter' | 'keywords' | 'solo'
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
  let showPocketDrawer = false;
  let session = null; // Active roleplay room state
  let speakingBtn = null;
  let recognition = null;
  let sttActive = false;
  let sttLang = 'nl-NL'; // 'nl-NL' or 'zh-CN' for mixed speaking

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

  function startScenario(scenarioId, personaId = 'friendly') {
    const scenario = getScenarioById(scenarioId);
    if (!scenario) return;
    pauseMedia();
    const pid = Object.prototype.hasOwnProperty.call(PERSONAS, personaId) ? personaId : 'friendly';
    const open = scenario.openings[pid] || scenario.openings.friendly;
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
          showStreet: false,
          showZh: store.level === 'a0',
        },
      ],
      hints: scenario.initialHints,
      soloPeek: false,
      draft: '',
      sending: false,
      error: '',
      done: false,
      closingSummary: null,
      sessionCorrections: [],
    };
    hooks.onSessionChange?.(true);
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function exitSession() {
    pauseMedia();
    session = null;
    hooks.onSessionChange?.(false);
    render();
  }

  async function sendMessage(overrideText = null) {
    if (!session || session.sending) return;
    const input = root.querySelector('#dlgInput');
    const text = String(overrideText ?? input?.value ?? session.draft ?? '').trim();
    if (!text) {
      hooks.toast?.('先说一句或写一句话，不会的词可以直接夹杂中文');
      input?.focus();
      return;
    }

    // If user is not signed in, trigger login seamlessly and preserve their draft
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
        // User cancelled login modal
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
      requestAnimationFrame(() => {
        stream.scrollTop = stream.scrollHeight;
      });
    }
  }

  function renderLobby() {
    const stats = dialogStats(store);
    const weak = topWeakSpots(store, 3);
    const filtered = activeCategory === 'all'
      ? SCENARIOS
      : SCENARIOS.filter(s => s.category === activeCategory);

    const levelBtns = [
      { id: 'a0', label: 'A0 零基础' },
      { id: 'a1', label: 'A1 日常起步' },
      { id: 'a2', label: 'A2 进阶实战' },
    ];

    root.innerHTML = `
      <div class="dlg-lobby">
        <section class="dlg-hero">
          <div class="dlg-hero-copy">
            <div class="dlg-eyebrow">真实在荷情景 · AI 自由对话</div>
            <h2>先在网页里演练一遍，出门开口不切英语</h2>
            <p>支持<strong>中荷混说救场</strong>、仅必要时轻柔纠错、<strong>慢速清晰 ↔ 荷兰街头真语速</strong>双轨听感，还能按 3 档 NPC 性格反复挑战。</p>
            <div class="dlg-hero-controls">
              <div class="dlg-seg" role="group" aria-label="目标水平">
                ${levelBtns.map(b => `<button type="button" class="${store.level === b.id ? 'active' : ''}" data-dlg-level="${b.id}" aria-pressed="${store.level === b.id}">${b.label}</button>`).join('')}
              </div>
              <button type="button" class="outline-btn dlg-pocket-btn ${showPocketDrawer ? 'is-open' : ''}" data-dlg-action="toggle-pocket">
                口袋句本 <span>${stats.pocketCount}</span>
              </button>
            </div>
          </div>
          <aside class="dlg-stats-card" aria-label="对话进度">
            <div class="dlg-stat-head">
              <span>已通关场景</span>
              <strong>${stats.doneCount}<small> / ${stats.totalScenarios}</small></strong>
            </div>
            <div class="study-meter" role="progressbar" aria-valuenow="${stats.doneCount}" aria-valuemin="0" aria-valuemax="${stats.totalScenarios}">
              <span style="width:${Math.round((stats.doneCount / stats.totalScenarios) * 100)}%"></span>
            </div>
            ${weak.length ? `
              <div class="dlg-weak-box">
                <span class="dlg-weak-label">重点攻克雷达（AI 下场自动复练）</span>
                <div class="dlg-weak-tags">${weak.map(w => `<span>${esc(w.tag)} <b>×${w.count}</b></span>`).join('')}</div>
              </div>
            ` : '<p class="dlg-stat-note">完成任意场景后，系统会自动记录你的高频薄弱点与专属口袋句。</p>'}
          </aside>
        </section>

        ${showPocketDrawer ? renderPocketDrawer() : ''}

        <div class="dlg-cat-bar" role="tablist" aria-label="场景分类">
          ${DIALOG_CATEGORIES.map(c => `<button type="button" role="tab" class="${activeCategory === c.id ? 'active' : ''}" aria-selected="${activeCategory === c.id}" data-dlg-cat="${c.id}">${esc(c.label)}</button>`).join('')}
        </div>

        <div class="dlg-grid">
          ${filtered.map(s => {
            const rec = store.completed[s.id];
            const bestBadge = rec?.tough ? '✓ 硬核已通关' : rec?.normal ? '✓ 本地人已通关' : rec?.friendly ? '✓ 新手已通关' : '';
            return `
              <article class="dlg-card ${bestBadge ? 'is-done' : ''}">
                <div class="dlg-card-top">
                  <span class="dlg-level-pill">${esc(s.level)}</span>
                  <span class="dlg-place">${esc(s.place)}</span>
                  ${bestBadge ? `<span class="dlg-done-pill">${bestBadge}</span>` : ''}
                </div>
                <h3>${esc(s.title)}</h3>
                <p>${esc(s.subtitle)}</p>
                <div class="dlg-card-goals">
                  <span>NPC：${esc(s.npcName)}</span>
                  <span>${s.goals.length} 个办事目标</span>
                </div>
                <div class="dlg-card-actions">
                  <button type="button" class="primary-btn dlg-enter-btn" data-dlg-start="${s.id}" data-dlg-persona="friendly">开始演练 →</button>
                  <button type="button" class="text-btn dlg-tough-btn" data-dlg-start="${s.id}" data-dlg-persona="tough" title="直接挑战硬核 NPC">硬核模式</button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderPocketDrawer() {
    if (!store.pocket.length) {
      return `<section class="dlg-pocket-drawer"><div class="dlg-pocket-head"><h3>我的荷语口袋句</h3><button type="button" class="text-btn" data-dlg-action="toggle-pocket">收起</button></div><p class="dlg-pocket-empty">对话中点击任意一句旁的「收藏」，就会存到这里方便出门前随时听读。</p></section>`;
    }
    return `
      <section class="dlg-pocket-drawer">
        <div class="dlg-pocket-head">
          <h3>我的荷语口袋句（${store.pocket.length}）</h3>
          <button type="button" class="text-btn" data-dlg-action="toggle-pocket">收起</button>
        </div>
        <div class="dlg-pocket-list">
          ${store.pocket.map((p, idx) => `
            <div class="dlg-pocket-item">
              <div class="dlg-pocket-copy">
                <strong lang="nl">${esc(p.nl)}</strong>
                <span>${esc(p.zh)}${p.scenarioTitle ? ` · ${esc(p.scenarioTitle)}` : ''}</span>
              </div>
              <div class="dlg-pocket-btns">
                <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(p.nl)}" data-dlg-street="0">🐢 慢读</button>
                <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(p.nl)}" data-dlg-street="1">🇳🇱 原速</button>
                <button type="button" class="dlg-mini-btn danger" data-dlg-del-pocket="${idx}" aria-label="移除">×</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  function renderRoom() {
    const s = session.scenario;
    const persona = PERSONAS[session.personaId] || PERSONAS.friendly;
    const doneCount = session.completedGoals.length;
    const totalGoals = s.goals.length;
    const userTurnCount = session.turns.filter(t => t.role === 'user').length;
    const isSaved = nl => store.pocket.some(p => p.nl.toLowerCase() === String(nl || '').trim().toLowerCase());

    root.innerHTML = `
      <div class="dlg-room">
        <div class="dlg-room-top">
          <button type="button" class="text-btn dlg-back-btn" data-dlg-action="exit">← 场景列表</button>
          <div class="dlg-room-title">
            <strong>${esc(s.title)}</strong>
            <span>${esc(s.place)} · ${esc(s.npcName)}</span>
          </div>
          <div class="dlg-room-top-right">
            <select class="dlg-persona-select" id="dlgPersonaSelect" aria-label="切换 NPC 性格难度">
              ${Object.values(PERSONAS).map(p => `<option value="${p.id}" ${p.id === session.personaId ? 'selected' : ''}>${p.label}（${p.badge}）</option>`).join('')}
            </select>
            <button type="button" class="text-btn" data-dlg-action="restart">重来</button>
          </div>
        </div>

        <div class="dlg-mission-strip" aria-label="办事目标清单">
          <div class="dlg-mission-head">
            <span>办事目标 <b>${doneCount}/${totalGoals}</b></span>
            <span class="dlg-persona-hint">${esc(persona.desc)}</span>
            ${userTurnCount >= 2 && !session.done ? '<button type="button" class="text-btn" data-dlg-action="finish-now">提前复盘 →</button>' : ''}
          </div>
          <div class="dlg-goal-chips">
            ${s.goals.map(g => {
              const ok = session.completedGoals.includes(g.id);
              return `<span class="dlg-goal-chip ${ok ? 'is-ok' : ''}"><i>${ok ? '✓' : '○'}</i>${esc(g.label)}</span>`;
            }).join('')}
          </div>
        </div>

        <div class="dlg-stream" id="dlgStream" role="log" aria-live="polite">
          ${session.turns.map(t => {
            if (t.role === 'npc') {
              const activeNl = t.showStreet ? t.spokenNl : t.nl;
              const diffStreet = t.spokenNl && t.spokenNl !== t.nl;
              const saved = isSaved(activeNl);
              return `
                <article class="dlg-msg is-npc">
                  <div class="dlg-msg-meta">
                    <strong>${esc(s.npcName)}</strong>
                    ${diffStreet ? `<button type="button" class="dlg-track-toggle ${t.showStreet ? 'is-street' : ''}" data-dlg-toggle-street="${t.id}">${t.showStreet ? '🇳🇱 街头真语速版' : '🐢 清晰标准版'} · 切换</button>` : ''}
                  </div>
                  <div class="dlg-bubble">
                    <p class="dlg-nl-text" lang="nl">${esc(activeNl)}</p>
                    ${t.showZh ? `<p class="dlg-zh-text">${esc(t.zh)}</p>` : ''}
                    <div class="dlg-bubble-tools">
                      <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(t.nl)}" data-dlg-street="0">🐢 慢读</button>
                      <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(t.spokenNl || t.nl)}" data-dlg-street="1">🇳🇱 街头语速</button>
                      <button type="button" class="dlg-mini-btn" data-dlg-toggle-zh="${t.id}">${t.showZh ? '隐藏译文' : '看中文'}</button>
                      <button type="button" class="dlg-mini-btn ${saved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(activeNl)}" data-dlg-save-zh="${esc(t.zh)}">${saved ? '★ 已收藏' : '☆ 收藏'}</button>
                    </div>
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
                  <div class="dlg-rescue-card">
                    <div class="dlg-rescue-head"><span>中荷混说已转为荷语，跟读一遍更扎实</span></div>
                    <p lang="nl">${esc(t.understoodUserNl)}</p>
                    <div class="dlg-bubble-tools">
                      <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(t.understoodUserNl)}" data-dlg-street="0">🔊 跟读</button>
                      <button type="button" class="dlg-mini-btn ${mixedSaved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(t.understoodUserNl)}" data-dlg-save-zh="${esc(t.text)}">${mixedSaved ? '★ 已收藏' : '☆ 收藏'}</button>
                    </div>
                  </div>
                ` : ''}

                ${coach?.needed && coach.severity === 'fix' ? `
                  <div class="dlg-coach-card">
                    <div class="dlg-coach-head">
                      <span>小提醒${coach.weakSpotTag ? ` · ${esc(coach.weakSpotTag)}` : ''}</span>
                      <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(coach.better)}" data-dlg-street="0">🔊 听正确说法</button>
                    </div>
                    <div class="dlg-coach-diff">
                      ${coach.original ? `<span class="dlg-diff-old" lang="nl">${esc(coach.original)}</span><i aria-hidden="true">→</i>` : ''}
                      <strong class="dlg-diff-new" lang="nl">${esc(coach.better)}</strong>
                    </div>
                    <p>${esc(coach.reasonZh)}</p>
                  </div>
                ` : ''}

                ${!t.pending && ((coach?.needed && coach.severity === 'tip') || up) ? `
                  <div class="dlg-quiet-badges">
                    ${coach?.needed && coach.severity === 'tip' ? `<button type="button" class="dlg-quiet-pill" data-dlg-toggle-coach="${t.id}">${t.coachingOpen ? '收起语法细节' : '💡 有个小细节'}</button>` : ''}
                    ${up ? `<button type="button" class="dlg-quiet-pill is-gold" data-dlg-toggle-upgrade="${t.id}">${t.upgradeOpen ? '收起地道升级' : '✨ 荷兰人真会这么说'}</button>` : ''}
                  </div>
                ` : ''}

                ${coach?.needed && coach.severity === 'tip' && t.coachingOpen ? `
                  <div class="dlg-coach-card is-tip">
                    <div class="dlg-coach-diff">
                      ${coach.original ? `<span class="dlg-diff-old" lang="nl">${esc(coach.original)}</span><i aria-hidden="true">→</i>` : ''}
                      <strong class="dlg-diff-new" lang="nl">${esc(coach.better)}</strong>
                    </div>
                    <p>${esc(coach.reasonZh)}</p>
                  </div>
                ` : ''}

                ${up && t.upgradeOpen ? `
                  <div class="dlg-upgrade-card">
                    <p lang="nl">${esc(up.nl)}</p>
                    ${up.noteZh ? `<span>${esc(up.noteZh)}</span>` : ''}
                    <div class="dlg-bubble-tools">
                      <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(up.nl)}" data-dlg-street="1">🇳🇱 听地道版</button>
                      <button type="button" class="dlg-mini-btn ${upSaved ? 'is-saved' : ''}" data-dlg-save-nl="${esc(up.nl)}" data-dlg-save-zh="${esc(up.noteZh || '地道口语升级')}">${upSaved ? '★ 已收藏' : '☆ 收藏'}</button>
                    </div>
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}

          ${session.sending ? `<div class="dlg-typing"><span>${esc(s.npcName)} 正在听你说并组织回复…</span></div>` : ''}
        </div>

        ${session.done ? renderSummaryCard() : renderComposerAndHints()}
      </div>
    `;
  }

  function renderComposerAndHints() {
    const hints = session.hints || [];
    const scf = store.scaffold;
    const showHintsBody = hints.length > 0 && (scf !== 'solo' || session.soloPeek);
    const signedIn = hooks.isSignedIn ? hooks.isSignedIn() : true;

    return `
      <div class="dlg-dock">
        <div class="dlg-hint-panel">
          <div class="dlg-hint-bar">
            <span class="dlg-hint-title">下一步怎么接话</span>
            <div class="dlg-scf-switch" role="group" aria-label="提示脚手架强度">
              <button type="button" class="${scf === 'starter' ? 'active' : ''}" data-dlg-scaffold="starter">新手模板</button>
              <button type="button" class="${scf === 'keywords' ? 'active' : ''}" data-dlg-scaffold="keywords">只看词块</button>
              <button type="button" class="${scf === 'solo' ? 'active' : ''}" data-dlg-scaffold="solo">脱拐实战</button>
            </div>
          </div>

          ${scf === 'solo' && !session.soloPeek && hints.length ? `
            <div class="dlg-solo-bar">
              <span>脱拐模式：先自己试着说，实在卡壳再点右侧救场。</span>
              <button type="button" class="text-btn" data-dlg-action="solo-peek">偷看提示</button>
            </div>
          ` : ''}

          ${showHintsBody ? `
            <div class="dlg-hint-list">
              ${hints.map((h, idx) => `
                <div class="dlg-hint-item">
                  <div class="dlg-hint-intent">
                    <strong>方向 ${idx + 1}：${esc(h.intent)}</strong>
                    ${scf === 'starter' && h.starter ? `
                      <div class="dlg-hint-btns">
                        <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(h.starter)}" data-dlg-street="0">🔊 试听</button>
                        <button type="button" class="dlg-mini-btn is-primary" data-dlg-fill="${esc(h.starter)}">填入</button>
                      </div>
                    ` : ''}
                  </div>
                  ${scf === 'starter' && h.starter ? `<p class="dlg-hint-starter" lang="nl">${esc(h.starter)}</p>` : ''}
                  ${h.keywords?.length ? `
                    <div class="dlg-kw-row">
                      ${h.keywords.map(k => `<button type="button" class="dlg-kw-chip" data-dlg-insert-kw="${esc(k.nl)}" title="点击听发音并插入"><b>${esc(k.nl)}</b>${k.phon ? `<em>[${esc(k.phon)}]</em>` : ''}<span>${esc(k.zh)}</span></button>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        ${session.error ? `<p class="dlg-error" role="alert">${esc(session.error)}</p>` : ''}

        <div class="dlg-composer">
          <textarea id="dlgInput" rows="2" maxlength="420" placeholder="输入荷兰语回复，不会的词可直接夹杂中文…" ${session.sending ? 'disabled' : ''}>${esc(session.draft)}</textarea>
          <div class="dlg-composer-bar">
            <div class="dlg-composer-left">
              ${SpeechRec ? `
                <button type="button" class="outline-btn dlg-stt-btn ${sttActive ? 'is-recording' : ''}" data-dlg-action="stt" ${session.sending ? 'disabled' : ''}>
                  ${sttActive ? '● 正在听，点击停止' : '🎙️ 语音输入'}
                </button>
                <button type="button" class="text-btn dlg-stt-lang" data-dlg-action="toggle-stt-lang" title="切换语音识别语言">
                  ${sttLang === 'nl-NL' ? '识别：荷语' : '识别：中荷混说'}
                </button>
              ` : '<span class="dlg-composer-tip">支持直接打字或中荷混说</span>'}
            </div>
            <button type="button" class="primary-btn dlg-send-btn" data-dlg-action="send" ${session.sending ? 'disabled' : ''}>
              ${session.sending ? '回应中…' : signedIn ? '发送回复 →' : '登录后发送 →'}
            </button>
          </div>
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
          <span class="dlg-done-pill">✓ 场景复盘口袋卡</span>
          <h3>${esc(summary.headlineZh)}</h3>
          <p>${esc(s.title)} · ${esc(PERSONAS[session.personaId]?.label || '')} · 达成 ${session.completedGoals.length}/${s.goals.length} 个目标</p>
        </div>

        ${takeaways.length ? `
          <div class="dlg-takeaways">
            <div class="dlg-takeaway-head">
              <strong>本场最值得带出门的荷语金句</strong>
              <button type="button" class="text-btn" data-dlg-action="save-all-takeaways">一键全部存入口袋 →</button>
            </div>
            ${takeaways.map(tk => `
              <div class="dlg-takeaway-row">
                <div><strong lang="nl">${esc(tk.nl)}</strong><span>${esc(tk.zh)}</span></div>
                <button type="button" class="dlg-mini-btn" data-dlg-speak="${esc(tk.nl)}" data-dlg-street="1">🔊 听读</button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="dlg-summary-review">
          ${session.sessionCorrections.length ? `
            <strong>本场仅提醒了 ${session.sessionCorrections.length} 处关键点：</strong>
            <ul>
              ${session.sessionCorrections.slice(0, 3).map(c => `<li><span lang="nl">${esc(c.better)}</span> — ${esc(c.reasonZh)}</li>`).join('')}
            </ul>
          ` : '<p>全程表达清晰自然，没有影响沟通的语法硬伤！</p>'}
        </div>

        <div class="dlg-summary-actions">
          ${session.personaId !== 'tough' ? `<button type="button" class="outline-btn" data-dlg-start="${s.id}" data-dlg-persona="tough">挑战同场景「硬核模式」</button>` : ''}
          <button type="button" class="primary-btn" data-dlg-start="${nextScenario.id}" data-dlg-persona="${session.personaId}">下一场：${esc(nextScenario.title)} →</button>
          ${hooks.onSharePoster ? '<button type="button" class="text-btn" data-dlg-action="share-poster">生成打卡图</button>' : ''}
          <button type="button" class="text-btn" data-dlg-action="exit">返回场景列表</button>
        </div>
      </section>
    `;
  }

  function render() {
    const prevScroll = root.querySelector('#dlgStream')?.scrollTop ?? null;
    if (session) {
      renderRoom();
      const nextStream = root.querySelector('#dlgStream');
      if (nextStream && prevScroll !== null) nextStream.scrollTop = prevScroll;
    } else {
      renderLobby();
    }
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
        if (input) input.value = combined;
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

  // Delegated events
  root.addEventListener('input', event => {
    if (event.target.id === 'dlgInput' && session) {
      session.draft = event.target.value;
    }
  });

  root.addEventListener('keydown', event => {
    if (event.target.id === 'dlgInput' && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  root.addEventListener('change', event => {
    if (event.target.id === 'dlgPersonaSelect' && session) {
      startScenario(session.scenario.id, event.target.value);
    }
  });

  root.addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn || btn.disabled) return;

    if (btn.dataset.dlgLevel) {
      store.level = btn.dataset.dlgLevel;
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
      startScenario(btn.dataset.dlgStart, btn.dataset.dlgPersona || 'friendly');
      return;
    }
    if (btn.dataset.dlgScaffold) {
      store.scaffold = btn.dataset.dlgScaffold;
      if (session) session.soloPeek = false;
      persist();
      render();
      return;
    }
    if (btn.dataset.dlgSpeak) {
      speakDutch(btn.dataset.dlgSpeak, { street: btn.dataset.dlgStreet === '1', btn });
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
        hooks.toast?.('已收进口袋句本，随时可回听');
        render();
      } else {
        hooks.toast?.('这句话已经在你的口袋句本里啦');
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
    if (btn.dataset.dlgToggleStreet && session) {
      const t = session.turns.find(x => x.id === btn.dataset.dlgToggleStreet);
      if (t) {
        t.showStreet = !t.showStreet;
        render();
        speakDutch(t.showStreet ? t.spokenNl : t.nl, { street: t.showStreet });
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
      render();
      const input = root.querySelector('#dlgInput');
      if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
      return;
    }

    const action = btn.dataset.dlgAction;
    if (action === 'toggle-pocket') {
      showPocketDrawer = !showPocketDrawer;
      render();
    } else if (action === 'exit') {
      exitSession();
    } else if (action === 'restart' && session) {
      startScenario(session.scenario.id, session.personaId);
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
    } else if (action === 'save-all-takeaways' && session) {
      const list = session.closingSummary?.takeaways || [];
      let added = 0;
      list.forEach(tk => {
        if (addPocketPhrase(store, { nl: tk.nl, zh: tk.zh, scenarioTitle: session.scenario.title })) added++;
      });
      persist();
      hooks.toast?.(added ? `已收藏 ${added} 句到你的口袋句本` : '这些金句都已经在口袋句本里啦');
      render();
    } else if (action === 'share-poster' && session) {
      const s = session.scenario;
      const done = session.completedGoals.length;
      hooks.onSharePoster?.({
        eyebrow: '荷包 · 荷语实景对话通关',
        title: s.title,
        subtitle: `${PERSONAS[session.personaId]?.label || ''} · 完成 ${done}/${s.goals.length} 项办事目标`,
        stats: [
          { label: '已通场景', value: `${dialogStats(store).doneCount}/${SCENARIOS.length}` },
          { label: '口袋金句', value: `${store.pocket.length} 句` },
        ],
        quote: session.closingSummary?.takeaways?.[0]?.nl || s.openings.friendly.nl,
        shareCopy: `刚在荷包用荷兰语演练完「${s.title}」（${PERSONAS[session.personaId]?.label}），出门再也不慌啦！`,
        fileName: `荷包-荷语对话-${s.id}.jpg`,
      });
    }
  });

  return {
    open() {
      render();
    },
    hide() {
      pauseMedia();
    },
    pause: pauseMedia,
    inSession: () => Boolean(session),
    getStats: () => dialogStats(store),
    reset() {
      pauseMedia();
      session = null;
      store = freshDialogStore();
      persist();
      render();
    },
  };
}
