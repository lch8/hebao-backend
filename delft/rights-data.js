// Editorial reference of public resources, civic participation channels, and institutional levers in the Netherlands.
// Pure ES module shared by the frontend UI, /rights OG metadata, and tests.

export const RIGHTS_CHECKED_ON = '2026-12-08';

export const PERSONAS = [
  {
    id: 'student',
    label: '留学生',
    overview: {
      resourcesHeadline: '补贴、租房仲裁与免自付额问诊',
      resourcesList: ['医保与租房补贴 Toeslagen', '市政 Meldpunt 与免费法律咨询', '家庭医生 Huisarts 免自付额'],
      actionsHeadline: '无需入籍，已可参与校园与地方事务',
      actionsList: ['2027.3.17 水务局投票', '院系与宿舍理事会', '官方匿名登记与公开征集'],
      impactHeadline: '正式记录与经验沉淀',
      impactText: '向市政、校理事会和 Discriminatie.nl 提交的记录都会进入官方统计；留下一条退房或办事记录，就能替下一届新生省去大量试错。',
    },
    resources: [
      {
        id: 'toeslagen',
        tag: '2025 补领 12.31 截止',
        tone: 'clay',
        title: '医保与租房补贴（Toeslagen）',
        body: '持荷兰基础医保且年收入符合条件可领 Zorgtoeslag；独立门牌租房（2026 年起放宽范围）可测算 Huurtoeslag。2025 年度补贴须在 2026 年 12 月 31 日前补领。',
        ctaLabel: '税务局测算工具',
        href: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/hulpmiddel-proefberekening-toeslagen',
      },
      {
        id: 'housing_guard',
        tag: '免费 · €25 胜诉退还',
        tone: 'blue',
        title: '押金时限、查租与免费法律咨询',
        body: '正常退房 14 天内须退押金；入住 6 个月内可向 Huurcommissie 核定起租价。遇违规房东可向市政厅 Meldpunt 免费投诉，中低收入可免费咨询 Juridisch Loket。',
        ctaLabel: '办事指南与荷语模板',
        action: { type: 'guides', id: 'deposit' },
      },
      {
        id: 'health_lang',
        tag: '免扣 €385 自付额',
        tone: 'sage',
        title: '家庭医生问诊与公共荷语角',
        body: '看 Huisarts 本身不计入年度 €385 自付额（化验与处方药才计入）。各地市政图书馆定期提供免费 Taalcafé 口语练习，可搭配站内情景对话使用。',
        ctaLabel: '情景对话练习',
        action: { type: 'speak', id: 'huisarts_appt' },
      },
      {
        id: 'peer_net',
        tag: '同城社区',
        tone: 'muted',
        title: '二手闲置、同城互助与实操记录',
        body: '落地置办自行车和家具、搬家借工具，或查看各城市退押金与看病的真实耗时，都可以直接通过同城互助和指南留言对接。',
        ctaLabel: '浏览同城互助',
        action: { type: 'events', mode: 'help' },
      },
    ],
    councilNote: '持学生居留即可参选大学院系或校级学生理事会（FSR / Studentenraad）及宿舍租客委员会（Huurderscommissie），直接参与英语授课、校园设施与宿舍维修决议。',
    councilLinkLabel: '高校参与制度说明',
    councilLinkUrl: 'https://www.rijksoverheid.nl/onderwerpen/hoger-onderwijs/vraag-en-antwoord/medezeggenschap-in-het-hoger-onderwijs',
    voteEligibility: '持居留卡可投水务局',
    voteNote: '在 2027 年 2 月 1 日前于市政厅（BRP）登记住址并满 18 岁，3 月 17 日即可带居留卡投水务局选举（Waterschapsverkiezingen），决定本地水税与防洪投入。',
  },
  {
    id: 'work_under5',
    label: '在职 · 不满 5 年',
    overview: {
      resourcesHeadline: '劳动法保护、租房上限与税务核对',
      resourcesList: ['VSO 14 天法定反悔期', 'WWS 租金核定与报修减租', '2027 退税过渡条款核对'],
      actionsHeadline: '持工签即可进公司 OR 并投水务局',
      actionsList: ['入职满 3 个月可进公司 OR', '2027.3.17 水务局投票', '立法公开征求意见'],
      impactHeadline: '纳税样本与职场议席',
      impactText: '税制与居留调整往往首先波及工签与科研群体。通过立法征求意见、匿名公开统计和公司 OR 席位，把个体处境转化为制度内可见的依据。',
    },
    resources: [
      {
        id: 'work_guard',
        tag: '法定 14 天反悔期',
        tone: 'gold',
        title: '解除协议（VSO）、KM 缓冲与工会',
        body: '收到解除合同协议（VSO）可要求审阅时间并申请雇主承担律师费；签后仍有 14 天法定撤销权。KM 正式离职后最长有 3 个月求职期；工会（FNV/CNV）提供劳动法代理。',
        ctaLabel: 'VSO 指南与回复模板',
        action: { type: 'guides', id: 'vso_km' },
      },
      {
        id: 'housing_guard',
        tag: '免费 · €25 胜诉退还',
        tone: 'blue',
        title: '中档租金上限与报修减租机制',
        body: '2024 年 7 月起 186 分以下房源（含中档租金）纳入法定上限。房东拖延押金或书面报修满 6 周未处理，可凭荷语函件提交市政 Meldpunt 或 Huurcommissie。',
        ctaLabel: '租房指南与荷语模板',
        action: { type: 'guides', id: 'rent_repair' },
      },
      {
        id: 'toeslagen_tax',
        tag: '12.31 截止 · 2027 新规',
        tone: 'clay',
        title: '2027 退税过渡保护与家庭补贴',
        body: '2024 年前获批的 30% 退税保留过渡保护；有子女家庭可核对托儿补贴（Kinderopvangtoeslag）；2025 年度医保/房补补领截止 2026 年 12 月 31 日。',
        ctaLabel: '核对 2027 政策清单',
        action: { type: 'policy2027' },
      },
      {
        id: 'a2_peer',
        tag: '永居与入籍准备',
        tone: 'sage',
        title: 'DUO A2 免费题库与情景口语',
        body: '计划满 5 年申请永居或入籍，可直接使用站内五科 222 道免费练习、三套模拟卷及真实生活对话演练，提前完成语言要求。',
        ctaLabel: '进入 A2 备考',
        action: { type: 'a2' },
      },
    ],
    councilNote: '根据《职工委员会法》（WOR），50 人以上荷兰公司须设立职工委员会（OR）。员工入职满 3 个月即享有投票与参选权，不限国籍；裁员方案、工时和休假制度均须经 OR 审议。',
    councilLinkLabel: '政府 OR 权利说明',
    councilLinkUrl: 'https://www.rijksoverheid.nl/onderwerpen/ondernemingsraad',
    voteEligibility: '持居留卡可投水务局',
    voteNote: '在 2027 年 2 月 1 日前于市政厅（BRP）登记住址，3 月 17 日即可带居留卡投水务局选举；待连续合法居留满 5 年，无需入籍即可解锁市议会投票与参选权。',
  },
  {
    id: 'long_5y',
    label: '居留满 5 年',
    overview: {
      resourcesHeadline: '长期居留保障、市政选权与家庭补贴',
      resourcesList: ['非荷籍市政选举与参选权', '托儿补贴与医疗第二意见', '2027 政策动态与法条核对'],
      actionsHeadline: '不入籍也已拥有市议会投票与参选资格',
      actionsList: ['2027.3.17 水务局投票', '2030 市议会投票与参选', '公司 OR · 学校 MR · 小区 VvE'],
      impactHeadline: '扎根社区的稳定代表',
      impactText: '居住满 5 年兼具对本地规则的熟悉度与地方选举权。参与小区 VvE、学校 MR、公司 OR 和市政选举，能让华人群体在日常决策中拥有长期席位。',
    },
    resources: [
      {
        id: 'municipal_rights',
        tag: '满 5 年自动具备',
        tone: 'blue',
        title: '市议会投票权与被选举权',
        body: '非欧盟居民在荷兰连续合法居留满 5 年，除水务局（2027.3.17）外，在市政选举（Gemeenteraadsverkiezingen，下届 2030 年 3 月）中同样享有投票权与参选市议员资格。',
        ctaLabel: 'Kiesraad 官方说明',
        href: 'https://www.kiesraad.nl/verkiezingen/gemeenteraden/stemmen/niet-nederlandse-inwoners',
      },
      {
        id: 'family_home',
        tag: '医疗与家庭常用',
        tone: 'sage',
        title: '托儿补贴与医疗第二意见权利',
        body: '双职工家庭可申请 Kinderopvangtoeslag；对家庭医生诊疗方案有疑虑时，有权要求诊所内换医、申请 second opinion，或使用诊所免费 klachtenfunctionaris 协调。',
        ctaLabel: '看病沟通与备忘模板',
        action: { type: 'guides', id: 'huisarts' },
      },
      {
        id: 'policy_2027',
        tag: '持续追踪',
        tone: 'gold',
        title: '入籍年限现状与 2027 变动核对',
        body: '截至 2026 年 12 月 8 日，法定入籍年限仍维持 5 年（10 年方案尚在立法评估阶段）。可随时核对现行条文，并将个人打算纳入匿名统计。',
        ctaLabel: '核对 2027 政策清单',
        action: { type: 'policy2027' },
      },
      {
        id: 'peer_giveback',
        tag: '经验沉淀',
        tone: 'muted',
        title: '把走过的流程留给后来者参考',
        body: '买房交接、永居续签、劳动谈判或看病转诊的真实耗时与细节，往往能帮刚落地的人少走几周弯路。在办事指南下留两句亲历记录即可长期留存。',
        ctaLabel: '去办事指南留言',
        action: { type: 'guides' },
      },
    ],
    councilNote: '除公司 OR、学校家长委员会（MR）和公寓业委会（VvE）外，连续合法居留满 5 年即自动具备市政选举（下届 2030.3）的投票与参选资格，无需持有荷兰护照。',
    councilLinkLabel: '非荷籍市政选举说明',
    councilLinkUrl: 'https://www.kiesraad.nl/verkiezingen/gemeenteraden/stemmen/niet-nederlandse-inwoners',
    voteEligibility: '可投水务局 · 已具市政选权',
    voteNote: '2027 年 3 月 17 日可凭居留卡投水务局；同时已具备 2030 年市政议会选举的投票与参选资格。',
  },
  {
    id: 'citizen',
    label: '荷兰护照',
    overview: {
      resourcesHeadline: '完整公民选权与全套公共救济渠道',
      resourcesList: ['2027.3.17 水务局 + 省议会双票', '全国与地方各级公共申诉机制', '英/荷双语公开统计简报'],
      actionsHeadline: '省议会选票直接决定荷兰参议院席位',
      actionsList: ['投水务局与省议会（Eerste Kamer）', '立法征求意见与致信议员', '基层委员会与地方政党分支'],
      impactHeadline: '代表整个社区的制度选票',
      impactText: '2027 年 3 月 17 日的省议会选举将间接选出荷兰参议院（Eerste Kamer）——入籍年限、30% 退税与高校国际化法案最终都要经过参议院表决。',
    },
    resources: [
      {
        id: 'senate_lever',
        tag: '2027.3.17 两张选票',
        tone: 'gold',
        title: '省议会选举直通参议院（Eerste Kamer）',
        body: '荷兰各省省议会议员共同选出参议院席位，参议院对入籍年限、税制、住房与高等教育等全国性法案拥有最终表决权。',
        ctaLabel: '预约 3.17 选票提醒',
        action: { type: 'policyVote' },
      },
      {
        id: 'civic_channels',
        tag: '公共监督',
        tone: 'blue',
        title: '立法意见箱、歧视统计与官方裁定',
        body: '除在 internetconsultatie.nl 具名提交立法意见外，也可就租房、职场或公共服务不公向 Discriminatie.nl 登记或向人权委员会申请免费裁定。',
        ctaLabel: '歧视留证与登记指南',
        action: { type: 'guides', id: 'discrimination' },
      },
      {
        id: 'public_benefits',
        tag: '日常保障',
        tone: 'sage',
        title: '家庭补贴、医疗与物业仲裁渠道',
        body: '涉及托儿补贴、家庭医生第二意见、房屋维修或物业纠纷时，荷兰均设有独立法定调解机构，无需高额诉讼费即可启动程序。',
        ctaLabel: '查看全部办事指南',
        action: { type: 'guides' },
      },
      {
        id: 'voices_share',
        tag: '对外材料',
        tone: 'muted',
        title: '英/荷双语在荷情况公开统计页',
        body: '荷包将去重后的 2027 留荷评估与核心关切整理为公开网页（/voices），可直接转发给荷兰同事、工会代表、记者或地方议员查阅。',
        ctaLabel: '打开 EN / NL 统计页',
        href: '/voices',
      },
    ],
    councilNote: '已具备全部层级的选举与参选资格：公司 OR、学校家长委员会（MR）、公寓业委会（VvE），以及地方党派分支、市政议会与省议会。',
    councilLinkLabel: 'Kiesraad 全部选举说明',
    councilLinkUrl: 'https://www.kiesraad.nl/verkiezingen',
    voteEligibility: '2027.3.17 拥有两张选票',
    voteNote: '可同时投水务局（Waterschap）与省议会（Provinciale Staten），省议会席位直接决定荷兰参议院（Eerste Kamer）构成。',
  },
];

