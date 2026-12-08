// 2027 荷兰新规核对与匿名统计 — 纯规则模块（前后端与测试共享）
// 官方条文核对日期：2026-12-08（来源：Rijksoverheid, Ondernemersplein, ATR, Tweede Kamer, Kiesraad）

export const POLICY_TOPIC_ID = 'nl-2027';
export const VOTE_REMINDER_TOPIC_ID = 'vote-2027-03-17';
export const POLICY_CHECKED_ON = '2026-12-08';

export const KEY_DATES = {
  healthInsuranceDeadline: '2026-12-31',
  taxEffective: '2027-01-01',
  electionRegisterCutoff: '2027-02-01',
  electionDay: '2027-03-17',
};

export const STATUS_OPTIONS = [
  { id: 'km', label: '高技术移民 (KM)', short: 'KM / 蓝卡', en: 'Highly Skilled Migrant (KM)', nl: 'Kennismigrant' },
  { id: 'research', label: '博士 / 博后 / 科研', short: '科研 / 博士', en: 'PhD / Postdoc / Researcher', nl: 'Promovendus / onderzoeker' },
  { id: 'student', label: '学生 / 求职年', short: '学生 / 求职年', en: 'Student / Orientation Year', nl: 'Student / zoekjaar' },
  { id: 'pr_family', label: '永居 / 伴侣签', short: '永居 / 伴侣签', en: 'Permanent / Partner Permit', nl: 'Onbepaalde tijd / partner' },
  { id: 'citizen', label: '已入籍', short: '已入籍', en: 'Dutch Citizen', nl: 'Nederlands staatsburger' },
];

export const CITY_OPTIONS = [
  { id: 'delft', label: 'Delft' },
  { id: 'eindhoven', label: 'Eindhoven' },
  { id: 'amsterdam', label: 'Amsterdam' },
  { id: 'rotterdam', label: 'Rotterdam' },
  { id: 'den-haag', label: 'Den Haag' },
  { id: 'utrecht', label: 'Utrecht' },
  { id: 'leiden', label: 'Leiden' },
  { id: 'other', label: '荷兰其他' },
];

export const RULING_OPTIONS = [
  { id: 'pre2024', label: '2024 年前已开始', hint: '仍按 30%', en: 'Started before 2024 (30% transitional)', nl: 'Gestart vóór 2024 (overgangsrecht 30%)' },
  { id: 'post2024', label: '2024 年及之后开始', hint: '2027 起按 27%', en: 'Started 2024+ (27% from 2027)', nl: 'Gestart vanaf 2024 (27% vanaf 2027)' },
  { id: 'planning', label: '打算 2027 年新申请', hint: '按 27% 和新门槛', en: 'Applying in 2027', nl: 'Aanvraag in 2027' },
  { id: 'none', label: '没有 / 已到期', hint: '不涉及这项退税', en: 'Not applicable / expired', nl: 'Niet van toepassing / verlopen' },
];

export const INCOME_BANDS = [
  { id: 'under45', label: '< €45k', mid: 40000, en: 'Under €45k', nl: 'Onder €45k' },
  { id: '45_65', label: '€45k – 65k', mid: 55000, en: '€45k – €65k', nl: '€45k – €65k' },
  { id: '65_90', label: '€65k – 90k', mid: 77500, en: '€65k – €90k', nl: '€65k – €90k' },
  { id: '90_130', label: '€90k – 130k', mid: 108000, en: '€90k – €130k', nl: '€90k – €130k' },
  { id: 'over130', label: '> €130k', mid: 150000, en: 'Over €130k', nl: 'Boven €130k' },
];

export const STAY_PLANS = [
  { id: 'stay', label: '打算长期留下', tone: 'sage', en: 'Plan to stay long-term', nl: 'Wil blijvend in Nederland wonen' },
  { id: 'watch', label: '再看看政策变化', tone: 'blue', en: 'Waiting to see how rules settle', nl: 'Kijkt eerst de beleidskeuzes aan' },
  { id: 'reconsider', label: '考虑去别的国家或回国', tone: 'clay', en: 'Considering leaving NL', nl: 'Overweegt vertrek uit Nederland' },
  { id: 'undecided', label: '看工作或学业机会', tone: 'gold', en: 'Depends on job or study offer', nl: 'Hangt af van werk of studie' },
];

