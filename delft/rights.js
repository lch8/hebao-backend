// Interactive Dutch illustrated visual guide (/rights — "荷兰图鉴").
// Floating 45-degree isometric Delft diorama + 4 bespoke interactive explainers.
import { escapeHtml as esc } from './activity-view.js';
import {
  DIORAMA_IMAGE,
  EDU_NODES,
  EDU_STAPELEN_ROUTES,
  HEALTH_STEPS,
  POLITICS_STAGES,
  POLITICS_TIERS,
  RIGHTS_CHECKED_ON,
  TOPICS,
  WORK_LIFE_TABS,
  getTopicById,
  rightsShareCopy,
} from './rights-data.js';
import { readLocalPolicyState } from './policy-2027.js';

const TOPIC_KEY = 'hebao_atlas_topic_v1';
const VISITED_KEY = 'hebao_atlas_visited_v1';

const ICON_LINK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const ICON_SPARK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';

function readSavedTopic(storage) {
  try {
    const raw = storage?.getItem?.(TOPIC_KEY);
    if (raw && TOPICS.some(t => t.id === raw)) return raw;
  } catch {}
  return 'education';
}

function readVisited(storage, initialId) {
  const set = new Set([initialId]);
  try {
    const raw = JSON.parse(storage?.getItem?.(VISITED_KEY) || '[]');
    if (Array.isArray(raw)) {
      for (const id of raw) {
        if (typeof id === 'string' && TOPICS.some(t => t.id === id)) set.add(id);
      }
    }
  } catch {}
  return set;
}

function inferPoliticsStage(storage) {
  const local2027 = readLocalPolicyState(storage);
  if (local2027?.checked) {
    if (local2027.status === 'citizen') return 'citizen';
    if (local2027.status === 'pr_family') return 'over5';
  }
  return 'under5';
}