export const IMPACT_LEVERS = [
  {
    roman: 'I',
    title: '公共注意力跟着正式记录走',
    body: '荷兰政府与媒体习惯以机构数据作为立项依据。在 Discriminatie.nl 留下一条匿名记录、向 internetconsultatie.nl 提交一份书面反馈，或进入百人规模的公开统计，都会被汇总进部委说明与年度报告。',
  },
  {
    roman: 'II',
    title: '基层议席的票权密度远高于全国大选',
    body: '全国大选涉及千万选票，而水务局选举投票率常年在一半左右，公司职工委员会（OR）、学校家长会（MR）与公寓业委会（VvE）往往十几票即可决定席位——与日常生活最贴近的规则，大多在这些会议桌上敲定。',
  },
  {
    roman: 'III',
    title: '每一次具体留痕，都在降低后来者的成本',
    body: '一份清晰的退押金时间线、一次同城搭手、一条如实写明城市和结果的办事留言，能让后来者少花数周摸索。日常积累的互信，是群体在面对公共议题时最可靠的基础。',
  },
];

export function getPersonaById(id) {
  const clean = String(id || '').trim();
  return PERSONAS.find(p => p.id === clean) || PERSONAS[1];
}

export function mapPolicyStatusToPersona(status) {
  if (status === 'student') return 'student';
  if (status === 'citizen') return 'citizen';
  if (status === 'pr_family') return 'long_5y';
  return 'work_under5';
}

