// Editorial overview of public resources, civic participation, and institutional impact in the Netherlands.
// Renders inside #a2RightsRoot (route /rights) in Delftware Modern Editorial style.
import { escapeHtml as esc } from './activity-view.js';
import {
  IMPACT_LEVERS,
  PERSONAS,
  RIGHTS_CHECKED_ON,
  buildPersonalActions,
  getPersonaById,
  mapPolicyStatusToPersona,
  rightsShareCopy,
} from './rights-data.js';
import { fetchPolicyPulse, readLocalPolicyState } from './policy-2027.js';

const PERSONA_KEY = 'hebao_rights_persona_v1';
const DONE_KEY = 'hebao_rights_done_v1';

const ICON_CHECK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
const ICON_LINK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

function readSavedPersona(storage) {
  try {
    const raw = storage?.getItem?.(PERSONA_KEY);
    if (raw && PERSONAS.some(p => p.id === raw)) return raw;
  } catch {}
  const local2027 = readLocalPolicyState(storage);
  if (local2027?.checked && local2027.status) {
    return mapPolicyStatusToPersona(local2027.status);
  }
  return 'work_under5';
}

function readDoneSet(storage) {
  const set = new Set();
  try {
    const raw = JSON.parse(storage?.getItem?.(DONE_KEY) || '[]');
    if (Array.isArray(raw)) {
      for (const id of raw) {
        if (typeof id === 'string' && id) set.add(id);
      }
    }
  } catch {}
  const local2027 = readLocalPolicyState(storage);
  if (local2027?.submitted) set.add('pulse_2027');
  return set;
}

function saveDoneSet(storage, set) {
  try {
    storage?.setItem?.(DONE_KEY, JSON.stringify([...set]));
  } catch {}
}