export const TOP_PRIORITIES = [
  { id: 'policy_stability', label: '税制和居留政策稳定', short: '政策稳定', en: 'Stable tax & residency rules', nl: 'Stabiel belasting- en verblijfsbeleid' },
  { id: 'housing', label: '租房与押金保护', short: '租房保护', en: 'Housing supply & tenant protection', nl: 'Woningaanbod & huurbescherming' },
  { id: 'talent_edu', label: '高校科研和工签通道', short: '科研与工签', en: 'International research & KM route', nl: 'Internationaal onderzoek & kennismigranten' },
  { id: 'healthcare', label: '看病体验与语言融入', short: '医疗与融入', en: 'Healthcare access & Dutch language support', nl: 'Toegang tot zorg & taalaanbod' },
  { id: 'civic_voice', label: '反歧视与本地发声', short: '反歧视与发声', en: 'Anti-discrimination & local participation', nl: 'Aanpak discriminatie & lokale betrokkenheid' },
];

export const OFFICIAL_SOURCES = [
  {
    id: 'expat2027',
    name: 'Ondernemersplein · 2027 退税调整',
    en: 'Ondernemersplein · 27% Expat Ruling (2027)',
    url: 'https://ondernemersplein.overheid.nl/wetswijzigingen/vergoeding-30-procent-regeling-expats-wordt-27-procent/',
  },
  {
    id: 'km_plan',
    name: 'Ondernemersplein · 知识移民草案',
    en: 'Ondernemersplein · Kennismigranten Review',
    url: 'https://ondernemersplein.overheid.nl/wetswijzigingen/regels-voor-kennismigranten-veranderen/',
  },
  {
    id: 'atr_nat',
    name: 'ATR · 10 年入籍草案审查意见 (2026.1)',
    en: 'ATR Opinion on 10-Year Naturalisation (Jan 2026)',
    url: 'https://www.adviescollegeregeldruk.nl/actueel/nieuws/2026/01/23/doel-verlengen-naturalisatietermijn-onduidelijk',
  },
  {
    id: 'wib_tk',
    name: 'Tweede Kamer · 高校国际生法案 (36.555)',
    en: 'Tweede Kamer · Internationalisation in Balance (36.555)',
    url: 'https://www.tweedekamer.nl/kamerstukken/wetsvoorstellen/detail?cfg=wetsvoorsteldetails&qry=wetsvoorstel:36555',
  },
  {
    id: 'kiesraad_2027',
    name: 'Kiesraad · 2027.3.17 水务局与省议会选举',
    en: 'Kiesraad · 17 March 2027 Elections',
    url: 'https://www.kiesraad.nl/verkiezingen/waterschappen',
  },
];

export const VALID_STATUS = new Set(STATUS_OPTIONS.map(o => o.id));
export const VALID_CITY = new Set(CITY_OPTIONS.map(o => o.id));
export const VALID_RULING = new Set(RULING_OPTIONS.map(o => o.id));
export const VALID_INCOME = new Set(INCOME_BANDS.map(o => o.id));
export const VALID_STAY = new Set(STAY_PLANS.map(o => o.id));
export const VALID_PRIORITY = new Set(TOP_PRIORITIES.map(o => o.id));

const byId = (list, id) => list.find(o => o.id === id) || null;
export const statusLabel = id => byId(STATUS_OPTIONS, id)?.label || '在荷华人';
export const statusShort = id => byId(STATUS_OPTIONS, id)?.short || '在荷华人';
export const cityLabel = id => byId(CITY_OPTIONS, id)?.label || '荷兰';
export const stayLabel = id => byId(STAY_PLANS, id)?.label || '';
export const priorityLabel = id => byId(TOP_PRIORITIES, id)?.label || '';

