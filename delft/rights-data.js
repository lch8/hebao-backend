// Visual explainer data for /rights ("荷兰图鉴"):
// Floating 45-degree isometric Delft diorama + 4 deep interactive explainers
// (Education flagship, Politics & 5-tier system, Healthcare & €385 deductible, Work/Housing/Culture).

export const RIGHTS_CHECKED_ON = '2026-12-08';

export const DIORAMA_IMAGE = '/delft/nl-diorama.webp?v=20261208e';

export const TOPICS = [
  {
    id: 'education',
    pin: { x: 28, y: 21 },
    shortName: '教育体系',
    enTag: 'Onderwijs',
    badge: '4–22 岁路线图',
    question: '小学毕业就分轨，是一考定终身吗？HBO 和 WO 到底差在哪？',
    summary: '荷兰教育分轨早，但允许随时「叠梯升学」（Stapelen），而且家长与国际生都能进学校决策会。',
    cards: [
      {
        title: 'HBO ≠ 二本，WO ≠ 一本',
        body: '荷兰 14 所研究型大学（WO）偏理论科研，应用科学大学（HBO）偏企业实战与带薪实习。两轨平行而非高低之分，公立大学整体教学水平很均衡，本地生选校多看专业与城市。',
      },
      {
        title: '12 岁分流不靠一次考试定生死',
        body: '小学 8 年级（Groep 8）先由老师结合长期表现给出升学建议（Schooladvies），再参加 2 月统考（Doorstroomtoets）。若统考高于建议，学校必须重新上调；若考低了，则不得下调。',
      },
      {
        title: '托儿补贴与不限国籍的校务参与',
        body: '公立中小学免费；双职工 0–4 岁托儿费可按收入比例领回大头（Kinderopvangtoeslag）。每所中小学必设家长参与委员会（MR）、大学设学生理事会（FSR），外籍家长与学生均可投票和参选。',
      },
    ],
    links: [
      { label: '荷兰升学衔接官方说明', href: 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/hoger-onderwijs/met-welke-diploma-s-kan-ik-naar-de-universiteit-of-hogeschool' },
      { label: '家长参与学校 MR 说明', href: 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/basisonderwijs/hoe-kan-ik-als-ouder-bij-de-school-betrokken-zijn' },
      { label: '高校学生理事会 FSR 说明', href: 'https://www.rijksoverheid.nl/onderwerpen/hoger-onderwijs/vraag-en-antwoord/medezeggenschap-in-het-hoger-onderwijs' },
    ],
  },
  {
    id: 'politics',
    pin: { x: 63, y: 14 },
    shortName: '政治与投票',
    enTag: 'Politiek',
    badge: '五层权力图',
    question: '没拿荷兰护照，是不是和这里的所有决策都无关？',
    summary: '荷兰把公共参与拆成五层：不入籍也能投水务局、满 5 年能投甚至参选市议会，还能直接给新法草案提意见。',
    cards: [
      {
        title: '为什么荷兰几乎永远是联合执政？',
        body: '国会 150 席实行纯粹比例代表制，得票约 0.67% 就能分到 1 席，没有任何政党能单独过半。这塑造了荷兰特有的 Poldermodel（协商共识文化）：政策靠多方谈判达成妥协。',
      },
      {
        title: '水务局：不入籍也有票的 800 年传统',
        body: '荷兰大片国土在海平面以下，中世纪起就由居民选出水务局（Waterschap）收税修堤。今天只要在市政厅（BRP）登记住址、缴纳水税，持居留卡即可参加 2027.3.17 水务局选举。',
      },
      {
        title: '新法案上议会前，任何人都能提意见',
        body: '部委起草税制、居留或租房新法前，通常会在 internetconsultatie.nl 公开至少 4 周征求意见。不限国籍、荷语或英语皆可提交，部委必须汇总回应写进法案说明。',
      },
    ],
    links: [
      { label: '核对 2027 新规与 3.17 选票提醒', primary: true, action: { type: 'policyVote' } },
      { label: '立法公开征求意见网', href: 'https://www.internetconsultatie.nl/' },
      { label: '查看英/荷双语公开统计', href: '/voices' },
    ],
  },
  {
    id: 'health',
    pin: { x: 42, y: 54 },
    shortName: '医疗与医保',
    enTag: 'Zorg',
    badge: '分流与自付额',
    question: '为什么在荷兰不能直接挂专家号？看家庭医生到底扣不扣 €385？',
    summary: '荷兰实行家庭医生（Huisarts）守门人制度：看 GP 本身免扣自付额，懂就诊节奏后沟通效率高很多。',
    cards: [
      {
        title: '「守门人」不是为了省钱拒诊',
        body: '荷兰家庭医生（Huisarts）经过 6 年医学 + 3 年全科专培，承接全国约九成日常病症，目的是把医院专科和急诊资源留给真正需要手术与复杂诊疗的患者。',
      },
      {
        title: '10 分钟问诊怎么聊更有效',
        body: '医生普遍参照官方症状库 Thuisarts.nl 做判断。若问题复杂，约诊时直接要 dubbel consult（20 分钟），提前写清「持续多久、对睡眠/工作的影响、希望排查什么」。',
      },
      {
        title: '你的申诉权与医保补贴',
        body: '对诊疗方案不放心有权换医生或申请 second opinion；每家诊所均设免费投诉协调员。年收入符合条件可领医保补贴 Zorgtoeslag（2025 年度补领截止 2026-12-31）。',
      },
    ],
    links: [
      { label: '生成就诊 3 句话备忘', primary: true, action: { type: 'guides', id: 'huisarts' } },
      { label: '去情景对话练约诊', action: { type: 'speak', id: 'huisarts_appt' } },
      { label: '税务局补贴测算', href: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/hulpmiddel-proefberekening-toeslagen' },
    ],
  },
  {
    id: 'work_life',
    pin: { x: 80, y: 33 },
    shortName: '职场与生活',
    enTag: 'Werk & Cultuur',
    badge: 'OR · 租房 · 文化',
    question: '荷兰人说话为什么这么直？公司 OR、租房计分制和 Tikkie 是怎么回事？',
    summary: '从 50 人公司的职工委员会、租房法定计分上限到直率沟通与协会文化，拆解在荷兰过日子的底层规则。',
    cards: [
      {
        title: '职场：入职 3 个月就能进公司 OR',
        body: '50 人以上荷兰公司必设职工委员会（OR），不限国籍，入职满 3 个月就能投票和参选；裁员、工时和福利调整都要过 OR。收到解除协议（VSO）签后仍有 14 天法定反悔期。',
      },
      {
        title: '租房：186 分以下有法定租金上限',
        body: '2024 年 7 月起中档租金纳入 WWS 计分管制；退房 14 天须退押金，入住 6 个月内可找 Huurcommissie 查租，书面报修满 6 周不修可申请减租（€25 胜诉退还）。',
      },
      {
        title: '社区：图书馆、协会与匿名歧视登记',
        body: '市政图书馆常设免费 Taalcafé 荷语口语角；体育和兴趣协会（vereniging）是融入本地最自然的圈子。遇歧视可免费匿名在 Discriminatie.nl 留档，直接计入官方统计。',
      },
    ],
    links: [
      { label: '打开办事指南与荷语模板', primary: true, action: { type: 'guides' } },
      { label: '去情景对话实战开口', action: { type: 'speak', id: 'verhuurder_repair' } },
      { label: '逛同城搭子与互助', action: { type: 'events', mode: 'help' } },
    ],
  },
];

// Interactive Dataset 1: Dutch Education Pathway (4 -> 22 yrs + Stapelen upward mobility)
export const EDU_NODES = {
  basis: {
    id: 'basis',
    name: 'Basisschool',
    zh: '小学（含学前两年）',
    age: '4–12 岁 · 8 年',
    stage: 'base',
    next: ['vmbo', 'havo', 'vwo'],
    stapelen: [],
    note: '满 4 岁生日第二天即可入学（Groep 1–2 相当于幼儿园，无作业压力）。12 岁（Groep 8）根据老师长期评估（Schooladvies）与 2 月统考（Doorstroomtoets）选择中学轨道。',
  },
  vmbo: {
    id: 'vmbo',
    name: 'VMBO',
    zh: '职业预科中学',
    age: '12–16 岁 · 4 年',
    stage: 'secondary',
    prev: ['basis'],
    next: ['mbo'],
    stapelen: ['havo'],
    note: '注重实践技能与职业探索（内分 4 个细分层级），约占全荷中学生一半。毕业后主要升读 MBO；成绩达标（VMBO-TL/GL）可直接跨轨升入 HAVO 4 年级继续深造。',
  },
  havo: {
    id: 'havo',
    name: 'HAVO',
    zh: '应用型普通中学',
    age: '12–17 岁 · 5 年',
    stage: 'secondary',
    prev: ['basis'],
    next: ['hbo'],
    stapelen: ['vwo'],
    note: '5 年制普通高中，课程兼顾学科基础与实际应用，毕业直接升入应用科学大学（HBO）。若想转科研方向，毕业后可直接插班进入 VWO 5 年级，两年拿到 VWO 文凭。',
  },
  vwo: {
    id: 'vwo',
    name: 'VWO',
    zh: '学术预科中学',
    age: '12–18 岁 · 6 年',
    stage: 'secondary',
    prev: ['basis'],
    next: ['wo', 'hbo'],
    stapelen: [],
    note: '6 年制学术预科（含 Atheneum 与加修古希腊/拉丁语的 Gymnasium），毕业直接满足全荷 14 所研究型大学（WO）绝大多数专业入学资格，不额外设全国高考。',
  },
  mbo: {
    id: 'mbo',
    name: 'MBO',
    zh: '中等职业专修',
    age: '16–20 岁 · 1–4 级',
    stage: 'higher',
    prev: ['vmbo'],
    next: [],
    stapelen: ['hbo'],
    note: '培养技师、护理、餐饮管理、机电与 IT 运维等高需求专业人才，提供全日制（BOL）与边工作边学（BBL）两种模式。拿到 MBO 4 级文凭即可无缝升读 HBO 本科。',
  },
  hbo: {
    id: 'hbo',
    name: 'HBO',
    zh: '应用科学大学',
    age: '17–21 岁 · 4 年本科',
    stage: 'higher',
    prev: ['havo', 'vwo'],
    next: [],
    stapelen: ['wo'],
    note: '强就业导向的 4 年制本科，含 1–2 次企业带薪实习（如 THUAS、Fontys、HvA）。大一拿满 60 学分（Propedeuse）即可转入研究型大学（WO）读本科，或毕业后通过衔接课读 WO 硕士。',
  },
  wo: {
    id: 'wo',
    name: 'WO',
    zh: '研究型大学',
    age: '18–22+ 岁 · 3+1/2 年',
    stage: 'higher',
    prev: ['vwo'],
    next: [],
    stapelen: [],
    note: '全荷 14 所公立研究型大学（如 TU Delft、UvA、Leiden、TU/e 等），3 年本科 + 1–2 年硕士。没有国内意义上的「名校断层」，学术声誉和毕业要求高度均质。',
  },
};

export const EDU_STAPELEN_ROUTES = [
  { from: 'VMBO-TL', to: 'HAVO 4 年级', desc: '中学阶段横向升轨，多读 2 年拿 HAVO 文凭' },
  { from: 'HAVO 毕业', to: 'VWO 5 年级', desc: '多读 2 年直通研究型大学（WO）' },
  { from: 'MBO 4 级', to: 'HBO 本科', desc: '职业路径无缝衔接到应用科学大学' },
  { from: 'HBO 大一 (P)', to: 'WO 大学', desc: '修满首年 60 学分（Propedeuse）即可转入 WO' },
];

// Interactive Dataset 2: 5-Tier Dutch Politics & Participation Diagram
export const POLITICS_STAGES = [
  { id: 'under5', label: '持居留卡（不满 5 年）' },
  { id: 'over5', label: '合法居住满 5 年' },
  { id: 'citizen', label: '持荷兰护照' },
];

export const POLITICS_TIERS = [
  {
    id: 'grassroots',
    level: '第 1 层 · 身边机构',
    name: '公司 OR · 学校 MR · 大学 FSR · 小区 VvE',
    unlock: ['under5', 'over5', 'citizen'],
    statusByStage: { under5: '已具备（不限国籍）', over5: '已具备（不限国籍）', citizen: '已具备' },
    desc: '50 人以上公司入职 3 个月即可投票或参选 OR；家长可进学校 MR、学生可进院系 FSR、业主可参会 VvE——离日常生活最近，十几张票就能定规则。',
  },
  {
    id: 'waterschap',
    level: '第 2 层 · 地方专项',
    name: '水务局选举（Waterschapsverkiezingen）',
    unlock: ['under5', 'over5', 'citizen'],
    statusByStage: { under5: '已具备 · 2027.3.17', over5: '已具备 · 2027.3.17', citizen: '已具备 · 2027.3.17' },
    desc: '决定本地防洪安全、水质治理与每户每年几百欧水税。只要在 2027.2.1 前登记 BRP 住址，持合法居留卡就能投票。',
  },
  {
    id: 'gemeente',
    level: '第 3 层 · 所在城市',
    name: '市议会选举（Gemeenteraadsverkiezingen）',
    unlock: ['over5', 'citizen'],
    statusByStage: { under5: '连续合法居住满 5 年解锁', over5: '已具备（可投票与参选）', citizen: '已具备（可投票与参选）' },
    desc: '决定城市建房规划、自行车道、市政税与本地福利。非欧盟居民连续合法居留满 5 年，不入籍也拥有投票权和市议员参选权（下届 2030.3）。',
  },
  {
    id: 'provincie',
    level: '第 4 层 · 省与参议院',
    name: '省议会 → 间接选出荷兰参议院（Eerste Kamer）',
    unlock: ['citizen'],
    statusByStage: { under5: '需荷兰国籍', over5: '需荷兰国籍', citizen: '已具备 · 2027.3.17' },
    desc: '省议会负责区域交通、环保与能源，更重要的是各省议员共同选出参议院——入籍年限、30% 退税等全国法案的最终表决关。',
  },
  {
    id: 'national',
    level: '第 5 层 · 国家与欧盟',
    name: '国会（Tweede Kamer）与欧洲议会',
    unlock: ['citizen'],
    statusByStage: { under5: '可通过 internetconsultatie.nl 提意见', over5: '可通过 internetconsultatie.nl 提意见', citizen: '已具备全部选权' },
    desc: '150 席比例代表制决定全国立法与组阁；即便没有国会选票，居民仍可在法案公开征求意见期直接向部委提交建议。',
  },
];

// Interactive Dataset 3: Healthcare Triage & €385 Eigen Risico Visualizer
export const HEALTH_STEPS = [
  {
    id: 'self',
    step: '01',
    name: 'Thuisarts.nl 自查',
    costTag: '€0 免费',
    costTone: 'free',
    when: '轻微发烧、感冒、皮疹或拿不准要不要就医',
    detail: '荷兰家庭医生协会官方维护的循证症状库，全荷 GP 都按同一套标准接诊。先查一下能清楚知道哪些是必须就医的警戒信号（alarmsignalen）。',
  },
  {
    id: 'gp',
    step: '02',
    name: '家庭医生（Huisarts）',
    costTag: '€0 免扣自付额',
    costTone: 'free',
    when: '日常看病、慢病管理、开检验单或专科转诊',
    detail: '看家庭医生和诊所护士本身完全不计入每年 €385 自付额（eigen risico）。复杂情况约诊时可直接要求 dubbel consult（20 分钟）。',
  },
  {
    id: 'specialist',
    step: '03',
    name: '化验 · 处方药 · 医院专科',
    costTag: '计入 €385 自付额',
    costTone: 'deductible',
    when: '经 GP 开具转诊单（verwijzing）或检验单后前往',
    detail: '抽血、影像检查、处方药和医院门诊会先从年度 €385 自付额里扣除，扣满后当年其余基础医保覆盖项目由保险全额报销（18 岁以下儿童免自付额）。',
  },
  {
    id: 'urgent',
    step: '04',
    name: '夜间诊所（HAP）或 112',
    costTag: 'HAP 免扣 · 急救计入',
    costTone: 'warn',
    when: '晚上/周末突发不能等到次日的急症，或危及生命',
    detail: '工作时间以外突发急症，先致电本地 Huisartsenpost（HAP，问诊免扣自付额）；若出现呼吸困难、剧烈胸痛或大出血等危及生命情况，直接拨打 112。',
  },
];

// Interactive Dataset 4: Work / Housing / Culture 3-Tab Visual Cards
export const WORK_LIFE_TABS = [
  {
    id: 'work',
    label: '职场与 OR',
    headline: '荷兰职场靠协商制度运转，不是老板单方面说了算',
    points: [
      { k: 'OR 职工委员会', v: '50 人以上公司依法必设；入职满 3 个月即有投票权与参选权，不限国籍，审议裁员与工时政策。' },
      { k: 'CAO 行业协议', v: '大学、医疗、科技与制造等多数行业都有统一 CAO，写明最低涨薪、年假与加班补偿。' },
      { k: 'VSO 14 天反悔期', v: '遇到解除合同协议别当场签字，通常可申请律师审阅费；签后仍有 14 天无理由撤销权。' },
    ],
  },
  {
    id: 'housing',
    label: '租房与 WWS',
    headline: '荷兰用打分制管房租，三条红线最值钱',
    ruler: [
      { range: '≤ 143 分', label: '社会保障房', tone: 'sage' },
      { range: '144–186 分', label: '中档受控租金', tone: 'blue' },
      { range: '≥ 187 分', label: '自由市场租金', tone: 'gold' },
    ],
    points: [
      { k: '14 天退押金', v: '正常退房无合法扣款须 14 天内全额退还；有扣款须 30 天内给明细，否则找市政 Meldpunt 免费投诉。' },
      { k: '6 个月查起租价', v: '搬入 6 个月内可找 Huurcommissie 核定起租价；书面报修满 6 周不修可申临时减租（€25 胜诉退还）。' },
      { k: 'VvE 公寓业委会', v: '买房公寓业主每年参加 VvE 大会，楼宇维修、保温改造与物业费涨跌全靠现场投票定。' },
    ],
  },
  {
    id: 'culture',
    label: '文化潜规则',
    headline: '看懂 4 个日常习惯，少踩 80% 沟通误会',
    points: [
      { k: 'Directheid（直率）', v: '荷兰人习惯直接指出问题，说「我不赞同」通常只针对事、不针对人；直接提需求反而更受尊重。' },
      { k: 'Agenda（预约文化）', v: '工作和私交都讲究提前看日历约好时间，临时登门往往会让人措手不及。' },
      { k: 'Tikkie（AA 分账）', v: '聚餐、合买礼物哪怕 €3 也会发 Tikkie 收款链接，代表清楚平等，不是计较。' },
      { k: 'Vereniging（协会与互助）', v: '体育/兴趣协会、图书馆免费 Taalcafé 是最地道的社交入口；遇歧视可免费匿名报 Discriminatie.nl。' },
    ],
  },
];

export function getTopicById(id) {
  const clean = String(id || '').trim().toLowerCase();
  return TOPICS.find(t => t.id === clean) || TOPICS[0];
}

export function rightsShareCopy(origin = 'https://hebaogj.xyz') {
  const base = String(origin || 'https://hebaogj.xyz').replace(/\/+$/, '');
  return `《荷兰图鉴》：把荷兰教育分轨与叠梯升学、五层政治投票、家庭医生 €385 自付额和职场租房文化做成了可点击的立体街区与互动图解。\n${base}/rights`;
}
