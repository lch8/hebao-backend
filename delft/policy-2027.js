// 2027 荷兰新规核对与在荷网友统计 — 首页入口卡 + 核对抽屉
import { escapeHtml as esc } from './activity-view.js';
import { getClientId } from './engage.js';
import {
  POLICY_TOPIC_ID, VOTE_REMINDER_TOPIC_ID, POLICY_CHECKED_ON, KEY_DATES,
  STATUS_OPTIONS, CITY_OPTIONS, RULING_OPTIONS, INCOME_BANDS, STAY_PLANS, TOP_PRIORITIES,
  evaluatePolicy2027, daysUntilAmsterdam, policyShareCopy, statusShort, cityLabel,
} from './policy-2027-rules.js';

const LOCAL_KEY = 'hebao_policy_2027_v1';

const ICON_ARROW = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const ICON_BELL = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
const ICON_CHECK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const ICON_SHARE = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/></svg>';
const ICON_EXT = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 14 20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/></svg>';

function getToken() {
  try { return localStorage.getItem('hebao_token') || ''; } catch { return ''; }
}

export function readLocalPolicyState(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem?.(LOCAL_KEY) || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch {}
  return {
    status: 'km',
    city: 'delft',
    ruling: 'post2024',
    incomeBand: '65_90',
    stayPlan: '',
    topPriority: '',
    voiceNote: '',
    checked: false,
    submitted: false,
  };
}

function saveLocalPolicyState(state, storage = globalThis.localStorage) {
  try { storage?.setItem?.(LOCAL_KEY, JSON.stringify(state)); } catch {}
}

