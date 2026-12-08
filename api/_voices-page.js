// Standalone bilingual (EN / NL) Public Brief page for Dutch journalists, municipalities, universities & policymakers.
// Rendered server-side at /voices with live deduplicated Turso pulse data in Hebao's Delftware Modern Editorial style.
import {
  POLICY_CHECKED_ON, STATUS_OPTIONS, CITY_OPTIONS, STAY_PLANS, TOP_PRIORITIES, OFFICIAL_SOURCES,
} from '../delft/policy-2027-rules.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

const pct = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);

const toneColor = {
  sage: '#1e7559',
  blue: '#1c4b8f',
  clay: '#b85334',
  gold: '#c69135',
};

function renderBars(items, counts, total, lang) {
  return items.map(item => {
    const n = Number(counts?.[item.id] || 0);
    const p = pct(n, total);
    const label = lang === 'nl' ? (item.nl || item.label) : (item.en || item.label);
    const fill = toneColor[item.tone] || '#1c4b8f';
    return `<div class="vb-row">
      <div class="vb-head">
        <span class="vb-label">${esc(label)}</span>
        <span class="vb-num">${total >= 5 ? `${p}%` : `${n}`}<em>${total >= 5 ? ` (${n})` : ''}</em></span>
      </div>
      <div class="vb-track"><div class="vb-fill" style="width:${total > 0 ? Math.max(p, n > 0 ? 3 : 0) : 0}%;background:${fill}"></div></div>
    </div>`;
  }).join('');
}

function renderCityChips(byCity = {}, total = 0) {
  const entries = CITY_OPTIONS
    .map(c => ({ id: c.id, label: c.label, n: Number(byCity[c.id] || 0) }))
    .filter(c => c.n > 0)
    .sort((a, b) => b.n - a.n);
  if (!entries.length) {
    return `<p class="vb-muted" data-i18n-en="Live city breakdown appears automatically as respondents complete the checklist." data-i18n-nl="De verdeling per stad verschijnt automatisch zodra deelnemers de check invullen.">Live city breakdown appears automatically as respondents complete the checklist.</p>`;
  }
  return `<div class="vb-chips">${entries.map(c =>
    `<span class="vb-chip"><b>${esc(c.label)}</b><em>${total >= 5 ? `${pct(c.n, total)}% · ` : ''}${c.n}</em></span>`
  ).join('')}</div>`;
}