/** Returns Amsterdam local calendar day YYYY-MM-DD. */
export function amsterdamDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/** Whole calendar days from Amsterdam today until target YYYY-MM-DD. */
export function daysUntilAmsterdam(targetDay, now = new Date()) {
  const today = amsterdamDay(now);
  const a = Date.parse(`${today}T00:00:00Z`);
  const b = Date.parse(`${targetDay}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/** Estimate monthly net impact range (€/mo) when 30% ruling drops to 27% in 2027. */
export function estimate27MonthlyDelta(incomeBand) {
  const band = byId(INCOME_BANDS, incomeBand);
  if (!band || incomeBand === 'under45') return null;
  const bounds = {
    '45_65': [45000, 65000],
    '65_90': [65000, 90000],
    '90_130': [90000, 130000],
    'over130': [130000, 180000],
  }[incomeBand];
  if (!bounds) return null;
  const calc = gross => {
    const taxableDelta = Math.min(gross, 273000) * 0.03;
    const rate = gross > 76817 ? 0.495 : 0.375;
    return Math.round((taxableDelta * rate) / 12);
  };
  return { low: calc(bounds[0]), high: calc(bounds[1]) };
}

/**
 * Computes a verified, personalized 2027 checklist for a Chinese resident in the Netherlands.
 */
export function evaluatePolicy2027({
  status = 'km',
  city = 'delft',
  ruling = 'post2024',
  incomeBand = '65_90',
  now = new Date(),
} = {}) {
  const cleanStatus = VALID_STATUS.has(status) ? status : 'km';
  const cleanCity = VALID_CITY.has(city) ? city : 'delft';
  const cleanRuling = VALID_RULING.has(ruling) ? ruling : 'none';
  const cleanIncome = VALID_INCOME.has(incomeBand) ? incomeBand : '65_90';

  const daysTo2027 = daysUntilAmsterdam(KEY_DATES.taxEffective, now);
  const daysToElection = daysUntilAmsterdam(KEY_DATES.electionDay, now);

  let taxCard;
  if (cleanRuling === 'pre2024') {
    taxCard = {
      tone: 'sage',
      badge: '仍按 30%',
      title: '2024 年前获批的退税不受 27% 调整影响',
      summary: '按过渡条款（overgangsrecht），2024 年 1 月 1 日前已开始享受 30% 退税的员工，在剩余有效期内继续维持 30% 上限和旧门槛基数。',
      actions: [
        '留意每年例行的通胀调线，以及 WNT 封顶线（2027 预计约 €273,000）',
        '换工作时合同间隔不要超过 3 个月，以免影响连续资格',
        '12 月 31 日前确认好 2027 年基础医保是否需要更换',
      ],
      source: OFFICIAL_SOURCES[0],
    };
  } else if (cleanRuling === 'post2024') {
    const delta = estimate27MonthlyDelta(cleanIncome);
    const deltaText = delta
      ? `按所选区间粗算，2027 年 1 月起每月税后大约少 €${delta.low}–€${delta.high}（具体以 1 月工资单为准）。`
      : '如果薪资接近门槛，建议 1 月发薪前先和 HR 确认。';
    taxCard = {
      tone: 'clay',
      badge: '2027.1.1 起改 27%',
      title: '退税上限从 30% 降到 27%，同时薪资门槛提高',
      summary: `2024 年 1 月 1 日及之后开始的退税，从 2027 年 1 月 1 日起免税上限由 30% 调至 27%，应税薪资门槛也同步上调（原公布基数 €46,107 → €50,436；30 岁以下硕士 €35,048 → €38,388，实际数字按 2027 通胀指数化后公布）。${deltaText}`,
      actions: [
        '1 月工资单出来前，跟 HR 核对扣除 27% 后的应税年薪是否仍高于 2027 新线',
        '12 月 31 日前核对 2027 年医保保费和自付额（eigen risico）',
        '有房贷或家庭抵扣的，留意 2027 年初税率表变化',
      ],
      source: OFFICIAL_SOURCES[0],
    };
  } else if (cleanRuling === 'planning') {
    taxCard = {
      tone: 'gold',
      badge: '按 2027 新标准',
      title: '2027 年新申请按 27% 上限和更高门槛执行',
      summary: '如果计划 2027 年来荷或换新工作申请退税，免税上限为 27%，适用上调后的应税薪资门槛（按年度指数化），并仍须满足来荷前 24 个月内至少 16 个月居住于距荷兰边境 150 公里外。',
      actions: [
        '谈 Offer 时按 27% 算税后到手收入，别再套旧的 30% 模板',
        '关注 IND 2027 年度知识移民（KM）新薪资线和后续规则变动',
        '落地或续保前注意 12 月 31 日的医保更换截止日',
      ],
      source: OFFICIAL_SOURCES[0],
    };
  } else {
    const isStudent = cleanStatus === 'student';
    taxCard = {
      tone: 'blue',
      badge: '医保与补贴节点',
      title: isStudent
        ? '年底前看医保截止日，顺手核一下 2027 补贴线'
        : '不受 27% 退税影响，年底重点看医保和 2027 补贴线',
      summary: isStudent
        ? '2027 年医疗补贴（Zorgtoeslag）和租房补贴（Huurtoeslag）的资产上限与核算参数都有更新。明年如果有实习、打工或房租变动，记得在 Mijn Toeslagen 改一下预估收入，免得次年补退。'
        : '不涉及 27% 退税，但 2027 年医保保费、Box 3 和各类补贴（Toeslagen）的资产上限都会在 1 月 1 日生效，年底前核一遍更省心。',
      actions: [
        '12 月 31 日 23:59 前决定是否更换 2027 年医保',
        '登录 Mijn Toeslagen 核对 2027 年预估收入与存款上限',
        isStudent ? '留意 2027 年初议会关于高校国际生法案（WIB）的讨论和求职年规定' : '留意 2027 年房租涨幅上限和市政税通知',
      ],
      source: OFFICIAL_SOURCES[3],
    };
  }

  const factChecks = [
    {
      label: '入籍年限',
      status: '目前仍是 5 年',
      tone: 'sage',
      detail: '2025 年 9 月的 10 年草案在 2026 年 1 月收到法规审查委员会（ATR）的负面意见，认为目的和论证不充分、建议暂不提交；截至 2026 年 12 月尚未提交议会，目前仍按 5 年执行。',
      source: OFFICIAL_SOURCES[2],
    },
    {
      label: '知识移民 (KM)',
      status: '草案评估中',
      tone: 'gold',
      detail: '收紧 KM 薪资线（拟提高 30 岁以下标准）和雇主担保条件的方案仍在评估对营商环境的影响，还没有生效日期。',
      source: OFFICIAL_SOURCES[1],
    },
    {
      label: '高校国际生 (WIB)',
      status: '2027 初二院讨论',
      tone: 'blue',
      detail: '2026 年 12 月 8 日二院决定继续推进 36.555 法案，预计 2027 年初辩论。教育部长此前在议会提到，如何在控制规模的同时保住理工和紧缺学科的国际人才，仍是争论焦点。',
      source: OFFICIAL_SOURCES[3],
    },
  ];

  const isCitizen = cleanStatus === 'citizen';
  const voteCard = isCitizen
    ? {
        ballots: 2,
        badge: '3.17 选举 · 2 张选票',
        title: '2027 年 3 月 17 日：省议会和水务局都能投',
        summary: '荷兰公民在 2027 年 3 月 17 日会收到两张选票卡（Stempas）：一张投省议会（Provinciale Staten），另一张投水务局（Waterschap）。省议会席位间接决定参议院（Eerste Kamer）构成，影响税法和移民法案最终能否通过。',
        keyFact: '2027 年 2 月 1 日前地址登记在市政 BRP 名册内，2 月底就会收到选票卡。',
        source: OFFICIAL_SOURCES[4],
      }
    : {
        ballots: 1,
        badge: '3.17 选举 · 有居留卡就能投',
        title: '不用入籍，也不要求住满 5 年：持合法居留卡就能投水务局',
        summary: '不少人第一次收到市政寄来的水务局选票卡（Stempas）时，会以为寄错了直接扔掉。按荷兰选举法，只要年满 18 岁、2027 年 2 月 1 日持有合法居留卡（学生、KM、科研、伴侣签、永居都算）并在市政 BRP 登记，就可以在 3 月 17 日去投票站投水务局选举。',
        keyFact: '水务局负责防洪、水质和每户每年几百欧的治水税（waterschapsbelasting）。2 月底收到 Stempas 记得留着。',
        source: OFFICIAL_SOURCES[4],
      };

  const posterSummary = cleanRuling === 'post2024'
    ? '2027.1.1 起退税由 30% 调至 27%，门槛同步上调'
    : cleanRuling === 'pre2024'
      ? '2024 年前获批，2027 继续按 30% 过渡条款执行'
      : cleanRuling === 'planning'
        ? '2027 新申请按 27% 上限与新门槛核定'
        : '不受 27% 退税影响，年底核对医保与补贴上限';

  return {
    checkedOn: POLICY_CHECKED_ON,
    daysTo2027,
    daysToElection,
    profile: {
      status: cleanStatus,
      statusLabel: statusLabel(cleanStatus),
      statusShort: statusShort(cleanStatus),
      city: cleanCity,
      cityLabel: cityLabel(cleanCity),
      ruling: cleanRuling,
      incomeBand: cleanIncome,
    },
    taxCard,
    factChecks,
    voteCard,
    posterSummary,
  };
}

export function policyShareCopy({ evaluation, pulse, origin = 'https://hebaogj.xyz' } = {}) {
  const cleanOrigin = String(origin || 'https://hebaogj.xyz').replace(/\/+$/, '');
  const link = `${cleanOrigin}/2027`;
  const total = Number(pulse?.total || 0);
  const statusTxt = evaluation?.profile?.statusShort || '在荷';
  const cityTxt = evaluation?.profile?.cityLabel || '荷兰';
  const voteLine = evaluation?.voteCard?.ballots === 2
    ? '2027 年 3 月 17 日省议会和水务局都有投票权。'
    : '顺便才知道 2027 年 3 月 17 日水务局选举不用入籍、有居留卡就能投。';
  const countLine = total >= 5 ? `（目前已有 ${total} 位在荷网友参与统计）` : '';
  return `整理了一下 2027 荷兰和我们有关的几项变动（${cityTxt} · ${statusTxt}）：${evaluation?.posterSummary || '27% 退税、入籍 5 年现状与医保节点'}。\n${voteLine}\n按自己情况查一遍很方便${countLine}：${link}`;
}