export function buildPersonalActions(persona) {
  const p = typeof persona === 'string' ? getPersonaById(persona) : (persona || PERSONAS[1]);
  return [
    {
      id: 'pulse_2027',
      effort: '2 分钟',
      eligibility: '匿名 · 不限国籍',
      title: '参与 2027 在荷情况匿名统计',
      body: '选择你的留荷打算与最关注的问题，结果实时汇总至英/荷双语公开页（/voices），供媒体与政策讨论引用。',
      ctaLabel: '去填写',
      action: { type: 'policy2027' },
    },
    {
      id: 'share_experience',
      effort: '3 分钟',
      eligibility: '不限国籍',
      title: '在办事指南下留一条亲历记录',
      body: '退押金、报修、VSO、看病或投票，写明所在城市、实际耗时与注意事项，供后来者直接参照。',
      ctaLabel: '留一条经验',
      action: { type: 'guides' },
    },
    {
      id: 'official_report',
      effort: '5 分钟',
      eligibility: '可匿名 · 不限国籍',
      title: '遇租房违规或歧视，向官方窗口正式登记',
      body: '租房违规提交市政厅 Meldpunt，歧视或骚扰提交 Discriminatie.nl（免费、可匿名），使问题进入地方与国会年度统计。',
      ctaLabel: '查看登记模板',
      action: { type: 'guides', id: 'discrimination' },
    },
    {
      id: 'vote_2027',
      effort: '10 分钟',
      eligibility: p.voteEligibility,
      title: '预约 2027.3.17 选票提醒并按时投票',
      body: p.voteNote,
      ctaLabel: '设 3.17 提醒',
      action: { type: 'policyVote' },
    },
    {
      id: 'consultatie',
      effort: '10 分钟',
      eligibility: '荷 / 英皆可 · 不限国籍',
      title: '向起草中的荷兰新法案提交书面意见',
      body: '荷兰各部委在法案送交议会前通常于 internetconsultatie.nl 开放至少 4 周公开征集，居民提交的意见须经部委汇总回应并写入法案说明。',
      ctaLabel: '查看征集中法案',
      href: 'https://www.internetconsultatie.nl/',
    },
    {
      id: 'local_council',
      effort: '长期席位',
      eligibility: p.id === 'citizen' ? '全层级可参选' : p.id === 'long_5y' ? '基层与市议会可参选' : '不限国籍',
      title: '参与身边的基层委员会（OR / FSR / MR / VvE）',
      body: p.councilNote,
      ctaLabel: p.councilLinkLabel,
      href: p.councilLinkUrl,
    },
  ];
}

export function rightsShareCopy(origin = 'https://hebaogj.xyz') {
  const base = String(origin || 'https://hebaogj.xyz').replace(/\/+$/, '');
  return `在荷权益与公共参与：按居留阶段整理了荷兰可申请的公共保障、不入籍也能参加的选举与基层委员会，以及个人记录的实际作用。\n${base}/rights`;
}