export function renderVoicesBriefHtml({
  pulse = null,
  origin = 'https://hebaogj.xyz',
  lang = 'en',
} = {}) {
  const cleanOrigin = String(origin || 'https://hebaogj.xyz').replace(/\/+$/, '');
  const initLang = lang === 'nl' ? 'nl' : 'en';
  const total = Number(pulse?.total || 0);
  const voteReminders = Number(pulse?.voteReminders || 0);
  const byStay = pulse?.byStay || {};
  const byPriority = pulse?.byPriority || {};
  const byStatus = pulse?.byStatus || {};
  const byCity = pulse?.byCity || {};
  const voices = Array.isArray(pulse?.recentVoices) ? pulse.recentVoices : [];

  const stayPct = pct(Number(byStay.stay || 0), total);
  const watchOrLeave = Number(byStay.watch || 0) + Number(byStay.reconsider || 0);
  const watchOrLeavePct = pct(watchOrLeave, total);
  const kmAndResearch = Number(byStatus.km || 0) + Number(byStatus.research || 0);
  const kmResearchPct = pct(kmAndResearch, total);

  const cityMap = Object.fromEntries(CITY_OPTIONS.map(c => [c.id, c.label]));
  const statusEnMap = Object.fromEntries(STATUS_OPTIONS.map(s => [s.id, s.en]));
  const statusNlMap = Object.fromEntries(STATUS_OPTIONS.map(s => [s.id, s.nl]));

  const updatedLabel = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Amsterdam',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const title = '2027 Policy Changes & Local Voting: Chinese Residents in the Netherlands | Hebao';
  const desc = total >= 5
    ? `Live anonymous poll (N=${total}) on how 2027 Dutch tax, residency and higher-education changes affect Chinese professionals, researchers and students in the Netherlands, plus voter info for 17 March 2027.`
    : 'Open anonymous poll tracking how 2027 Dutch tax, residency and higher-education changes affect Chinese residents in the Netherlands, alongside plain-language voter info for the 17 March 2027 elections.';

  const voicesHtml = voices.length
    ? `<div class="vb-voices">${voices.slice(0, 6).map(v => {
        const cLabel = cityMap[v.city] || 'Netherlands';
        const sEn = statusEnMap[v.status] || 'Resident';
        const sNl = statusNlMap[v.status] || 'Inwoner';
        return `<blockquote class="vb-quote">
          <p>${esc(v.text)}</p>
          <footer><span>${esc(cLabel)}</span> · <span data-i18n-en="${esc(sEn)}" data-i18n-nl="${esc(sNl)}">${esc(initLang === 'nl' ? sNl : sEn)}</span></footer>
        </blockquote>`;
      }).join('')}</div>`
    : `<p class="vb-muted" data-i18n-en="Anonymous notes from participants will appear here as responses come in." data-i18n-nl="Anonieme reacties van deelnemers verschijnen hier zodra ze binnenkomen.">Anonymous notes from participants will appear here as responses come in.</p>`;

  return `<!doctype html>
<html lang="${initLang}" data-lang="${initLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <meta name="theme-color" content="#f7f6f2" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(cleanOrigin)}/voices" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Hebao · 荷包" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(cleanOrigin)}/voices" />
  <meta property="og:image" content="${esc(cleanOrigin)}/delft/og-cover.jpg?v=20261128e" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="/delft/favicon.svg" type="image/svg+xml" />
  <style>
    :root {
      --bg: #f7f6f2; --surface: #ffffff; --surface-2: #f3f5f9;
      --ink: #111e33; --ink-2: #2d3f59; --muted: #52637a;
      --line: #e2e7f0; --blue: #1c4b8f; --blue-50: #eff4fb;
      --gold: #c69135; --gold-50: #fcf6e7; --sage: #1e7559; --sage-50: #ebf7f2;
      --clay: #b85334;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Noto Sans SC", system-ui, sans-serif;
      --serif: Georgia, "Times New Roman", "Noto Serif", serif;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: var(--sans); -webkit-font-smoothing: antialiased; }
    body { background-image: radial-gradient(900px 360px at 50% -120px, rgb(28 75 143 / .055), transparent 72%); }
    a { color: var(--blue); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .vb-top {
      position: sticky; top: 0; z-index: 20;
      background: rgb(247 246 242 / .94); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .vb-top-in {
      max-width: 820px; margin: 0 auto; padding: 12px 20px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .vb-brand { display: inline-flex; align-items: baseline; gap: 8px; color: var(--ink); font-weight: 800; font-size: 16px; letter-spacing: -.01em; }
    .vb-brand small { font-weight: 600; font-size: 12px; color: var(--muted); }
    .vb-top-ops { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .vb-lang { display: inline-flex; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); padding: 2px; }
    .vb-lang button {
      border: 0; background: transparent; color: var(--muted); font-size: 12px; font-weight: 700;
      padding: 4px 10px; border-radius: 999px; cursor: pointer;
    }
    .vb-lang button.active { background: var(--blue); color: #fff; }
    .vb-zh-link {
      font-size: 12.5px; font-weight: 700; color: var(--blue);
      padding: 5px 11px; border-radius: 999px; border: 1px solid #cbd9ee; background: var(--blue-50);
    }
    .vb-wrap { max-width: 820px; margin: 0 auto; padding: 34px 20px 64px; }
    .vb-kicker {
      display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700;
      letter-spacing: .06em; text-transform: uppercase; color: var(--blue); margin-bottom: 10px;
    }
    .vb-kicker::before { content: ""; width: 22px; height: 2px; background: var(--gold); display: inline-block; }
    h1 { font-family: var(--serif); font-size: clamp(26px, 4.2vw, 38px); line-height: 1.18; letter-spacing: -.015em; margin: 0 0 14px; font-weight: 700; }
    .vb-lead { font-size: 16px; line-height: 1.65; color: var(--ink-2); margin: 0 0 22px; max-width: 68ch; }
    .vb-meta {
      display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 12.5px; color: var(--muted);
      padding: 12px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
      font-variant-numeric: tabular-nums;
    }
    .vb-kpis {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 24px 0;
    }
    .vb-kpi {
      background: var(--surface); border: 1px solid var(--line); border-radius: 14px;
      padding: 15px 16px; box-shadow: 0 1px 2px rgb(15 31 58 / .04);
    }
    .vb-kpi strong {
      display: block; font-size: 26px; font-weight: 800; color: var(--blue);
      font-variant-numeric: tabular-nums; line-height: 1.15; margin-bottom: 4px;
    }
    .vb-kpi.is-gold strong { color: #9a6912; }
    .vb-kpi.is-sage strong { color: var(--sage); }
    .vb-kpi span { font-size: 12px; color: var(--muted); line-height: 1.35; display: block; }
    .vb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 18px; }
    .vb-card {
      background: var(--surface); border: 1px solid var(--line); border-radius: 16px;
      padding: 20px 22px; box-shadow: 0 1px 2px rgb(15 31 58 / .04);
    }
    .vb-card.is-full { grid-column: 1 / -1; }
    .vb-card.is-vote { border-color: #e7d4a5; background: linear-gradient(180deg, #fffdf8 0%, #fcf6e7 100%); }
    .vb-card h2 { font-family: var(--serif); font-size: 18.5px; margin: 0 0 6px; line-height: 1.3; }
    .vb-sub { font-size: 13px; color: var(--muted); margin: 0 0 16px; line-height: 1.5; }
    .vb-row { margin-bottom: 12px; }
    .vb-row:last-child { margin-bottom: 0; }
    .vb-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 13.5px; margin-bottom: 5px; }
    .vb-label { color: var(--ink-2); font-weight: 600; }
    .vb-num { font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .vb-num em { font-style: normal; font-weight: 500; color: var(--muted); font-size: 12px; }
    .vb-track { height: 7px; border-radius: 999px; background: var(--surface-2); overflow: hidden; }
    .vb-fill { height: 100%; border-radius: 999px; transition: width .3s ease; }
    .vb-chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .vb-chip {
      display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px;
      border-radius: 999px; border: 1px solid var(--line); background: var(--surface-2);
      font-size: 12.5px; font-variant-numeric: tabular-nums;
    }
    .vb-chip b { color: var(--ink); font-weight: 700; }
    .vb-chip em { font-style: normal; color: var(--muted); }
    .vb-voices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .vb-quote {
      margin: 0; padding: 14px 16px; border-radius: 12px; background: var(--surface-2);
      border-left: 3px solid var(--blue);
    }
    .vb-quote p { margin: 0 0 8px; font-size: 13.5px; line-height: 1.55; color: var(--ink); }
    .vb-quote footer { font-size: 12px; color: var(--muted); font-weight: 600; }
    .vb-muted { font-size: 13.5px; color: var(--muted); line-height: 1.6; margin: 0; }
    .vb-sources { list-style: none; padding: 0; margin: 12px 0 0; display: grid; gap: 7px; font-size: 13px; }
    .vb-sources li::before { content: "↗ "; color: var(--blue); font-weight: 700; }
    .vb-foot {
      margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
      font-size: 12.5px; color: var(--muted);
    }
    .vb-print-btn {
      border: 1px solid var(--line); background: var(--surface); color: var(--ink);
      font-size: 12.5px; font-weight: 600; padding: 6px 12px; border-radius: 999px; cursor: pointer;
    }
    [data-lang="en"] [data-only-nl], [data-lang="nl"] [data-only-en] { display: none !important; }
    @media (max-width: 700px) {
      .vb-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .vb-grid, .vb-voices { grid-template-columns: minmax(0, 1fr); }
      .vb-wrap { padding: 24px 16px 48px; }
    }
    @media print {
      .vb-top, .vb-print-btn { display: none !important; }
      body { background: #fff; }
      .vb-card, .vb-kpi { box-shadow: none; break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header class="vb-top">
    <div class="vb-top-in">
      <a class="vb-brand" href="/">荷包 · Hebao <small>NL 2027</small></a>
      <div class="vb-top-ops">
        <div class="vb-lang" role="group" aria-label="Language">
          <button type="button" class="${initLang === 'en' ? 'active' : ''}" data-set-lang="en">EN</button>
          <button type="button" class="${initLang === 'nl' ? 'active' : ''}" data-set-lang="nl">NL</button>
        </div>
        <a class="vb-zh-link" href="/2027">中文核对页 →</a>
      </div>
    </div>
  </header>

  <main class="vb-wrap">
    <div class="vb-kicker" data-i18n-en="Community Poll · Live Results" data-i18n-nl="Peiling · Actuele Cijfers">Community Poll · Live Results</div>
    <h1 data-i18n-en="2027 Policy Changes &amp; Local Voting: How Chinese Residents in the Netherlands Respond" data-i18n-nl="Beleidswijzigingen 2027 &amp; Stemmen: Hoe Chinese Inwoners in Nederland Reageren">2027 Policy Changes &amp; Local Voting: How Chinese Residents in the Netherlands Respond</h1>
    <p class="vb-lead" data-i18n-en="An open, anonymous poll among Chinese professionals, researchers, students and families in the Netherlands on the 2027 expat tax change (30% to 27%), the kennismigranten review and the higher-education debate — alongside plain-language voter information for 17 March 2027." data-i18n-nl="Een open, anonieme peiling onder Chinese professionals, onderzoekers, studenten en gezinnen in Nederland over de aanpassing van de expatregeling (van 30% naar 27% in 2027), de herziening van de kennismigrantenregeling en het hogeronderwijsdebat — samen met toegankelijke kiezersinformatie voor 17 maart 2027.">An open, anonymous poll among Chinese professionals, researchers, students and families in the Netherlands on the 2027 expat tax change (30% to 27%), the kennismigranten review and the higher-education debate — alongside plain-language voter information for 17 March 2027.</p>

    <div class="vb-meta">
      <span><strong data-i18n-en="Responses:" data-i18n-nl="Deelnemers:">Responses:</strong> N = ${total}</span>
      <span><strong data-i18n-en="Rules checked:" data-i18n-nl="Regels gecontroleerd:">Rules checked:</strong> ${POLICY_CHECKED_ON}</span>
      <span><strong data-i18n-en="Updated:" data-i18n-nl="Bijgewerkt:">Updated:</strong> ${esc(updatedLabel)} (CET)</span>
    </div>

    <section class="vb-kpis" aria-label="Key indicators">
      <div class="vb-kpi">
        <strong>${total}</strong>
        <span data-i18n-en="Unique anonymous responses" data-i18n-nl="Unieke anonieme inzendingen">Unique anonymous responses</span>
      </div>
      <div class="vb-kpi is-sage">
        <strong>${total >= 5 ? `${stayPct}%` : (byStay.stay || 0)}</strong>
        <span data-i18n-en="Plan to stay in the Netherlands" data-i18n-nl="Wil in Nederland blijven wonen">Plan to stay in the Netherlands</span>
      </div>
      <div class="vb-kpi is-gold">
        <strong>${total >= 5 ? `${watchOrLeavePct}%` : watchOrLeave}</strong>
        <span data-i18n-en="Waiting to see or considering leaving" data-i18n-nl="Afwachtend of overweegt vertrek">Waiting to see or considering leaving</span>
      </div>
      <div class="vb-kpi">
        <strong>${voteReminders}</strong>
        <span data-i18n-en="Signed up for 17 Mar 2027 voter reminder" data-i18n-nl="Aangemeld voor stemherinnering 17 mrt 2027">Signed up for 17 Mar 2027 voter reminder</span>
      </div>
    </section>

    <section class="vb-grid">
      <article class="vb-card">
        <h2 data-i18n-en="Plans for the Next 2–3 Years" data-i18n-nl="Plannen voor de Komende 2–3 Jaar">Plans for the Next 2–3 Years</h2>
        <p class="vb-sub" data-i18n-en="Whether respondents plan to stay in the Netherlands." data-i18n-nl="Of deelnemers van plan zijn in Nederland te blijven.">Whether respondents plan to stay in the Netherlands.</p>
        <div data-only-en>${renderBars(STAY_PLANS, byStay, total, 'en')}</div>
        <div data-only-nl>${renderBars(STAY_PLANS, byStay, total, 'nl')}</div>
      </article>

      <article class="vb-card">
        <h2 data-i18n-en="Main Concerns" data-i18n-nl="Belangrijkste Aandachtspunten">Main Concerns</h2>
        <p class="vb-sub" data-i18n-en="The single issue respondents care most about in daily life in NL." data-i18n-nl="Het onderwerp dat voor deelnemers het zwaarst weegt in Nederland.">The single issue respondents care most about in daily life in NL.</p>
        <div data-only-en>${renderBars(TOP_PRIORITIES, byPriority, total, 'en')}</div>
        <div data-only-nl>${renderBars(TOP_PRIORITIES, byPriority, total, 'nl')}</div>
      </article>

      <article class="vb-card">
        <h2 data-i18n-en="Who Responded" data-i18n-nl="Wie Heeft Meegedaan">Who Responded</h2>
        <p class="vb-sub" data-i18n-en="${total >= 5 ? `${kmResearchPct}% are highly skilled migrants, PhDs or researchers.` : 'Breakdown by residency status.'}" data-i18n-nl="${total >= 5 ? `${kmResearchPct}% bestaat uit kennismigranten, promovendi of onderzoekers.` : 'Verdeling naar verblijfsstatus.'}">${total >= 5 ? `${kmResearchPct}% are highly skilled migrants, PhDs or researchers.` : 'Breakdown by residency status.'}</p>
        <div data-only-en>${renderBars(STATUS_OPTIONS, byStatus, total, 'en')}</div>
        <div data-only-nl>${renderBars(STATUS_OPTIONS, byStatus, total, 'nl')}</div>
      </article>

      <article class="vb-card">
        <h2 data-i18n-en="Cities" data-i18n-nl="Steden">Cities</h2>
        <p class="vb-sub" data-i18n-en="Where respondents live in the Netherlands." data-i18n-nl="Waar deelnemers in Nederland wonen.">Where respondents live in the Netherlands.</p>
        ${renderCityChips(byCity, total)}
      </article>

      <article class="vb-card is-full is-vote">
        <h2 data-i18n-en="17 March 2027: Water Board &amp; Provincial Elections" data-i18n-nl="17 maart 2027: Waterschaps- en Provinciale Statenverkiezingen">17 March 2027: Water Board &amp; Provincial Elections</h2>
        <p class="vb-muted" data-i18n-en="Under Dutch law, any adult registered in the BRP on 1 February 2027 with a valid residence permit — regardless of nationality or years lived in the Netherlands — can vote in the Waterschapsverkiezingen (Water Board elections) on 17 March 2027. Many non-EU residents throw away their stempas thinking it arrived by mistake. Hebao shares plain-language Chinese reminders so both permit holders and naturalised Dutch citizens (who also vote for Provinciale Staten) know when and how to vote." data-i18n-nl="Volgens de Kieswet mag iedere volwassene met een geldige verblijfsvergunning die op 1 februari 2027 in de BRP staat ingeschreven — ongeacht nationaliteit of verblijfsduur — op 17 maart 2027 stemmen bij de waterschapsverkiezingen. Veel niet-EU-inwoners gooien hun stempas weg omdat ze denken dat die per ongeluk is gestuurd. Hebao biedt heldere uitleg in het Chinees zodat zowel vergunninghouders als genaturaliseerde Nederlanders (ook Provinciale Staten) weten dat en hoe ze kunnen stemmen.">Under Dutch law, any adult registered in the BRP on 1 February 2027 with a valid residence permit — regardless of nationality or years lived in the Netherlands — can vote in the Waterschapsverkiezingen (Water Board elections) on 17 March 2027. Many non-EU residents throw away their stempas thinking it arrived by mistake. Hebao shares plain-language Chinese reminders so both permit holders and naturalised Dutch citizens (who also vote for Provinciale Staten) know when and how to vote.</p>
      </article>

      <article class="vb-card is-full">
        <h2 data-i18n-en="Recent Notes from Residents" data-i18n-nl="Recente Reacties van Inwoners">Recent Notes from Residents</h2>
        <p class="vb-sub" data-i18n-en="Optional short remarks shared by respondents; email addresses, links and long numbers are automatically removed." data-i18n-nl="Vrijwillige korte reacties van deelnemers; e-mailadressen, links en lange cijferreeksen worden automatisch verwijderd.">Optional short remarks shared by respondents; email addresses, links and long numbers are automatically removed.</p>
        ${voicesHtml}
      </article>

      <article class="vb-card is-full">
        <h2 data-i18n-en="About These Numbers &amp; Official Sources" data-i18n-nl="Over Deze Cijfers &amp; Officiële Bronnen">About These Numbers &amp; Official Sources</h2>
        <p class="vb-muted" data-i18n-en="This is a voluntary online poll, not a random representative sample of all Chinese residents in the Netherlands. No names, emails or employer details are stored with responses; each browser or account counts once and can update its own entry. Counts are shown unweighted as recorded." data-i18n-nl="Dit is een vrijwillige online peiling en geen aselecte steekproef van alle Chinese inwoners in Nederland. Bij inzendingen worden geen namen, e-mailadressen of werkgevers opgeslagen; elk apparaat of account telt één keer mee en kan de eigen keuze aanpassen. Alle aantallen worden ongewogen getoond.">This is a voluntary online poll, not a random representative sample of all Chinese residents in the Netherlands. No names, emails or employer details are stored with responses; each browser or account counts once and can update its own entry. Counts are shown unweighted as recorded.</p>
        <ul class="vb-sources">
          ${OFFICIAL_SOURCES.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.en)}</a></li>`).join('')}
        </ul>
      </article>
    </section>

    <footer class="vb-foot">
      <span>Hebao (荷包) · hebaogj.xyz · <a href="/privacy">Privacy (GDPR)</a></span>
      <button type="button" class="vb-print-btn" onclick="window.print()">Print / Save PDF</button>
    </footer>
  </main>

  <script>
    (function(){
      var root = document.documentElement;
      function setLang(l){
        var lang = l === 'nl' ? 'nl' : 'en';
        root.setAttribute('lang', lang);
        root.setAttribute('data-lang', lang);
        document.querySelectorAll('[data-i18n-' + lang + ']').forEach(function(el){
          el.textContent = el.getAttribute('data-i18n-' + lang);
        });
        document.querySelectorAll('[data-set-lang]').forEach(function(btn){
          btn.classList.toggle('active', btn.getAttribute('data-set-lang') === lang);
        });
      }
      document.addEventListener('click', function(e){
        var btn = e.target.closest('[data-set-lang]');
        if (btn) setLang(btn.getAttribute('data-set-lang'));
      });
      setLang(root.getAttribute('data-lang') || 'en');
    })();
  </script>
</body>
</html>`;
}