export function mountRightsMap(root, storage, hooks = {}) {
  if (!root) return null;

  let activeTopicId = readSavedTopic(storage);
  let visited = readVisited(storage, activeTopicId);

  // Per-explainer interactive states
  let eduNodeId = 'havo';
  let showStapelen = true;
  let politicsStage = inferPoliticsStage(storage);
  let politicsTierId = 'waterschap';
  let healthStepId = 'gp';
  let workLifeTabId = 'work';

  function saveVisited() {
    try { storage?.setItem?.(VISITED_KEY, JSON.stringify([...visited])); } catch {}
  }

  function renderEducationDiagram() {
    const active = EDU_NODES[eduNodeId] || EDU_NODES.havo;
    const related = new Set([
      active.id,
      ...(active.prev || []),
      ...(active.next || []),
      ...(showStapelen ? (active.stapelen || []) : []),
    ]);

    const nodeCard = (id, stepUpHint = '') => {
      const n = EDU_NODES[id];
      const isSelected = id === active.id;
      const isRelated = related.has(id);
      return `<button type="button" class="edu-node ${isSelected ? 'is-selected' : ''} ${isRelated ? 'is-related' : 'is-dim'} ${n.stage === 'base' ? 'is-base' : ''}" data-edu-node="${esc(id)}" aria-pressed="${isSelected}">
        <span class="edu-node-top">
          <strong lang="nl">${esc(n.name)}</strong>
          <small>${esc(n.age)}</small>
        </span>
        <span class="edu-node-zh">${esc(n.zh)}</span>
        ${showStapelen && stepUpHint ? `<span class="edu-step-badge">↑ ${esc(stepUpHint)}</span>` : ''}
      </button>`;
    };

    const stapelenStrip = showStapelen
      ? `<div class="edu-stapelen-bar">
          <span class="edu-stapelen-head">叠梯升学（Stapelen）四条常见跳级通道</span>
          <div class="edu-stapelen-grid">
            ${EDU_STAPELEN_ROUTES.map(r => `<div class="edu-stapelen-item">
              <strong>${esc(r.from)} → ${esc(r.to)}</strong>
              <span>${esc(r.desc)}</span>
            </div>`).join('')}
          </div>
        </div>`
      : '';

    return `<div class="exp-diagram is-edu">
      <div class="diag-head">
        <div>
          <span class="diag-kicker">交互路径图 · 点击任意节点查看衔接</span>
          <h3>4 岁到 22 岁：荷兰分轨与叠梯路线</h3>
        </div>
        <button type="button" class="diag-toggle-btn ${showStapelen ? 'active' : ''}" data-edu-stapelen aria-pressed="${showStapelen}">
          ${ICON_SPARK}<span>${showStapelen ? '已显示叠梯升学' : '显示叠梯升学'}</span>
        </button>
      </div>

      <div class="edu-flow" role="group" aria-label="荷兰教育阶段节点">
        <div class="edu-col">
          <span class="edu-col-label">4–12 岁 · 基础教育</span>
          ${nodeCard('basis')}
        </div>
        <div class="edu-arrow-col" aria-hidden="true">→</div>
        <div class="edu-col">
          <span class="edu-col-label">12–18 岁 · 中学三轨</span>
          <div class="edu-stack">
            ${nodeCard('vwo')}
            ${nodeCard('havo', '毕业可转 VWO 5')}
            ${nodeCard('vmbo', 'TL 可升 HAVO 4')}
          </div>
        </div>
        <div class="edu-arrow-col" aria-hidden="true">→</div>
        <div class="edu-col">
          <span class="edu-col-label">16–22+ 岁 · 高等与职业</span>
          <div class="edu-stack">
            ${nodeCard('wo')}
            ${nodeCard('hbo', '大一 P 可转 WO')}
            ${nodeCard('mbo', '4 级可升 HBO')}
          </div>
        </div>
      </div>

      <div class="diag-detail">
        <div class="diag-detail-head">
          <strong lang="nl">${esc(active.name)} · ${esc(active.zh)}</strong>
          <span>${esc(active.age)}</span>
        </div>
        <p>${esc(active.note)}</p>
      </div>

      ${stapelenStrip}
    </div>`;
  }

  function renderPoliticsDiagram() {
    const activeTier = POLITICS_TIERS.find(t => t.id === politicsTierId) || POLITICS_TIERS[1];
    const unlockedCount = POLITICS_TIERS.filter(t => t.unlock.includes(politicsStage)).length;

    return `<div class="exp-diagram is-pol">
      <div class="diag-head">
        <div>
          <span class="diag-kicker">交互层级图 · 切换居留状态看哪些层级亮灯</span>
          <h3>荷兰五层决策结构（当前已解锁 ${unlockedCount} / 5 层）</h3>
        </div>
      </div>

      <div class="diag-pills" role="group" aria-label="选择你的居留状态">
        ${POLITICS_STAGES.map(s => `<button type="button" class="diag-pill ${s.id === politicsStage ? 'active' : ''}" data-pol-stage="${esc(s.id)}" aria-pressed="${s.id === politicsStage}">${esc(s.label)}</button>`).join('')}
      </div>

      <div class="pol-ladder" role="group" aria-label="荷兰五层政治与参与结构">
        ${[...POLITICS_TIERS].reverse().map(t => {
          const unlocked = t.unlock.includes(politicsStage);
          const selected = t.id === activeTier.id;
          return `<button type="button" class="pol-tier ${unlocked ? 'is-unlocked' : 'is-locked'} ${selected ? 'is-selected' : ''}" data-pol-tier="${esc(t.id)}" aria-pressed="${selected}">
            <div class="pol-tier-main">
              <span class="pol-tier-lvl">${esc(t.level)}</span>
              <strong>${esc(t.name)}</strong>
            </div>
            <span class="pol-tier-status">${esc(t.statusByStage[politicsStage])}</span>
          </button>`;
        }).join('')}
      </div>

      <div class="diag-detail">
        <div class="diag-detail-head">
          <strong>${esc(activeTier.name)}</strong>
          <span>${esc(activeTier.statusByStage[politicsStage])}</span>
        </div>
        <p>${esc(activeTier.desc)}</p>
      </div>
    </div>`;
  }

  function renderHealthDiagram() {
    const active = HEALTH_STEPS.find(s => s.id === healthStepId) || HEALTH_STEPS[1];

    return `<div class="exp-diagram is-health">
      <div class="diag-head">
        <div>
          <span class="diag-kicker">交互分流图 · 点击每个环节看是否扣 €385 自付额</span>
          <h3>在荷兰生病先找谁？哪些免费、哪些扣自付额</h3>
        </div>
      </div>

      <div class="hlth-flow" role="group" aria-label="荷兰医疗分流环节">
        ${HEALTH_STEPS.map(s => {
          const selected = s.id === active.id;
          return `<button type="button" class="hlth-node ${selected ? 'is-selected' : ''}" data-health-step="${esc(s.id)}" aria-pressed="${selected}">
            <span class="hlth-num">${esc(s.step)}</span>
            <strong>${esc(s.name)}</strong>
            <span class="hlth-cost tone-${esc(s.costTone)}">${esc(s.costTag)}</span>
          </button>`;
        }).join('')}
      </div>

      <div class="diag-detail">
        <div class="diag-detail-head">
          <strong>${esc(active.name)}</strong>
          <span>${esc(active.costTag)}</span>
        </div>
        <p class="diag-when">适用情况：${esc(active.when)}</p>
        <p>${esc(active.detail)}</p>
      </div>
    </div>`;
  }

  function renderWorkLifeDiagram() {
    const tab = WORK_LIFE_TABS.find(t => t.id === workLifeTabId) || WORK_LIFE_TABS[0];

    const rulerHtml = Array.isArray(tab.ruler)
      ? `<div class="wws-ruler" aria-label="WWS 租金计分区间">
          ${tab.ruler.map(seg => `<div class="wws-seg tone-${esc(seg.tone)}">
            <strong>${esc(seg.range)}</strong>
            <span>${esc(seg.label)}</span>
          </div>`).join('')}
        </div>`
      : '';

    return `<div class="exp-diagram is-wl">
      <div class="diag-head">
        <div>
          <span class="diag-kicker">切换视角 · 一次只看一类生活规则</span>
          <h3>${esc(tab.headline)}</h3>
        </div>
        <div class="diag-pills is-compact" role="tablist" aria-label="切换职场、租房或文化">
          ${WORK_LIFE_TABS.map(t => `<button type="button" class="diag-pill ${t.id === tab.id ? 'active' : ''}" data-wl-tab="${esc(t.id)}" role="tab" aria-selected="${t.id === tab.id}">${esc(t.label)}</button>`).join('')}
        </div>
      </div>

      ${rulerHtml}

      <div class="wl-grid ${tab.points.length === 4 ? 'is-four' : ''}">
        ${tab.points.map(pt => `<div class="wl-item">
          <strong>${esc(pt.k)}</strong>
          <p>${esc(pt.v)}</p>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function renderDiagramFor(topicId) {
    if (topicId === 'education') return renderEducationDiagram();
    if (topicId === 'politics') return renderPoliticsDiagram();
    if (topicId === 'health') return renderHealthDiagram();
    return renderWorkLifeDiagram();
  }

  function renderLinkBtn(lk) {
    const cls = `exp-link-btn${lk.primary ? ' is-primary' : ''}`;
    if (lk.href) {
      return `<a class="${cls}" href="${esc(lk.href)}" target="_blank" rel="noopener noreferrer">${esc(lk.label)} ↗</a>`;
    }
    const act = lk.action || {};
    return `<button type="button" class="${cls}" data-rt-act="${esc(act.type || '')}" data-rt-arg="${esc(act.id || act.mode || '')}">${esc(lk.label)} →</button>`;
  }

  function render() {
    const topic = getTopicById(activeTopicId);
    const idx = TOPICS.findIndex(t => t.id === topic.id);
    const nextTopic = TOPICS[(idx + 1) % TOPICS.length];
    const visitedCount = TOPICS.filter(t => visited.has(t.id)).length;

    const pinsHtml = TOPICS.map(t => {
      const active = t.id === topic.id;
      const seen = visited.has(t.id);
      return `<button type="button" class="dio-pin ${active ? 'active' : ''} ${seen ? 'is-seen' : ''}" style="left:${t.pin.x}%;top:${t.pin.y}%" data-dio-topic="${esc(t.id)}" aria-pressed="${active}">
        <span class="dio-pin-dot" aria-hidden="true"></span>
        <span>${esc(t.shortName)}</span>
      </button>`;
    }).join('');

    const tabsHtml = TOPICS.map(t => {
      const active = t.id === topic.id;
      return `<button type="button" class="dio-tab ${active ? 'active' : ''}" data-dio-topic="${esc(t.id)}" role="tab" aria-selected="${active}">
        <strong>${esc(t.shortName)}</strong>
        <span>${esc(t.badge)}</span>
      </button>`;
    }).join('');

    root.innerHTML = `<div class="rt-shell">
      <section class="dio-hero" aria-labelledby="dioHeading">
        <div class="dio-head">
          <div>
            <span class="dio-kicker">荷兰图鉴 · 互动科普</span>
            <h1 id="dioHeading" class="dio-title">点开微缩街区，看懂荷兰怎么运转</h1>
          </div>
          <span class="dio-progress ${visitedCount === TOPICS.length ? 'is-all' : ''}">已逛 ${visitedCount} / ${TOPICS.length}</span>
        </div>

        <div class="dio-stage">
          <img class="dio-img" src="${esc(DIORAMA_IMAGE)}" alt="45度微缩立体荷兰运河街区插画，包含校园、市政厅、诊所与运河商业街四个区域" width="1152" height="864" decoding="async" />
          <div class="dio-pins" role="group" aria-label="选择街区区域">${pinsHtml}</div>
        </div>

        <div class="dio-tabs" role="tablist" aria-label="科普专题切换">
          ${tabsHtml}
        </div>
      </section>

      <article class="exp-card" id="expStage" aria-labelledby="expTitle">
        <header class="exp-head">
          <div class="exp-head-copy">
            <span class="exp-en" lang="nl">${esc(topic.enTag)} · ${esc(topic.shortName)}</span>
            <h2 id="expTitle">${esc(topic.question)}</h2>
            <p>${esc(topic.summary)}</p>
          </div>
          <button type="button" class="exp-next-btn" data-dio-topic="${esc(nextTopic.id)}">下一站 · ${esc(nextTopic.shortName)} →</button>
        </header>

        ${renderDiagramFor(topic.id)}

        <div class="exp-cards">
          ${topic.cards.map(c => `<section class="exp-mini-card">
            <h3>${esc(c.title)}</h3>
            <p>${esc(c.body)}</p>
          </section>`).join('')}
        </div>

        <div class="exp-links">
          ${topic.links.map(renderLinkBtn).join('')}
        </div>
      </article>

      <footer class="rt-foot-bar">
        <p class="rt-foot-note">条文与制度核对于 ${esc(RIGHTS_CHECKED_ON)} · 觉得讲得清楚，欢迎发给刚来或常住荷兰的朋友</p>
        <div class="rt-foot-actions">
          <button type="button" class="primary-btn rt-share-btn" data-rt-share>${ICON_LINK}<span>复制图鉴链接</span></button>
          <button type="button" class="outline-btn rt-guide-btn" data-rt-act="guides" data-rt-arg="">办事指南与模板 →</button>
        </div>
      </footer>
    </div>`;
  }

  root.addEventListener('click', e => {
    const topicBtn = e.target.closest('[data-dio-topic]');
    if (topicBtn) {
      const next = topicBtn.dataset.dioTopic;
      if (next && TOPICS.some(t => t.id === next)) {
        const fromNextBtn = Boolean(topicBtn.closest('.exp-next-btn'));
        activeTopicId = next;
        visited.add(next);
        try { storage?.setItem?.(TOPIC_KEY, next); } catch {}
        saveVisited();
        render();
        if (fromNextBtn) {
          root.querySelector('#expStage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      return;
    }

    const eduNode = e.target.closest('[data-edu-node]');
    if (eduNode) {
      const id = eduNode.dataset.eduNode;
      if (EDU_NODES[id] && id !== eduNodeId) {
        eduNodeId = id;
        render();
      }
      return;
    }

    if (e.target.closest('[data-edu-stapelen]')) {
      showStapelen = !showStapelen;
      render();
      return;
    }

    const polStage = e.target.closest('[data-pol-stage]');
    if (polStage) {
      const next = polStage.dataset.polStage;
      if (next && next !== politicsStage) {
        politicsStage = next;
        render();
      }
      return;
    }

    const polTier = e.target.closest('[data-pol-tier]');
    if (polTier) {
      const next = polTier.dataset.polTier;
      if (next && next !== politicsTierId) {
        politicsTierId = next;
        render();
      }
      return;
    }

    const hStep = e.target.closest('[data-health-step]');
    if (hStep) {
      const next = hStep.dataset.healthStep;
      if (next && next !== healthStepId) {
        healthStepId = next;
        render();
      }
      return;
    }

    const wlTab = e.target.closest('[data-wl-tab]');
    if (wlTab) {
      const next = wlTab.dataset.wlTab;
      if (next && next !== workLifeTabId) {
        workLifeTabId = next;
        render();
      }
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
      hooks.onCopyText?.(copy, '荷兰图鉴链接已复制');
    }
  });

  return {
    open(topicId = '') {
      if (topicId && TOPICS.some(t => t.id === topicId)) {
        activeTopicId = topicId;
        visited.add(topicId);
        saveVisited();
      }
      render();
    },
    refresh() {
      render();
    },
  };
}