export function mountRightsMap(root, storage, hooks = {}) {
  if (!root) return null;

  let activePersonaId = readSavedPersona(storage);
  let doneSet = readDoneSet(storage);
  let pulseSummary = null;
  let pulseRequested = false;

  function renderActionControl(item, cls) {
    if (item.href) {
      return `<a class="${cls}" href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${esc(item.ctaLabel)} ↗</a>`;
    }
    const act = item.action || {};
    return `<button type="button" class="${cls}" data-rt-act="${esc(act.type || '')}" data-rt-arg="${esc(act.id || act.mode || '')}">${esc(item.ctaLabel)} →</button>`;
  }

  function render() {
    const persona = getPersonaById(activePersonaId);
    const actions = buildPersonalActions(persona);
    const doneCount = actions.filter(a => doneSet.has(a.id)).length;
    const total = Number(pulseSummary?.total || 0);
    const reminders = Number(pulseSummary?.voteReminders || 0);

    const personaBtns = PERSONAS.map(p => `<button type="button" class="rt-persona-btn ${p.id === persona.id ? 'active' : ''}" data-rt-persona="${esc(p.id)}" aria-pressed="${p.id === persona.id}">${esc(p.label)}</button>`).join('');

    const resourcesHtml = persona.resources.map(r => `<article class="rt-res-card">
      <span class="rt-res-kicker tone-${esc(r.tone)}">${esc(r.tag)}</span>
      <h3>${esc(r.title)}</h3>
      <p>${esc(r.body)}</p>
      <div class="rt-res-foot">
        ${renderActionControl(r, 'rt-inline-link')}
      </div>
    </article>`).join('');

    const actionsHtml = actions.map(a => {
      const checked = doneSet.has(a.id);
      return `<div class="rt-act-row ${checked ? 'is-done' : ''}" data-rt-row="${esc(a.id)}">
        <button type="button" class="rt-check-btn ${checked ? 'is-checked' : ''}" data-rt-toggle="${esc(a.id)}" aria-pressed="${checked}" aria-label="${checked ? '取消标记已完成：' : '标记已完成：'}${esc(a.title)}">
          ${checked ? ICON_CHECK : ''}
        </button>
        <div class="rt-act-copy">
          <div class="rt-act-meta">
            <span>${esc(a.effort)}</span>
            <i aria-hidden="true">·</i>
            <strong>${esc(a.eligibility)}</strong>
          </div>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.body)}</p>
        </div>
        <div class="rt-act-cta">
          ${renderActionControl(a, 'rt-row-btn')}
        </div>
      </div>`;
    }).join('');

    const leversHtml = IMPACT_LEVERS.map(lv => `<article class="rt-lever-col">
      <span class="rt-lever-roman" aria-hidden="true">${esc(lv.roman)}</span>
      <h3>${esc(lv.title)}</h3>
      <p>${esc(lv.body)}</p>
    </article>`).join('');

    const liveStatCopy = total > 0
      ? `已有 <strong>${total}</strong> 位在荷网友参与 2027 统计${reminders > 0 ? ` · <strong>${reminders}</strong> 人预约 3.17 选票提醒` : ''}`
      : '条文与公开统计持续更新，欢迎转发给身边的在荷朋友。';

    root.innerHTML = `<div class="rt-shell">
      <section class="rt-hero" aria-labelledby="rtHeroHeading">
        <div class="rt-hero-meta">
          <span class="rt-edition-label">在荷权益与公共参与</span>
          <span class="rt-checked">条文核对 · ${esc(RIGHTS_CHECKED_ON)}</span>
        </div>

        <h1 id="rtHeroHeading" class="rt-hero-title">在荷兰，你的权益与位置</h1>
        <p class="rt-hero-sub">按居留阶段对照可申请的公共保障、可参与的本地事务，以及个人行动在制度里的实际作用。</p>

        <div class="rt-persona-bar" role="group" aria-label="选择居留阶段">
          ${personaBtns}
        </div>

        <div class="rt-glance-grid" aria-label="当前阶段概览">
          <div class="rt-glance-col is-sage">
            <span class="rt-glance-eyebrow">可用资源</span>
            <strong>${esc(persona.overview.resourcesHeadline)}</strong>
            <ul class="rt-glance-list">${persona.overview.resourcesList.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
          </div>
          <div class="rt-glance-col is-blue">
            <span class="rt-glance-eyebrow">可参与事务</span>
            <strong>${esc(persona.overview.actionsHeadline)}</strong>
            <ul class="rt-glance-list">${persona.overview.actionsList.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
          </div>
          <div class="rt-glance-col is-gold">
            <span class="rt-glance-eyebrow">实际影响</span>
            <strong>${esc(persona.overview.impactHeadline)}</strong>
            <p>${esc(persona.overview.impactText)}</p>
          </div>
        </div>
      </section>

      <section class="rt-block" aria-labelledby="rtResourcesHeading">
        <header class="rt-section-head">
          <div>
            <span class="rt-section-num">01 · 公共资源</span>
            <h2 id="rtResourcesHeading">当前阶段可申请与动用的保障</h2>
          </div>
          <span class="rt-stage-tag">${esc(persona.label)}</span>
        </header>
        <div class="rt-res-grid">${resourcesHtml}</div>
      </section>

      <section class="rt-block" aria-labelledby="rtActionsHeading">
        <header class="rt-section-head">
          <div>
            <span class="rt-section-num">02 · 本地参与</span>
            <h2 id="rtActionsHeading">不限国籍也能做的六件事</h2>
          </div>
          <span class="rt-progress-pill ${doneCount > 0 ? 'has-done' : ''}" title="勾选状态仅保存在当前设备">已记录 ${doneCount} / ${actions.length}</span>
        </header>
        <div class="rt-ledger">${actionsHtml}</div>
      </section>

      <section class="rt-folio" aria-labelledby="rtImpactHeading">
        <header class="rt-folio-head">
          <span class="rt-folio-kicker">03 · 现实机制</span>
          <h2 id="rtImpactHeading">普通人的记录与选票，如何在荷兰起作用</h2>
        </header>
        <div class="rt-lever-grid">${leversHtml}</div>
      </section>

      <footer class="rt-foot-bar">
        <p class="rt-live-copy">${liveStatCopy}</p>
        <div class="rt-foot-actions">
          <button type="button" class="primary-btn rt-share-btn" data-rt-share>${ICON_LINK}<span>复制本页发给朋友</span></button>
          <a class="outline-btn rt-voices-btn" href="/voices" target="_blank" rel="noopener">English / NL 统计页 ↗</a>
        </div>
      </footer>
    </div>`;
  }

  async function ensureLivePulse() {
    if (pulseRequested) return;
    pulseRequested = true;
    try {
      const data = await fetchPolicyPulse();
      if (data) {
        pulseSummary = data;
        if (data.mine) {
          doneSet.add('pulse_2027');
          saveDoneSet(storage, doneSet);
        }
        render();
      }
    } catch {}
  }

  root.addEventListener('click', e => {
    const personaBtn = e.target.closest('[data-rt-persona]');
    if (personaBtn) {
      const next = personaBtn.dataset.rtPersona;
      if (next && next !== activePersonaId) {
        activePersonaId = next;
        try { storage?.setItem?.(PERSONA_KEY, activePersonaId); } catch {}
        render();
      }
      return;
    }

    const toggleBtn = e.target.closest('[data-rt-toggle]');
    if (toggleBtn) {
      const id = toggleBtn.dataset.rtToggle;
      if (doneSet.has(id)) doneSet.delete(id);
      else doneSet.add(id);
      saveDoneSet(storage, doneSet);
      render();
      return;
    }

    const actBtn = e.target.closest('[data-rt-act]');
    if (actBtn) {
      const type = actBtn.dataset.rtAct;
      const arg = actBtn.dataset.rtArg || '';
      if (type === 'policy2027') hooks.onOpenPolicy2027?.({});
      else if (type === 'policyVote') hooks.onOpenPolicy2027?.({ focus: 'vote' });
      else if (type === 'guides') hooks.onOpenGuides?.(arg);
      else if (type === 'speak') hooks.onOpenSpeakScenario?.(arg);
      else if (type === 'a2') hooks.onOpenA2?.();
      else if (type === 'events') hooks.onOpenEvents?.(arg);
      return;
    }

    if (e.target.closest('[data-rt-share]')) {
      const copy = rightsShareCopy(hooks.getOrigin?.() || 'https://hebaogj.xyz');
      hooks.onCopyText?.(copy, '链接与简介已复制');
    }
  });

  return {
    open() {
      doneSet = readDoneSet(storage);
      render();
      ensureLivePulse();
    },
    refresh() {
      doneSet = readDoneSet(storage);
      render();
    },
    setPulse(data) {
      if (data) {
        pulseSummary = data;
        if (data.mine) doneSet.add('pulse_2027');
      }
    },
  };
}