async function policyApi(action, method = 'GET', body = null, params = {}) {
  const url = new URL('/api/delft', location.origin);
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v != null) url.searchParams.set(k, String(v));
  }
  const headers = {};
  const tok = getToken();
  if (tok) headers.Authorization = `Bearer ${tok}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `请求失败 (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchPolicyPulse() {
  return policyApi('policyPulse', 'GET', null, {
    topic: POLICY_TOPIC_ID,
    clientId: getClientId(),
  });
}

function pct(part, total) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/**
 * 首页顶部 2027 新规核对卡（风格克制、信息直给）
 */
export function renderPolicy2027Card({
  pulse = null,
  storage = globalThis.localStorage,
  now = new Date(),
} = {}) {
  const local = readLocalPolicyState(storage);
  const daysTo2027 = daysUntilAmsterdam(KEY_DATES.taxEffective, now);
  const daysToVote = daysUntilAmsterdam(KEY_DATES.electionDay, now);
  const countdownText = daysTo2027 > 0
    ? `2027.1.1 生效 · 还有 ${daysTo2027} 天`
    : daysToVote > 0
      ? `2027.3.17 选举 · 还有 ${daysToVote} 天`
      : '2027 荷兰新规';

  const total = Number(pulse?.total || 0);
  const byStay = pulse?.byStay || {};
  const stayN = Number(byStay.stay || 0);
  const watchN = Number(byStay.watch || 0);
  const reconsiderN = Number(byStay.reconsider || 0);
  const undecidedN = Number(byStay.undecided || 0);
  const stayPct = pct(stayN, total);
  const watchLeavePct = pct(watchN + reconsiderN, total);

  const pulseMeterHtml = total >= 5
    ? `<div class="p27-pulse-strip">
        <div class="p27-pulse-copy">
          <span>已有 <strong>${total}</strong> 位在荷网友参与统计</span>
          <span class="p27-pulse-nums"><b>${stayPct}%</b> 打算留下 · <b>${watchLeavePct}%</b> 观望或考虑离开</span>
        </div>
        <div class="p27-seg-bar" aria-hidden="true">
          <span class="seg-sage" style="width:${pct(stayN, total)}%"></span>
          <span class="seg-blue" style="width:${pct(watchN, total)}%"></span>
          <span class="seg-clay" style="width:${pct(reconsiderN, total)}%"></span>
          <span class="seg-gold" style="width:${pct(undecidedN, total)}%"></span>
        </div>
      </div>`
    : `<div class="p27-pulse-strip is-early">
        <div class="p27-pulse-copy">
          <span>${total > 0 ? `目前已有 <strong>${total}</strong> 位在荷网友参与匿名统计` : '查完清单可顺手参与匿名统计'}</span>
          <span class="p27-pulse-nums">不记姓名和邮箱 · 统计页中英双语公开</span>
        </div>
      </div>`;

  const done = Boolean(local.checked || local.submitted || pulse?.mine);
  const ctaLabel = done ? '查看我的清单与分享图' : '查看我的 2027 清单';

  return `<section class="p27-hero-card" aria-labelledby="p27HeroTitle">
    <div class="p27-hero-top">
      <div class="p27-kicker">
        <span class="p27-kicker-dot" aria-hidden="true"></span>
        <span>2027 荷兰新规</span>
      </div>
      <span class="p27-countdown">${esc(countdownText)}</span>
    </div>

    <h2 id="p27HeroTitle" class="p27-hero-title">2027 退税、入籍年限与 3 月选举：查一下自己受不受影响</h2>
    <p class="p27-hero-sub">按荷兰政府现行条文整理，选几项就能看到和你有关的变动。</p>

    <div class="p27-fact-pills" aria-label="关键变动">
      <span class="p27-fact-pill tone-clay"><i></i>30% 退税 1 月调至 27%</span>
      <span class="p27-fact-pill tone-sage"><i></i>入籍目前仍为 5 年</span>
      <span class="p27-fact-pill tone-gold"><i></i>3.17 持居留卡可投水务局</span>
    </div>

    ${pulseMeterHtml}

    <div class="p27-hero-foot">
      <button type="button" class="primary-btn p27-primary-cta" data-p27-open>
        ${done ? ICON_CHECK : ''}<span>${esc(ctaLabel)}</span>${ICON_ARROW}
      </button>
      <div class="p27-hero-links">
        <button type="button" class="p27-ghost-link" data-dutch-pillar="rights">在荷权益与参与</button>
        <button type="button" class="p27-ghost-link" data-p27-open="vote">3.17 谁能投票</button>
        <a class="p27-ghost-link" href="/voices" target="_blank" rel="noopener" data-p27-voices>English / NL ↗</a>
      </div>
    </div>
  </section>`;
}

/**
 * 2027 新规核对与匿名统计抽屉
 */
export function createPolicy2027Sheet({ storage = globalThis.localStorage, hooks = {} } = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'news-sheet-overlay p27-sheet-overlay';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '2027 荷兰新规核对与匿名统计');
  overlay.innerHTML = '<div class="news-sheet p27-sheet" role="document"></div>';
  document.body.appendChild(overlay);
  const dialog = overlay.querySelector('.p27-sheet');

  let form = readLocalPolicyState(storage);
  let step = form.checked ? 'result' : 'form';
  let pulseData = null;
  let submitting = false;
  let togglingReminder = false;
  let statusMsg = '';
  let statusIsError = false;
  let focusAnchor = '';

  function syncFromPulse(data) {
    if (!data) return;
    pulseData = data;
    if (data.mine) {
      form = {
        ...form,
        city: data.mine.city || form.city,
        status: data.mine.status || form.status,
        ruling: data.mine.ruling || form.ruling,
        incomeBand: data.mine.incomeBand || form.incomeBand,
        stayPlan: data.mine.stayPlan || form.stayPlan,
        topPriority: data.mine.topPriority || form.topPriority,
        voiceNote: data.mine.voiceNote || form.voiceNote,
        checked: true,
        submitted: true,
      };
      saveLocalPolicyState(form, storage);
    }
    hooks.onPulseUpdate?.(pulseData);
  }

  async function refreshPulse() {
    try {
      const data = await fetchPolicyPulse();
      syncFromPulse(data);
      if (!overlay.hidden) render();
    } catch {}
  }

  function open({ focus = '', pulse = null } = {}) {
    if (pulse) syncFromPulse(pulse);
    focusAnchor = focus;
    step = form.checked || focus === 'vote' ? 'result' : 'form';
    if (focus === 'vote' && !form.checked) {
      form.checked = true;
      saveLocalPolicyState(form, storage);
    }
    statusMsg = '';
    statusIsError = false;
    overlay.hidden = false;
    document.body.classList.add('p27-open');
    hooks.onOpen?.();
    render();
    refreshPulse();
    if (focusAnchor === 'vote') {
      requestAnimationFrame(() => {
        dialog.querySelector('#p27VoteSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      const bodyEl = dialog.querySelector('.p27-sheet-body');
      if (bodyEl) bodyEl.scrollTop = 0;
    }
  }

  function close() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove('p27-open');
    hooks.onClose?.();
  }

  function renderPulseDashboard() {
    const total = Number(pulseData?.total || 0);
    const byStay = pulseData?.byStay || {};
    const byPriority = pulseData?.byPriority || {};
    const byCity = pulseData?.byCity || {};
    const voices = Array.isArray(pulseData?.recentVoices) ? pulseData.recentVoices : [];

    const stayBars = STAY_PLANS.map(opt => {
      const n = Number(byStay[opt.id] || 0);
      const p = pct(n, total);
      return `<div class="p27-bar-row">
        <div class="p27-bar-head">
          <span>${esc(opt.label)}</span>
          <strong>${total >= 5 ? `${p}%` : `${n} 人`}${total >= 5 ? `<em> (${n})</em>` : ''}</strong>
        </div>
        <div class="p27-bar-track"><div class="p27-bar-fill tone-${opt.tone}" style="width:${total > 0 ? Math.max(p, n > 0 ? 4 : 0) : 0}%"></div></div>
      </div>`;
    }).join('');

    const prioBars = TOP_PRIORITIES.map(opt => {
      const n = Number(byPriority[opt.id] || 0);
      const p = pct(n, total);
      return `<div class="p27-bar-row">
        <div class="p27-bar-head">
          <span>${esc(opt.label)}</span>
          <strong>${total >= 5 ? `${p}%` : `${n} 人`}${total >= 5 ? `<em> (${n})</em>` : ''}</strong>
        </div>
        <div class="p27-bar-track"><div class="p27-bar-fill tone-blue" style="width:${total > 0 ? Math.max(p, n > 0 ? 4 : 0) : 0}%"></div></div>
      </div>`;
    }).join('');

    const topCities = CITY_OPTIONS
      .map(c => ({ label: c.label, n: Number(byCity[c.id] || 0) }))
      .filter(c => c.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 6);

    const cityHtml = topCities.length
      ? `<div class="p27-city-tags">${topCities.map(c => `<span><b>${esc(c.label)}</b> ${c.n}</span>`).join('')}</div>`
      : '';

    const voicesHtml = voices.length
      ? `<div class="p27-voices-box">
          <h4>大家的留言</h4>
          <div class="p27-voices-list">${voices.slice(0, 4).map(v => `<blockquote class="p27-voice-item">
            <p>${esc(v.text)}</p>
            <footer>${esc(cityLabel(v.city))} · ${esc(statusShort(v.status))}</footer>
          </blockquote>`).join('')}</div>
        </div>`
      : '';

    return `<div class="p27-board" id="p27LiveBoard">
      <div class="p27-board-head">
        <div>
          <h3>在荷网友统计</h3>
          <p>${total >= 5 ? `共 ${total} 份匿名回答（每设备或账号只计 1 次）` : `目前已有 ${total} 份匿名回答，按实际人数显示`}</p>
        </div>
        <a class="p27-ext-pill" href="/voices" target="_blank" rel="noopener">English / NL ${ICON_EXT}</a>
      </div>
      <div class="p27-board-cols">
        <div class="p27-board-col">
          <h4>接下来两三年的打算</h4>
          ${stayBars}
        </div>
        <div class="p27-board-col">
          <h4>大家最关心的问题</h4>
          ${prioBars}
        </div>
      </div>
      ${cityHtml}
      ${voicesHtml}
    </div>`;
  }

  function renderFormStep() {
    const showIncome = form.ruling === 'post2024';
    return `<div class="p27-form-wrap">
      <p class="p27-form-lead">不需要登录，选完下面几项直接看和你有关的 2027 变动。</p>

      <div class="p27-field">
        <span class="p27-field-label">1. 目前在荷兰的身份</span>
        <div class="p27-chips">${STATUS_OPTIONS.map(o =>
          `<button type="button" class="p27-chip ${form.status === o.id ? 'active' : ''}" data-p27-set="status" data-val="${o.id}" aria-pressed="${form.status === o.id}">${esc(o.label)}</button>`
        ).join('')}</div>
      </div>

      <div class="p27-field">
        <span class="p27-field-label">2. 所在城市</span>
        <div class="p27-chips">${CITY_OPTIONS.map(o =>
          `<button type="button" class="p27-chip ${form.city === o.id ? 'active' : ''}" data-p27-set="city" data-val="${o.id}" aria-pressed="${form.city === o.id}">${esc(o.label)}</button>`
        ).join('')}</div>
      </div>

      <div class="p27-field">
        <span class="p27-field-label">3. 30% 退税（Expatregeling）情况</span>
        <div class="p27-chips is-two">${RULING_OPTIONS.map(o =>
          `<button type="button" class="p27-chip is-rich ${form.ruling === o.id ? 'active' : ''}" data-p27-set="ruling" data-val="${o.id}" aria-pressed="${form.ruling === o.id}"><strong>${esc(o.label)}</strong><small>${esc(o.hint)}</small></button>`
        ).join('')}</div>
      </div>

      ${showIncome ? `<div class="p27-field">
        <span class="p27-field-label">4. 大致税前年薪 <small>仅在本机粗算月薪差额，不上传具体数字</small></span>
        <div class="p27-chips">${INCOME_BANDS.map(o =>
          `<button type="button" class="p27-chip ${form.incomeBand === o.id ? 'active' : ''}" data-p27-set="incomeBand" data-val="${o.id}" aria-pressed="${form.incomeBand === o.id}">${esc(o.label)}</button>`
        ).join('')}</div>
      </div>` : ''}

      <div class="p27-form-submit">
        <button type="button" class="primary-btn p27-big-btn" data-p27-generate>查看结果 ${ICON_ARROW}</button>
      </div>
    </div>`;
  }

  function renderResultStep() {
    const ev = evaluatePolicy2027(form);
    const hasReminder = Boolean(pulseData?.hasReminder);
    const voteReminders = Number(pulseData?.voteReminders || 0);
    const canSubmit = Boolean(form.stayPlan && form.topPriority);

    return `<div class="p27-result-wrap">
      <div class="p27-profile-bar">
        <div class="p27-profile-tags">
          <span>${esc(ev.profile.cityLabel)}</span>
          <span>${esc(ev.profile.statusLabel)}</span>
          <span class="is-muted">核对至 ${POLICY_CHECKED_ON}</span>
        </div>
        <button type="button" class="text-btn" data-p27-edit>修改条件</button>
      </div>

      <article class="p27-card tone-${ev.taxCard.tone}">
        <div class="p27-card-head">
          <span class="p27-tag tone-${ev.taxCard.tone}">${esc(ev.taxCard.badge)}</span>
          <a class="p27-src-link" href="${esc(ev.taxCard.source.url)}" target="_blank" rel="noopener noreferrer">${esc(ev.taxCard.source.name)} ↗</a>
        </div>
        <h3>${esc(ev.taxCard.title)}</h3>
        <p>${esc(ev.taxCard.summary)}</p>
        <ul class="p27-checklist">${ev.taxCard.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
      </article>

      <article class="p27-card is-vote-highlight" id="p27VoteSection">
        <div class="p27-card-head">
          <span class="p27-tag tone-gold">${esc(ev.voteCard.badge)}</span>
          <a class="p27-src-link" href="${esc(ev.voteCard.source.url)}" target="_blank" rel="noopener noreferrer">${esc(ev.voteCard.source.name)} ↗</a>
        </div>
        <h3>${esc(ev.voteCard.title)}</h3>
        <p>${esc(ev.voteCard.summary)}</p>
        <p class="p27-vote-note">${esc(ev.voteCard.keyFact)}</p>
        <div class="p27-vote-actions">
          <button type="button" class="${hasReminder ? 'outline-btn is-subscribed' : 'primary-btn'} p27-bell-btn" data-p27-remind ${togglingReminder ? 'disabled' : ''}>
            ${hasReminder ? ICON_CHECK : ICON_BELL}
            <span>${hasReminder ? '已设提醒 · 2 月发选票前通知' : '2 月发选票前邮件提醒我'}</span>
          </button>
          ${voteReminders > 0 ? `<span class="p27-rem-count">已有 <b>${voteReminders}</b> 人设了提醒</span>` : '<span class="p27-rem-count">只在 2027 年 2 月寄发选票前发一封中文说明</span>'}
        </div>
      </article>

      <article class="p27-card">
        <div class="p27-card-head">
          <span class="p27-tag tone-blue">几项大家常问的政策现状</span>
          <span class="p27-checked-date">附官方链接</span>
        </div>
        <div class="p27-fact-list">${ev.factChecks.map(f => `<div class="p27-fact-row">
          <div class="p27-fact-top">
            <strong>${esc(f.label)}</strong>
            <span class="p27-tag tone-${f.tone}">${esc(f.status)}</span>
            <a class="p27-src-link" href="${esc(f.source.url)}" target="_blank" rel="noopener noreferrer">原文 ↗</a>
          </div>
          <p>${esc(f.detail)}</p>
        </div>`).join('')}</div>
      </article>

      <section class="p27-pulse-form" aria-labelledby="p27PulseFormHeading">
        <div class="p27-pulse-form-head">
          <h3 id="p27PulseFormHeading">${form.submitted ? '✓ 已计入统计（随时可以改）' : '顺手填 2 题，看看大家怎么打算'}</h3>
          <p>完全匿名，不记姓名、邮箱或公司。汇总结果会实时更新在中英文统计页上。</p>
        </div>

        <div class="p27-field">
          <span class="p27-field-label">1. 接下来两三年，你打算留在荷兰吗？</span>
          <div class="p27-chips">${STAY_PLANS.map(o =>
            `<button type="button" class="p27-chip ${form.stayPlan === o.id ? 'active' : ''}" data-p27-set="stayPlan" data-val="${o.id}" aria-pressed="${form.stayPlan === o.id}">${esc(o.label)}</button>`
          ).join('')}</div>
        </div>

        <div class="p27-field">
          <span class="p27-field-label">2. 你在荷兰最关心哪方面的问题？</span>
          <div class="p27-chips">${TOP_PRIORITIES.map(o =>
            `<button type="button" class="p27-chip ${form.topPriority === o.id ? 'active' : ''}" data-p27-set="topPriority" data-val="${o.id}" aria-pressed="${form.topPriority === o.id}">${esc(o.label)}</button>`
          ).join('')}</div>
        </div>

        <div class="p27-field">
          <label class="p27-field-label" for="p27VoiceInput">3. 补充一句你的想法（选填，120 字以内）</label>
          <input id="p27VoiceInput" class="p27-voice-input" type="text" maxlength="120" value="${esc(form.voiceNote || '')}" placeholder="例如：工作四年准备买房，最希望税制和居留规定别频繁变动（别写姓名或公司）" />
        </div>

        ${statusMsg ? `<p class="p27-status-msg ${statusIsError ? 'is-error' : ''}" role="status">${esc(statusMsg)}</p>` : ''}

        <div class="p27-pulse-form-ops">
          <button type="button" class="primary-btn" data-p27-submit ${submitting || !canSubmit ? 'disabled' : ''}>
            ${submitting ? '提交中…' : form.submitted ? '更新我的回答' : '提交并看统计'}
          </button>
          <button type="button" class="outline-btn" data-p27-poster>${ICON_SHARE}<span>生成分享图</span></button>
        </div>
      </section>

      ${renderPulseDashboard()}
    </div>`;
  }

  function render() {
    const daysTo2027 = daysUntilAmsterdam(KEY_DATES.taxEffective);
    dialog.innerHTML = `<header class="p27-sheet-head">
      <div class="p27-sheet-title-wrap">
        <span class="p27-sheet-eyebrow">2027 荷兰新规核对${daysTo2027 > 0 ? ` · 距 1.1 还有 ${daysTo2027} 天` : ''}</span>
        <h2>${step === 'form' ? '先选一下你的情况' : '和你有关的 2027 变动'}</h2>
      </div>
      <button type="button" class="p27-close-btn" data-p27-close aria-label="关闭">✕</button>
    </header>
    <div class="p27-sheet-body">
      ${step === 'form' ? renderFormStep() : renderResultStep()}
    </div>
    ${step === 'result' ? `<footer class="p27-sheet-foot">
      <button type="button" class="primary-btn p27-foot-poster" data-p27-poster>${ICON_SHARE}<span>生成 2027 分享图</span></button>
      <a class="outline-btn p27-foot-voices" href="/voices" target="_blank" rel="noopener">English / NL ${ICON_EXT}</a>
    </footer>` : ''}`;
  }

  async function handleSubmitPulse() {
    if (submitting || !form.stayPlan || !form.topPriority) return;
    const input = dialog.querySelector('#p27VoiceInput');
    if (input) form.voiceNote = input.value.trim().slice(0, 120);
    submitting = true;
    statusMsg = '';
    statusIsError = false;
    render();
    try {
      const res = await policyApi('submitPolicyPulse', 'POST', {
        topic: POLICY_TOPIC_ID,
        clientId: getClientId(),
        status: form.status,
        city: form.city,
        ruling: form.ruling,
        incomeBand: form.ruling === 'post2024' ? form.incomeBand : 'under45',
        stayPlan: form.stayPlan,
        topPriority: form.topPriority,
        voiceNote: form.voiceNote || '',
      });
      form.submitted = true;
      form.checked = true;
      saveLocalPolicyState(form, storage);
      syncFromPulse(res);
      hooks.onSubmit?.(res);
      statusIsError = false;
      statusMsg = '✓ 已计入匿名统计。';
      hooks.toast?.('已提交匿名统计');
    } catch (err) {
      statusIsError = true;
      statusMsg = err?.message || '提交失败，请稍后重试';
    } finally {
      submitting = false;
      render();
      if (form.submitted) {
        requestAnimationFrame(() => {
          dialog.querySelector('#p27LiveBoard')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    }
  }

  async function handleToggleReminder() {
    if (togglingReminder) return;
    if (!getToken()) {
      const ok = await hooks.requireAuth?.('验证邮箱后，我们会在 2027 年 2 月寄发选票卡前发一封中文投票说明提醒你');
      if (!ok) return;
    }
    togglingReminder = true;
    render();
    try {
      const res = await policyApi('toggleVoteReminder', 'POST', {
        topic: VOTE_REMINDER_TOPIC_ID,
        city: form.city,
        status: form.status,
      });
      pulseData = {
        ...(pulseData || {}),
        hasReminder: Boolean(res.subscribed),
        voteReminders: Number(res.voteReminders || 0),
      };
      hooks.onPulseUpdate?.(pulseData);
      hooks.onVoteReminder?.(Boolean(res.subscribed));
      hooks.toast?.(res.subscribed ? '已设好 2027 年 2 月选票提醒' : '已取消选票提醒');
    } catch (err) {
      hooks.toast?.(err?.message || '设置提醒失败，请重试');
    } finally {
      togglingReminder = false;
      render();
    }
  }

  overlay.addEventListener('click', e => {
    if (e.target === overlay || e.target.closest('[data-p27-close]')) {
      close();
      return;
    }
    const setBtn = e.target.closest('[data-p27-set]');
    if (setBtn) {
      const key = setBtn.dataset.p27Set;
      const val = setBtn.dataset.val;
      const input = dialog.querySelector('#p27VoiceInput');
      if (input) form.voiceNote = input.value;
      form[key] = val;
      saveLocalPolicyState(form, storage);
      render();
      return;
    }
    if (e.target.closest('[data-p27-generate]')) {
      form.checked = true;
      saveLocalPolicyState(form, storage);
      step = 'result';
      render();
      const bodyEl = dialog.querySelector('.p27-sheet-body');
      if (bodyEl) bodyEl.scrollTop = 0;
      return;
    }
    if (e.target.closest('[data-p27-edit]')) {
      step = 'form';
      statusMsg = '';
      statusIsError = false;
      render();
      const bodyEl = dialog.querySelector('.p27-sheet-body');
      if (bodyEl) bodyEl.scrollTop = 0;
      return;
    }
    if (e.target.closest('[data-p27-submit]')) {
      handleSubmitPulse();
      return;
    }
    if (e.target.closest('[data-p27-remind]')) {
      handleToggleReminder();
      return;
    }
    if (e.target.closest('[data-p27-poster]')) {
      const evaluation = evaluatePolicy2027(form);
      hooks.onSharePoster?.({
        evaluation,
        pulse: pulseData,
        shareCopy: policyShareCopy({ evaluation, pulse: pulseData, origin: location.origin }),
      });
    }
  });

  dialog.addEventListener('input', e => {
    if (e.target?.id === 'p27VoiceInput') {
      form.voiceNote = e.target.value.slice(0, 120);
      saveLocalPolicyState(form, storage);
    }
  });

  document.addEventListener('keydown', e => {
    if (!overlay.hidden && e.key === 'Escape') close();
  });

  return {
    open,
    close,
    refreshPulse,
    getPulse: () => pulseData,
  };
}
