// Practical rights & civic action guides UI (Delftware Modern Editorial).
// Client-side letter templates never send personal inputs to the server.
import { escapeHtml as esc } from './activity-view.js';
import {
  GUIDES,
  GUIDE_CATEGORIES,
  GUIDES_CHECKED_ON,
  getGuideById,
  guideShareCopy,
} from './guides-data.js';
import {
  ICON_CHAT,
  ICON_THUMB,
  fetchEngagementBatch,
  getCachedEngagement,
  mountCommentThread,
  toggleReaction,
} from './engage.js';

const ICON_COPY = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const ICON_LINK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const ICON_MIC = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>';
const ICON_BELL = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';

export function mountGuides(root, hooks = {}) {
  if (!root) return null;

  let activeCategory = 'all';
  let activeGuideId = '';
  let engagementLoaded = false;
  // In-memory only per session: never persisted to localStorage or sent to backend.
  const draftState = new Map(); // guideId -> { lang, values: {}, customText: string | null }

  // Create overlay lazily once in document.body so fixed positioning works cleanly across tabs.
  const overlay = document.createElement('div');
  overlay.className = 'gd-sheet-overlay';
  overlay.id = 'guideSheetOverlay';
  overlay.hidden = true;
  overlay.innerHTML = '<div class="gd-sheet" role="dialog" aria-modal="true" aria-labelledby="gdSheetTitle"></div>';
  document.body.appendChild(overlay);
  const sheet = overlay.querySelector('.gd-sheet');

  function getDraft(guide) {
    let d = draftState.get(guide.id);
    if (!d) {
      d = {
        lang: guide.template?.defaultLang || 'nl',
        values: {},
        customText: null,
      };
      draftState.set(guide.id, d);
    }
    return d;
  }

  function currentTemplateText(guide) {
    if (!guide?.template) return '';
    const d = getDraft(guide);
    if (typeof d.customText === 'string') return d.customText;
    return guide.template.buildText(d.values, d.lang);
  }

  function renderGrid() {
    const list = activeCategory === 'all'
      ? GUIDES
      : GUIDES.filter(g => g.category === activeCategory);

    const filterHtml = `<div class="gd-toolbar">
      <div class="gd-cats" role="group" aria-label="按主题筛选办事指南">
        ${GUIDE_CATEGORIES.map(c => `<button type="button" class="category-chip ${activeCategory === c.id ? 'active' : ''}" data-gd-cat="${esc(c.id)}" aria-pressed="${activeCategory === c.id}">${esc(c.label)}</button>`).join('')}
      </div>
      <span class="gd-checked-note">条款核对于 ${esc(GUIDES_CHECKED_ON)}</span>
    </div>`;

    const cardsHtml = list.map(g => {
      const eng = getCachedEngagement('guide', g.id);
      const helpful = Number(eng.reactions?.helpful || 0);
      const comments = Number(eng.comments || 0);
      const statsHtml = [
        helpful > 0 ? `<span class="gd-stat" data-gd-stat-helpful="${esc(g.id)}">${ICON_THUMB}${helpful}</span>` : `<span class="gd-stat" data-gd-stat-helpful="${esc(g.id)}" hidden></span>`,
        comments > 0 ? `<span class="gd-stat" data-gd-stat-comments="${esc(g.id)}">${ICON_CHAT}${comments}</span>` : `<span class="gd-stat" data-gd-stat-comments="${esc(g.id)}" hidden></span>`,
      ].join('');
      return `<article class="gd-card" data-gd-open="${esc(g.id)}" tabindex="0" role="button" aria-label="查看指南：${esc(g.title)}">
        <div class="gd-card-top">
          <span class="gd-cat-label">${esc(g.categoryLabel)}</span>
          <span class="gd-badge tone-${esc(g.tone)}">${esc(g.keyDeadline)}</span>
        </div>
        <h3 class="gd-card-title">${esc(g.title)}</h3>
        <p class="gd-card-summary">${esc(g.summary)}</p>
        <div class="gd-card-foot">
          <div class="gd-card-meta">
            ${g.hasTemplateLabel ? `<span class="gd-tpl-pill">${esc(g.hasTemplateLabel)}</span>` : ''}
            ${statsHtml}
          </div>
          <span class="gd-open-cta">查看步骤 →</span>
        </div>
      </article>`;
    }).join('');

    root.innerHTML = `<div class="gd-wrap">
      ${filterHtml}
      <div class="gd-grid">${cardsHtml}</div>
    </div>`;
  }

  function syncCardStats(guideId) {
    const eng = getCachedEngagement('guide', guideId);
    const helpful = Number(eng.reactions?.helpful || 0);
    const comments = Number(eng.comments || 0);
    const hEl = root.querySelector(`[data-gd-stat-helpful="${CSS.escape(guideId)}"]`);
    if (hEl) {
      hEl.hidden = helpful <= 0;
      hEl.innerHTML = helpful > 0 ? `${ICON_THUMB}${helpful}` : '';
    }
    const cEl = root.querySelector(`[data-gd-stat-comments="${CSS.escape(guideId)}"]`);
    if (cEl) {
      cEl.hidden = comments <= 0;
      cEl.innerHTML = comments > 0 ? `${ICON_CHAT}${comments}` : '';
    }
    if (activeGuideId === guideId && !overlay.hidden) {
      syncSheetHelpfulBtn(guideId);
    }
  }

  function syncSheetHelpfulBtn(guideId) {
    const btn = sheet.querySelector('[data-gd-helpful]');
    if (!btn) return;
    const eng = getCachedEngagement('guide', guideId);
    const helpful = Number(eng.reactions?.helpful || 0);
    const active = eng.mine.has('helpful');
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.innerHTML = `${ICON_THUMB}<span>${active ? '已标记有用' : '对我有用'}${helpful > 0 ? ` (${helpful})` : ''}</span>`;
  }

  function renderSheet(guide) {
    const eng = getCachedEngagement('guide', guide.id);
    const helpful = Number(eng.reactions?.helpful || 0);
    const helpfulActive = eng.mine.has('helpful');
    const draft = getDraft(guide);

    const stepsHtml = `<section class="gd-section">
      <div class="gd-section-head">
        <h3>办理步骤</h3>
        <span class="gd-badge tone-${esc(guide.tone)}">${esc(guide.keyDeadline)}</span>
      </div>
      <ol class="gd-steps">
        ${guide.steps.map((s, idx) => `<li>
          <span class="gd-step-num" aria-hidden="true">${idx + 1}</span>
          <div class="gd-step-body">
            <strong>${esc(s.title)}</strong>
            <p>${esc(s.body)}</p>
          </div>
        </li>`).join('')}
      </ol>
    </section>`;

    let toolHtml = '';
    if (guide.template) {
      const tpl = guide.template;
      const langTabs = tpl.langs.length > 1
        ? `<div class="gd-lang-switch" role="group" aria-label="切换信函语言">
            ${tpl.langs.map(l => `<button type="button" class="${draft.lang === l.id ? 'active' : ''}" data-gd-lang="${esc(l.id)}" aria-pressed="${draft.lang === l.id}">${esc(l.label)}</button>`).join('')}
          </div>`
        : '';
      const fieldsHtml = `<div class="gd-field-grid">
        ${tpl.fields.map(f => `<label class="gd-field">
          <span>${esc(f.label)}</span>
          <input type="text" data-gd-field="${esc(f.key)}" value="${esc(draft.values[f.key] || '')}" placeholder="${esc(f.placeholder)}" autocomplete="off" />
        </label>`).join('')}
      </div>`;
      const textVal = currentTemplateText(guide);
      toolHtml = `<section class="gd-section is-template">
        <div class="gd-section-head">
          <h3>${esc(tpl.title)}</h3>
          ${langTabs}
        </div>
        <p class="gd-tpl-note">${esc(tpl.note)} <span class="gd-privacy-tag">仅在本地生成，不上传服务器</span></p>
        ${fieldsHtml}
        <div class="gd-output-wrap">
          <textarea class="gd-tpl-output" id="gdTemplateOutput" rows="10" aria-label="生成的文本草稿">${esc(textVal)}</textarea>
        </div>
        <div class="gd-tpl-actions">
          <button type="button" class="primary-btn gd-btn-pill" data-gd-copy-tpl>${ICON_COPY}<span>复制文本</span></button>
          <button type="button" class="outline-btn gd-btn-pill" data-gd-reset-tpl>清空填写</button>
        </div>
      </section>`;
    } else if (Array.isArray(guide.checklist) && guide.checklist.length) {
      toolHtml = `<section class="gd-section is-checklist">
        <div class="gd-section-head">
          <h3>投票前核对清单</h3>
        </div>
        <ul class="gd-checklist">
          ${guide.checklist.map(item => `<li>${esc(item)}</li>`).join('')}
        </ul>
      </section>`;
    }

    const linksHtml = `<section class="gd-section">
      <div class="gd-section-head"><h3>官方与免费渠道</h3></div>
      <div class="gd-links">
        ${guide.officialLinks.map(lk => `<a class="gd-link-row" href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer">
          <div class="gd-link-copy">
            <strong>${esc(lk.label)}</strong>
            <span>${esc(lk.note)}</span>
          </div>
          <span class="gd-link-arrow" aria-hidden="true">↗</span>
        </a>`).join('')}
      </div>
    </section>`;

    const quickActions = [];
    if (guide.speakScenarioId) {
      quickActions.push(`<button type="button" class="outline-btn gd-action-chip" data-gd-speak="${esc(guide.speakScenarioId)}">${ICON_MIC}<span>去情景对话先练一遍 →</span></button>`);
    }
    if (guide.openPolicyVote) {
      quickActions.push(`<button type="button" class="outline-btn gd-action-chip is-accent" data-gd-policy-vote>${ICON_BELL}<span>去预约 3.17 选票提醒 →</span></button>`);
    }
    if (guide.helpPrefill) {
      quickActions.push(`<button type="button" class="outline-btn gd-action-chip" data-gd-ask-help><span>发同城互助问问过来人</span></button>`);
    }
    const actionsHtml = quickActions.length
      ? `<section class="gd-section gd-cross-section">
          <div class="gd-section-head"><h3>顺手可以做</h3></div>
          <div class="gd-action-row">${quickActions.join('')}</div>
        </section>`
      : '';

    sheet.innerHTML = `
      <header class="gd-sheet-head">
        <div class="gd-sheet-title-wrap">
          <span class="gd-sheet-eyebrow">在荷办事指南 · ${esc(guide.categoryLabel)}</span>
          <h2 id="gdSheetTitle">${esc(guide.title)}</h2>
        </div>
        <button type="button" class="gd-close-btn" data-gd-close aria-label="关闭指南">✕</button>
      </header>
      <div class="gd-sheet-body">
        <div class="gd-sheet-stack">
          ${stepsHtml}
          ${toolHtml}
          ${linksHtml}
          ${actionsHtml}
          <section class="gd-section">
            <div id="gdCommentsHost"></div>
          </section>
          <p class="gd-disclaimer">以上整理自荷兰公开法规与官方说明（核对于 ${esc(GUIDES_CHECKED_ON)}），仅供参考，不构成正式法律或医疗意见。涉及具体个案纠纷，建议先联系免费法律咨询 Juridisch Loket 或对应官方机构。</p>
        </div>
      </div>
      <footer class="gd-sheet-foot">
        <button type="button" class="outline-btn gd-foot-helpful ${helpfulActive ? 'is-active' : ''}" data-gd-helpful aria-pressed="${helpfulActive}">
          ${ICON_THUMB}<span>${helpfulActive ? '已标记有用' : '对我有用'}${helpful > 0 ? ` (${helpful})` : ''}</span>
        </button>
        <button type="button" class="primary-btn gd-foot-share" data-gd-share>
          ${ICON_LINK}<span>复制指南链接</span>
        </button>
      </footer>
    `;

    const commentHost = sheet.querySelector('#gdCommentsHost');
    if (commentHost) {
      mountCommentThread(commentHost, {
        targetType: 'guide',
        targetId: guide.id,
        engagementType: 'guide',
        targetLabel: guide.title,
        title: '过来人补充经验',
        emptyText: '还没有过来人留言，如果你办过这件事，欢迎补充所在城市、实际耗时或踩坑点',
        placeholder: '补充你的城市、实际耗时或注意事项…',
        submitLabel: '发布经验',
        variant: 'roomy',
        requireAuth: hooks.requireAuth,
        onReport: hooks.onReport,
        toast: hooks.toast,
        onCountChange: () => syncCardStats(guide.id),
      });
    }
  }

  function openGuide(guideId, { updateUrl = true } = {}) {
    const guide = getGuideById(guideId);
    if (!guide) return false;
    activeGuideId = guide.id;
    overlay.hidden = false;
    document.body.classList.add('gd-open');
    renderSheet(guide);
    const bodyEl = sheet.querySelector('.gd-sheet-body');
    if (bodyEl) bodyEl.scrollTop = 0;
    if (updateUrl) hooks.onOpenGuide?.(guide.id);
    hooks.onTrackOpen?.(guide.id);
    return true;
  }

  function closeGuide({ updateUrl = true } = {}) {
    if (overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove('gd-open');
    activeGuideId = '';
    if (updateUrl) hooks.onCloseGuide?.();
  }

  async function ensureEngagement() {
    if (engagementLoaded) return;
    engagementLoaded = true;
    await fetchEngagementBatch('guide', GUIDES.map(g => g.id));
    for (const g of GUIDES) syncCardStats(g.id);
  }

  root.addEventListener('click', e => {
    const catBtn = e.target.closest('[data-gd-cat]');
    if (catBtn) {
      activeCategory = catBtn.dataset.gdCat || 'all';
      renderGrid();
      return;
    }
    const card = e.target.closest('[data-gd-open]');
    if (card) {
      openGuide(card.dataset.gdOpen, { updateUrl: true });
    }
  });

  root.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('[data-gd-open]');
    if (card) {
      e.preventDefault();
      openGuide(card.dataset.gdOpen, { updateUrl: true });
    }
  });

  overlay.addEventListener('click', async e => {
    if (e.target === overlay || e.target.closest('[data-gd-close]')) {
      closeGuide({ updateUrl: true });
      return;
    }
    const guide = getGuideById(activeGuideId);
    if (!guide) return;

    const langBtn = e.target.closest('[data-gd-lang]');
    if (langBtn && guide.template) {
      const nextLang = langBtn.dataset.gdLang;
      const draft = getDraft(guide);
      if (draft.lang !== nextLang) {
        draft.lang = nextLang;
        draft.customText = null;
        sheet.querySelectorAll('[data-gd-lang]').forEach(btn => {
          const active = btn.dataset.gdLang === nextLang;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        const out = sheet.querySelector('#gdTemplateOutput');
        if (out) out.value = currentTemplateText(guide);
      }
      return;
    }

    if (e.target.closest('[data-gd-copy-tpl]')) {
      const out = sheet.querySelector('#gdTemplateOutput');
      const text = out ? out.value : currentTemplateText(guide);
      hooks.onCopyText?.(text, '文本已复制，可直接粘贴到邮件或官方表格');
      hooks.onTrackCopy?.(guide.id);
      return;
    }

    if (e.target.closest('[data-gd-reset-tpl]') && guide.template) {
      const draft = getDraft(guide);
      draft.values = {};
      draft.customText = null;
      sheet.querySelectorAll('[data-gd-field]').forEach(inp => { inp.value = ''; });
      const out = sheet.querySelector('#gdTemplateOutput');
      if (out) out.value = currentTemplateText(guide);
      hooks.toast?.('已清空填写内容');
      return;
    }

    const speakBtn = e.target.closest('[data-gd-speak]');
    if (speakBtn) {
      const sid = speakBtn.dataset.gdSpeak;
      closeGuide({ updateUrl: false });
      hooks.onOpenSpeakScenario?.(sid);
      return;
    }

    if (e.target.closest('[data-gd-policy-vote]')) {
      closeGuide({ updateUrl: false });
      hooks.onOpenPolicyVote?.();
      return;
    }

    if (e.target.closest('[data-gd-ask-help]')) {
      const prefill = guide.helpPrefill;
      closeGuide({ updateUrl: false });
      if (prefill) hooks.onOpenHelpDraft?.(prefill);
      return;
    }

    if (e.target.closest('[data-gd-helpful]')) {
      try {
        await toggleReaction('guide', guide.id, 'helpful');
        syncCardStats(guide.id);
      } catch (err) {
        hooks.toast?.(err?.message || '操作失败，请稍后重试');
      }
      return;
    }

    if (e.target.closest('[data-gd-share]')) {
      const origin = hooks.getOrigin?.() || 'https://hebaogj.xyz';
      const copy = guideShareCopy(guide, { origin });
      hooks.onCopyText?.(copy, '指南链接与简介已复制');
      hooks.onTrackCopy?.(guide.id);
    }
  });

  overlay.addEventListener('input', e => {
    const guide = getGuideById(activeGuideId);
    if (!guide?.template) return;
    if (e.target.matches('[data-gd-field]')) {
      const key = e.target.dataset.gdField;
      const draft = getDraft(guide);
      draft.values[key] = e.target.value;
      draft.customText = null;
      const out = sheet.querySelector('#gdTemplateOutput');
      if (out) out.value = guide.template.buildText(draft.values, draft.lang);
      return;
    }
    if (e.target.id === 'gdTemplateOutput') {
      const draft = getDraft(guide);
      draft.customText = e.target.value;
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !overlay.hidden) {
      closeGuide({ updateUrl: true });
    }
  });

  renderGrid();

  return {
    show() {
      renderGrid();
      ensureEngagement();
    },
    openGuide,
    closeGuide,
    isOpen: () => !overlay.hidden,
  };
}
