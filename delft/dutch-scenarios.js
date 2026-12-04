// Curated real-life Dutch roleplay scenarios for Chinese learners in the Netherlands.
// Shared by both frontend UI and Edge AI endpoint (`api/delft-ai.js`) so the server owns scenario prompts & goals.

export const DIALOG_CATEGORIES = [
  { id: 'all', label: '全部场景' },
  { id: 'week1', label: '第 1 周活下来' },
  { id: 'settle', label: '租房与看病' },
  { id: 'integrate', label: '职场与融入' },
];

export const PERSONAS = {
  friendly: {
    id: 'friendly',
    label: '耐心友好',
    badge: '新手推荐',
    desc: '语速温和、主动递台阶，适合 A0–A1 开口热身',
    promptRule: '性格温和耐心，用简短清晰的 A1 荷兰语回复（1-2句），适当给对方接话的台阶。',
  },
  normal: {
    id: 'normal',
    label: '日常本地人',
    badge: '真实体验',
    desc: '正常荷兰人交流习惯，会追问具体细节',
    promptRule: '表现像真实忙碌但礼貌的普通荷兰人，语气自然（常用 even / hoor / maar），会根据上下文追问必要细节。',
  },
  tough: {
    id: 'tough',
    label: '硬核挑战',
    badge: '地狱模式',
    desc: '惜字如金、有小脾气或坚持原则，练完现实里谁都不怕',
    promptRule: '表现略急躁、惜字如金或坚持荷兰本地规矩（如催促排队、先建议吃 Paracetamol、拒绝轻易降价），用真实口语略微施压，但只要对方说清理由就会松口。',
  },
};

export const SCENARIOS = [
  {
    id: 'ah_kassa',
    category: 'week1',
    level: 'A0–A1',
    title: 'Albert Heijn 收银台连环三问',
    subtitle: 'Bonuskaart、印花与小票，30 秒丝滑刷卡不切英语',
    place: '超市收银台 · Albert Heijn',
    npcName: 'Lisa（收银员）',
    rolePrompt: '你是荷兰 Albert Heijn 超市的收银员 Lisa。你需要按真实荷兰超市流程完成结账：问打折卡(Bonuskaart)、问是否要印花(zegels)或袋子、报总价(比如 €11,45)确认刷卡(pinnen)、问要不要小票(bonnetje)并礼貌道别。',
    goals: [
      { id: 'bonus', label: '回应 Bonuskaart（有或没有）' },
      { id: 'pay', label: '确认刷卡付款（pinnen）' },
      { id: 'receipt', label: '回应是否要小票（bonnetje）并道别' },
    ],
    openings: {
      friendly: {
        nl: 'Goedemiddag! Heeft u een Bonuskaart?',
        spokenNl: 'Goeiemiddag! Heb je een Bonuskaart?',
        zh: '下午好！您有 AH 打折卡吗？',
      },
      normal: {
        nl: 'Hoi! Bonuskaart erbij?',
        spokenNl: 'Hoi! Bonuskaartje erbij?',
        zh: '嗨！有打折卡一起扫吗？',
      },
      tough: {
        nl: 'Volgende graag! Bonuskaart? En wilt u zegels?',
        spokenNl: 'Volgende! Bonuskaart? Zegels erbij?',
        zh: '下一位快请！打折卡有吗？要集点印花吗？',
      },
    },
    initialHints: [
      {
        intent: '有卡，递给收银员扫',
        starter: 'Ja, ik heb een Bonuskaart. Alsjeblieft!',
        keywords: [
          { nl: 'alsjeblieft', zh: '给你/请', phon: '阿斯耶布利夫特' },
          { nl: 'Bonuskaart', zh: '打折卡', phon: '博努斯卡特' },
        ],
      },
      {
        intent: '没有卡，顺便说不要印花',
        starter: 'Nee, ik heb geen Bonuskaart, en geen zegels.',
        keywords: [
          { nl: 'geen', zh: '没有（接名词）', phon: '赫恩' },
          { nl: 'zegels', zh: '超市印花', phon: '泽赫尔斯' },
        ],
      },
      {
        intent: '想直接顺便说要刷卡',
        starter: 'Nee hoor, geen Bonuskaart. Ik wil graag pinnen.',
        keywords: [
          { nl: 'nee hoor', zh: '不用啦（柔和）', phon: '内·霍尔' },
          { nl: 'pinnen', zh: '刷银行卡', phon: '皮嫩' },
        ],
      },
    ],
  },
  {
    id: 'cafe_order',
    category: 'week1',
    level: 'A0–A1',
    title: '运河咖啡馆点单与改口味',
    subtitle: '点咖啡加燕麦奶/不加奶，问清甜点并结账',
    place: 'Delft 街角咖啡馆 · Het Café',
    npcName: 'Bram（咖啡师）',
    rolePrompt: '你是 Delft 一家温馨街角咖啡馆的咖啡师 Bram。招呼客人点单，询问堂食还是带走(hier opdrinken of meenemen)、要不要加奶或甜点(appeltaart / stroopwafel)，最后报价格结账。',
    goals: [
      { id: 'order', label: '点一杯饮品并说明口味（如加奶/黑咖啡/燕麦奶）' },
      { id: 'stay', label: '说清堂食（hier）还是带走（meenemen）' },
      { id: 'pay', label: '问价或确认刷卡买单' },
    ],
    openings: {
      friendly: {
        nl: 'Goedemorgen! Welkom! Wat wilt u drinken?',
        spokenNl: 'Goeiemorgen! Zeg het maar, wat mag het zijn?',
        zh: '早上好！欢迎光临！您想喝点什么？',
      },
      normal: {
        nl: 'Hoi! Zeg het maar, wat kan ik voor je maken?',
        spokenNl: 'Hoi! Zeg \'t maar, koffie?',
        zh: '嗨！请讲，我能给你做点什么？',
      },
      tough: {
        nl: 'Ja, zegt u het maar! We hebben het druk vandaag.',
        spokenNl: 'Ja zeg \'t maar! Even snel, \'t is druk.',
        zh: '来，请快点单！今天店里忙得很。',
      },
    },
    initialHints: [
      {
        intent: '礼貌点一杯拿铁/加奶咖啡，堂食',
        starter: 'Hoi! Mag ik een koffie met melk, alsjeblieft? Voor hier.',
        keywords: [
          { nl: 'Mag ik ...?', zh: '请给我……好吗', phon: '马赫·伊克' },
          { nl: 'met melk', zh: '加奶', phon: '梅特·梅尔克' },
        ],
      },
      {
        intent: '想要燕麦奶拿铁带走',
        starter: 'Ik wil graag een cappuccino met havermelk om mee te nemen.',
        keywords: [
          { nl: 'havermelk', zh: '燕麦奶', phon: '哈费尔梅尔克' },
          { nl: 'meenemen', zh: '带走', phon: '梅内门' },
        ],
      },
      {
        intent: '点黑咖啡顺便问有没有苹果派',
        starter: 'Een zwarte koffie graag. Hebben jullie ook appeltaart?',
        keywords: [
          { nl: 'zwart', zh: '黑咖啡', phon: '兹瓦尔特' },
          { nl: 'appeltaart', zh: '荷兰苹果派', phon: '阿珀尔塔尔特' },
        ],
      },
    ],
  },
  {
    id: 'ns_station',
    category: 'week1',
    level: 'A1',
    title: 'NS 火车临时换站台问路',
    subtitle: '听懂 spoor 与 in plaats van，确认直达还是换乘',
    place: 'Delft 火车站 · NS Perron',
    npcName: 'Kees（NS 站务员）',
    rolePrompt: '你是 Delft 火车站的 NS 工作人员 Kees。今天去 Rotterdam 或 Amsterdam 的列车临时从 spoor 2 改到了 spoor 4，且有 5 分钟小晚点。自然回答旅客关于站台、发车时间和是否需要换乘(overstappen)的问题。',
    goals: [
      { id: 'dest', label: '说明要去的目的地并询问站台（spoor）' },
      { id: 'confirm', label: '确认发车时间或是否晚点（vertraging）' },
      { id: 'transfer', label: '问清是否直达或需要换乘（overstappen）' },
    ],
    openings: {
      friendly: {
        nl: 'Goedemiddag! Kan ik u helpen? Waar wilt u naartoe?',
        spokenNl: 'Goeiemiddag! Kan \'k je helpen? Waar moet je heen?',
        zh: '下午好！需要帮忙吗？您想去哪里？',
      },
      normal: {
        nl: 'Hallo, zeg het maar. Zoekt u een bepaalde trein?',
        spokenNl: 'Hoi, zeg \'t maar. Welke trein zoek je?',
        zh: '你好请说，您在找哪班火车？',
      },
      tough: {
        nl: 'Ja? Even kort graag, er zijn veel vertragingen vandaag.',
        spokenNl: 'Ja? Zeg \'t snel, alles heeft vertraging vandaag.',
        zh: '嗯？长话短说，今天一堆车晚点。',
      },
    },
    initialHints: [
      {
        intent: '问去鹿特丹的火车在几站台',
        starter: 'Pardon, van welk spoor vertrekt de trein naar Rotterdam?',
        keywords: [
          { nl: 'spoor', zh: '站台/轨道', phon: '斯波尔' },
          { nl: 'vertrekt', zh: '出发', phon: '费尔特雷克特' },
        ],
      },
      {
        intent: '用简单句问去阿姆斯特丹怎么坐',
        starter: 'Hallo, ik wil naar Amsterdam. Welk spoor moet ik hebben?',
        keywords: [
          { nl: 'naar', zh: '去往', phon: '纳尔' },
          { nl: 'trein', zh: '火车', phon: '特赖因' },
        ],
      },
    ],
  },
  {
    id: 'marktplaats',
    category: 'week1',
    level: 'A1',
    title: 'Marktplaats 二手砍价与约自取',
    subtitle: '礼貌询问二手自行车，砍一点价并敲定上门时间',
    place: '二手交易聊天 · Marktplaats',
    npcName: 'Sanne（荷兰卖家）',
    rolePrompt: '你是居住在 Delft 的荷兰人 Sanne，在 Marktplaats 上以 €95 出售一辆九成新老奶奶自行车(omafiets)，带双锁。如果对方礼貌砍价到 €75–€85 可以成交，砍太狠(如 €40)要礼貌但坚定拒绝；谈妥后约定自取(ophalen)时间。',
    goals: [
      { id: 'ask', label: '询问自行车是否还在或车况/车锁情况' },
      { id: 'offer', label: '礼貌出一个心理价位（砍价）' },
      { id: 'pickup', label: '约好具体自取时间（ophalen）' },
    ],
    openings: {
      friendly: {
        nl: 'Hoi! Leuk dat je interesse hebt in de fiets. Hij is nog beschikbaar!',
        spokenNl: 'Hoi! Leuk dat je mailt, de fiets is er nog hoor!',
        zh: '嗨！很高兴你对这辆自行车感兴趣，它还在哦！',
      },
      normal: {
        nl: 'Hoi, ja de fiets staat er nog. De vraagprijs is 95 euro.',
        spokenNl: 'Hoi, ja hij is er nog. Ik wil er 95 euro voor.',
        zh: '嗨，车还在，心理价是 95 欧。',
      },
      tough: {
        nl: 'Hoi. Hij is nog beschikbaar, maar ik reageer niet op onzinbiedingen.',
        spokenNl: 'Hoi. Hij is er nog, maar geen onzinbiedingen graag.',
        zh: '嗨，车还在，但不回复离谱砍价哈。',
      },
    },
    initialHints: [
      {
        intent: '先问车况和有没有双锁',
        starter: 'Hoi Sanne! Werken de remmen goed? Zit er ook een slot bij?',
        keywords: [
          { nl: 'slot', zh: '车锁', phon: '斯洛特' },
          { nl: 'remmen', zh: '刹车', phon: '雷门' },
        ],
      },
      {
        intent: '礼貌出价 80 欧并说今天就能自取',
        starter: 'Kan ik hem voor 80 euro kopen? Ik kan hem vanavond ophalen.',
        keywords: [
          { nl: 'ophalen', zh: '自取', phon: '奥普哈伦' },
          { nl: 'vanavond', zh: '今晚', phon: '范阿方特' },
        ],
      },
    ],
  },
  {
    id: 'huisarts_appt',
    category: 'settle',
    level: 'A1–A2',
    title: '给 Huisarts（家庭医生）打电话约诊',
    subtitle: '说清症状、核对生日、躲开 half tien 时间坑（不被 Paracetamol 劝退！）',
    place: '诊所电话 · Huisartsenpraktijk',
    npcName: 'Mevrouw De Vries（医生助理）',
    rolePrompt: '你是荷兰家庭医生诊所的助理 Mevrouw De Vries。按荷兰真实看病流程：先问症状和持续几天；核对姓名和出生日期(geboortedatum)；如果是在 tough 模式下，先建议对方多喝水吃两天 paracetamol 观察，直到对方明确说明有发烧/睡不着/持续多天再安排就诊时间，并故意给出一个带 half tien (9:30) 或 kwart over tien (10:15) 的时间测试对方是否听懂。',
    goals: [
      { id: 'symptom', label: '说明症状及已经持续了几天' },
      { id: 'dob', label: '回答核验信息（姓名或出生日期）' },
      { id: 'time', label: '确认具体就诊时间（注意 half tien = 9:30）' },
      { id: 'bye', label: '确认就诊并礼貌结束通话' },
    ],
    openings: {
      friendly: {
        nl: 'Goedemorgen, huisartsenpraktijk Delft, met mevrouw De Vries. Waarmee kan ik u helpen?',
        spokenNl: 'Goeiemorgen, praktijk Delft, met De Vries. Zegt u \'t maar.',
        zh: '早上好，Delft 家庭医生诊所，我是 De Vries 女士。请问有什么可以帮您？',
      },
      normal: {
        nl: 'Goedemorgen, huisartsenpraktijk, met De Vries. Wat zijn uw klachten?',
        spokenNl: 'Goeiemorgen, met de assistente. Wat zijn de klachten precies?',
        zh: '早上好，家庭医生诊所。请问您具体有什么不舒服？',
      },
      tough: {
        nl: 'Huisartsenpraktijk. Het spreekuur zit vandaag bijna vol, dus zegt u het maar.',
        spokenNl: 'Praktijk. We zitten eig\'lijk helemaal vol vandaag, zeg \'t maar.',
        zh: '医生诊所。今天号基本满啦，您请说是什么情况。',
      },
    },
    initialHints: [
      {
        intent: '说明想预约，已经咳嗽发烧三天',
        starter: 'Goedemorgen, ik wil graag een afspraak maken. Ik hoest al drie dagen en heb koorts.',
        keywords: [
          { nl: 'afspraak maken', zh: '预约', phon: '阿夫斯普拉克·马肯' },
          { nl: 'hoest', zh: '咳嗽', phon: '胡斯特' },
          { nl: 'koorts', zh: '发烧', phon: '科尔茨' },
        ],
      },
      {
        intent: '用中荷混说先开口（零基础救命！）',
        starter: 'Goedemorgen, ik wil een afspraak maken, 我喉咙痛发烧两天了',
        keywords: [
          { nl: 'keelpijn', zh: '喉咙痛', phon: '凯尔派因' },
          { nl: 'al twee dagen', zh: '已经两天', phon: '阿尔·特威·达亨' },
        ],
      },
    ],
  },
  {
    id: 'verhuurder_repair',
    category: 'settle',
    level: 'A1–A2',
    title: '给房东报修暖气 / 漏水',
    subtitle: '说清哪里坏了、房间有多冷，敲定维修工上门时间',
    place: '租房沟通 · De Verhuurder',
    npcName: 'Henk（荷兰房东）',
    rolePrompt: '你是荷兰房东 Henk。租客向你反映房子里的暖气(verwarming)坏了或水管漏水(lekt)。你需要问清具体问题、从什么时候开始、让租客先确认是否检查过开关/水压，然后安排维修工(monteur)周四下午 13:00–15:00 上门，并确认租客是否在家。',
    goals: [
      { id: 'issue', label: '说明屋里什么坏了以及从什么时候开始' },
      { id: 'request', label: '提出派维修工（monteur）上门的请求' },
      { id: 'slot', label: '敲定自己在家等维修工的时间' },
    ],
    openings: {
      friendly: {
        nl: 'Hallo! Met Henk. Is alles goed in de woning, of is er een probleem?',
        spokenNl: 'Hoi, met Henk! Alles goed in huis of is er iets kapot?',
        zh: '你好！我是房东 Henk。房子一切都好吗，还是出了什么问题？',
      },
      normal: {
        nl: 'Goedemiddag, met Henk. Waarover belt u?',
        spokenNl: 'Goeiemiddag, met Henk. Zeg \'t maar, wat is er aan de hand?',
        zh: '下午好，我是 Henk。请问打来有什么事？',
      },
      tough: {
        nl: 'Met Henk. Ik heb maar twee minuten, wat is het probleem?',
        spokenNl: 'Henk hier. Heb even weinig tijd, wat is er stuk?',
        zh: '我是 Henk，我就两分钟时间，啥东西坏了？',
      },
    },
    initialHints: [
      {
        intent: '说明暖气昨天起就不工作了，屋里很冷',
        starter: 'Goedemiddag Henk, de verwarming werkt niet sinds gisteren. Het is erg koud in huis.',
        keywords: [
          { nl: 'de verwarming', zh: '暖气', phon: '费尔瓦尔明' },
          { nl: 'werkt niet', zh: '不工作了', phon: '韦尔克特·尼特' },
          { nl: 'sinds gisteren', zh: '从昨天起', phon: '辛斯·希斯特伦' },
        ],
      },
      {
        intent: '请求房东派维修工过来',
        starter: 'De kraan in de keuken lekt. Kunt u een monteur sturen?',
        keywords: [
          { nl: 'lekt', zh: '漏水', phon: '莱克特' },
          { nl: 'monteur', zh: '维修工', phon: '蒙特厄尔' },
        ],
      },
    ],
  },
  {
    id: 'gemeente_move',
    category: 'settle',
    level: 'A1–A2',
    title: '市政府搬家落户登记咨询',
    subtitle: '问清新地址登记材料，改约合适办理时间',
    place: '市政大厅 · Gemeente Delft',
    npcName: 'Anouk（市政窗口人员）',
    rolePrompt: '你是 Delft 市政府的窗口工作人员 Anouk。居民刚搬到新住址想办地址变更(adreswijziging / nieuw adres doorgeven)。告知对方需要带有效身份证件(identiteitsbewijs / paspoort)和租房合同(huurcontract)，也可以在线(online)办理或预约周三上午。',
    goals: [
      { id: 'move', label: '说明自己搬家了，想登记新地址' },
      { id: 'docs', label: '问清需要带哪些材料（documenten）' },
      { id: 'plan', label: '确认在线办或敲定预约时间' },
    ],
    openings: {
      friendly: {
        nl: 'Goedemorgen, welkom bij de gemeente Delft! Waarmee kan ik u helpen?',
        spokenNl: 'Goeiemorgen! Welkom bij de gemeente. Zegt u \'t maar!',
        zh: '早上好，欢迎来到 Delft 市政府！请问有什么可以帮您？',
      },
      normal: {
        nl: 'Goedemorgen, gemeente Delft. Heeft u een afspraak?',
        spokenNl: 'Goeiemorgen. Heeft u een afspraak gemaakt?',
        zh: '早上好，Delft 市政府。您有预约吗？',
      },
      tough: {
        nl: 'Zonder afspraak kunnen we u vandaag niet helpen. Waarvoor komt u precies?',
        spokenNl: 'Zonder afspraak lukt \'t vandaag echt niet hoor. Waarvoor bent u hier?',
        zh: '没预约今天真办不了哦。您具体是来办什么业务的？',
      },
    },
    initialHints: [
      {
        intent: '说明搬家了，想登记新地址并问要带什么材料',
        starter: 'Goedemorgen, ik ben verhuisd en wil mijn nieuwe adres doorgeven. Welke documenten heb ik nodig?',
        keywords: [
          { nl: 'verhuisd', zh: '搬家了', phon: '费尔豪斯特' },
          { nl: 'adres doorgeven', zh: '申报地址', phon: '阿德雷斯·多尔赫芬' },
        ],
      },
      {
        intent: '问能不能在线预约',
        starter: 'Ik heb nog geen afspraak. Kan ik dat online regelen?',
        keywords: [
          { nl: 'online', zh: '在线', phon: '翁莱因' },
          { nl: 'regelen', zh: '办理/安排', phon: '雷赫伦' },
        ],
      },
    ],
  },
  {
    id: 'buren_noise',
    category: 'settle',
    level: 'A1–A2',
    title: '和荷兰邻居沟通派对噪音',
    subtitle: '礼貌但不憋屈，用 even / misschien 商量调小音量',
    place: '公寓楼道 · Nummer 18',
    npcName: 'Jeroen（楼上邻居）',
    rolePrompt: '你是住在 18 号的荷兰年轻人 Jeroen，今晚在家开生日小派对音乐放得有点大。你本质上是友善的荷兰邻居，如果对方礼貌说明原因（比如明天要早起上班/考试）并提出调小音量，你会爽快答应并在 11 点结束；如果对方语气生硬像命令，你会稍微解释今天是生日。',
    goals: [
      { id: 'greet', label: '友好开场并说明音乐太吵的问题' },
      { id: 'reason', label: '给出一个具体原因（如明天要早起/上班）' },
      { id: 'agree', label: '礼貌请求调低音量并达成共识' },
    ],
    openings: {
      friendly: {
        nl: 'Oh, hoi buurman! Sorry, staat de muziek te hard?',
        spokenNl: 'Hé, hoi buur! Oeps, staat de muziek wat te hard?',
        zh: '哦，嗨邻居！不好意思，音乐是不是放太响啦？',
      },
      normal: {
        nl: 'Hoi! Wij vieren mijn verjaardag vanavond. Is er iets?',
        spokenNl: 'Hoi! Ik ben jarig vanavond, gezellig toch? Is er wat?',
        zh: '嗨！我们今晚庆祝我生日呢，有事吗？',
      },
      tough: {
        nl: 'Hé, het is zaterdagavond hoor! We mogen toch wel even een feestje geven?',
        spokenNl: 'Hé, \'t is zaterdagavond hoor! Even een feestje moet toch kunnen?',
        zh: '嘿，今晚可是周六晚上呀！开个小派对不过分吧？',
      },
    },
    initialHints: [
      {
        intent: '先祝生日快乐，再礼貌说明明天要早起请调低音量',
        starter: 'Gefeliciteerd! De muziek staat erg hard en ik moet morgen vroeg werken. Kan het misschien wat zachter?',
        keywords: [
          { nl: 'gefeliciteerd', zh: '恭喜/生日快乐', phon: '赫费利西泰尔特' },
          { nl: 'zachter', zh: '小声一点', phon: '扎赫特尔' },
        ],
      },
      {
        intent: '简洁表达音乐有点吵并问几点结束',
        starter: 'Hoi buurman, ik heb last van de muziek. Hoe laat is het feest afgelopen?',
        keywords: [
          { nl: 'last van', zh: '受……困扰', phon: '拉斯·范' },
          { nl: 'afgelopen', zh: '结束', phon: '阿夫赫洛盆' },
        ],
      },
    ],
  },
  {
    id: 'ziekmelden',
    category: 'integrate',
    level: 'A1–A2',
    title: '早起给荷兰老板请病假',
    subtitle: '九点前打电话 Ziekmelden，交代会议并约定回岗',
    place: '工作电话 · Ziekmelden',
    npcName: 'Mark（荷兰主管）',
    rolePrompt: '你是团队的荷兰主管 Mark。按照荷兰职场习惯，员工生病当天不能强撑上班，你很关心对方，但需要知道今天与客户的会议怎么处理，以及大概什么时候再联系汇报恢复情况。',
    goals: [
      { id: 'sick', label: '明确说明今天生病不能上班（ziek）' },
      { id: 'handover', label: '交代今天的会议或工作安排' },
      { id: 'followup', label: '约定明天何时再联系' },
    ],
    openings: {
      friendly: {
        nl: 'Goedemorgen! Met Mark. Hoe gaat het?',
        spokenNl: 'Goeiemorgen! Met Mark. Alles goed?',
        zh: '早上好！我是 Mark，还好吗？',
      },
      normal: {
        nl: 'Goedemorgen, Mark hier. Zeg het maar.',
        spokenNl: 'Morgen, Mark hier. Zeg \'t maar.',
        zh: '早上好，我是 Mark，请讲。',
      },
      tough: {
        nl: 'Goedemorgen. Zeg, ben je onderweg? De meeting begint om tien uur.',
        spokenNl: 'Morgen! Ben je d\'r al bijna? Om tien uur hebben we die meeting.',
        zh: '早啊，你在路上了吗？十点还有那个会呢。',
      },
    },
    initialHints: [
      {
        intent: '说明发烧生病了今天无法工作',
        starter: 'Goedemorgen Mark, ik ben helaas ziek en kan vandaag niet werken.',
        keywords: [
          { nl: 'ziek', zh: '生病', phon: '齐克' },
          { nl: 'vandaag', zh: '今天', phon: '范达赫' },
        ],
      },
      {
        intent: '顺带说明把十点的会改到明天',
        starter: 'Ik ben ziek. Kan de afspraak van tien uur naar morgen?',
        keywords: [
          { nl: 'afspraak', zh: '会议/约定', phon: '阿夫斯普拉克' },
          { nl: 'naar morgen', zh: '改到明天', phon: '纳尔·莫尔亨' },
        ],
      },
    ],
  },
  {
    id: 'smalltalk_tikkie',
    category: 'integrate',
    level: 'A1–A2',
    title: '荷兰同事闲聊、约咖啡与 Tikkie',
    subtitle: '接住天气吐槽，用荷兰式直爽敲定周末约局与 AA',
    place: '茶水间 · Koffiehoek',
    npcName: 'Eva（荷兰同事）',
    rolePrompt: '你是热情的荷兰同事 Eva，在茶水间倒咖啡。先聊荷兰鬼天气(tegenwind / regen)或周末计划，接着提议这周六下午两点去城里喝咖啡(koffie drinken)，并聊起上次团建的 Tikkie。如果对方周六两点没空，灵活改到周日或三点。',
    goals: [
      { id: 'weather', label: '接住荷兰式天气/近况寒暄' },
      { id: 'coffee', label: '回应喝咖啡邀请（答应或改时间地点）' },
      { id: 'tikkie', label: '自然回应 AA 或 Tikkie 话题' },
    ],
    openings: {
      friendly: {
        nl: 'Hoi! Wat een weer vandaag, hè? Alles goed met jou?',
        spokenNl: 'Hoi! Wat \'n rotweer vandaag, hè? Alles goed?',
        zh: '嗨！今天这什么鬼天气呀，对吧？你都还好吗？',
      },
      normal: {
        nl: 'Hoi! Lekker druk vandaag? Zullen we zaterdag om twee uur koffie drinken?',
        spokenNl: 'Hoi! Druk, druk, druk? Zullen we zaterdag om twee uur ff koffie doen?',
        zh: '嗨！今天忙疯了吧？周六两点要不要一起喝杯咖啡？',
      },
      tough: {
        nl: 'Hé! Heb je mijn Tikkie van gisteren al gezien? En heb je trouwens zaterdag tijd?',
        spokenNl: 'Hé! M\'n Tikkie al gezien? Trouwens, zaterdag nog plannen?',
        zh: '嘿！昨天我发的 Tikkie 看到了吗？顺便问下周六有安排吗？',
      },
    },
    initialHints: [
      {
        intent: '附和天气很糟，顺口问对方好不好',
        starter: 'Ja echt erg, veel regen en tegenwind! Met mij gaat het goed, en met jou?',
        keywords: [
          { nl: 'tegenwind', zh: '逆风', phon: '泰亨温特' },
          { nl: 'en met jou?', zh: '你呢？', phon: '恩·梅特·尧' },
        ],
      },
      {
        intent: '说周六两点不行，周日十一点可以',
        starter: 'Gezellig! Zaterdag om twee uur kan ik niet, maar zondag om elf uur wel.',
        keywords: [
          { nl: 'gezellig', zh: '开心/热闹', phon: '赫泽利赫' },
          { nl: 'wel', zh: '倒是（可以）', phon: '韦尔' },
        ],
      },
    ],
  },
];

export const SCENARIO_COMICS = {
  ah_kassa: {
    image: '/delft/comic-scenes/ah_kassa.webp',
    openSfx: 'BEEP!',
    hotspots: [
      { x: 27, y: 60, nl: 'de Bonuskaart', zh: 'AH 打折卡', phon: '博努斯卡特' },
      { x: 35, y: 76, nl: 'pinnen', zh: '刷银行卡', phon: '皮嫩' },
      { x: 18, y: 78, nl: 'het bonnetje', zh: '购物小票', phon: '博内切' },
    ],
  },
  cafe_order: {
    image: '/delft/comic-scenes/cafe_order.webp',
    openSfx: 'SISS~',
    hotspots: [
      { x: 34, y: 56, nl: 'een koffie', zh: '一杯咖啡', phon: '科菲' },
      { x: 44, y: 70, nl: 'appeltaart', zh: '荷兰苹果派', phon: '阿珀尔塔尔特' },
      { x: 20, y: 76, nl: 'havermelk', zh: '燕麦奶', phon: '哈费尔梅尔克' },
    ],
  },
  ns_station: {
    image: '/delft/comic-scenes/ns_station.webp',
    openSfx: 'DING-DONG!',
    hotspots: [
      { x: 76, y: 54, nl: 'de trein', zh: '火车', phon: '特赖因' },
      { x: 41, y: 74, nl: 'het spoor', zh: '站台/股道', phon: '斯波尔' },
      { x: 17, y: 60, nl: 'de fiets', zh: '自行车', phon: '菲茨' },
    ],
  },
  marktplaats: {
    image: '/delft/comic-scenes/marktplaats.webp',
    openSfx: 'TRING!',
    hotspots: [
      { x: 29, y: 49, nl: 'de fietsbel', zh: '车铃', phon: '菲茨贝尔' },
      { x: 34, y: 64, nl: 'de fietsmand', zh: '车筐', phon: '菲茨曼特' },
      { x: 11, y: 61, nl: 'het zadel', zh: '车座', phon: '扎德尔' },
    ],
  },
  huisarts_appt: {
    image: '/delft/comic-scenes/huisarts_appt.webp',
    openSfx: 'TRING-TRING!',
    hotspots: [
      { x: 26, y: 34, nl: 'bellen', zh: '打电话', phon: '贝伦' },
      { x: 29, y: 66, nl: 'een afspraak', zh: '预约', phon: '阿夫斯普拉克' },
      { x: 19, y: 74, nl: 'Paracetamol', zh: '万能止痛药', phon: '帕拉塞塔莫尔' },
    ],
  },
  verhuurder_repair: {
    image: '/delft/comic-scenes/verhuurder_repair.webp',
    openSfx: 'KLONK!',
    hotspots: [
      { x: 38, y: 76, nl: 'de verwarming', zh: '暖气', phon: '费尔瓦尔明' },
      { x: 30, y: 60, nl: 'repareren', zh: '修理', phon: '雷帕雷伦' },
      { x: 40, y: 36, nl: 'het raam', zh: '窗户', phon: '拉姆' },
    ],
  },
  gemeente_move: {
    image: '/delft/comic-scenes/gemeente_move.webp',
    openSfx: 'KLIK!',
    hotspots: [
      { x: 24, y: 74, nl: 'het paspoort', zh: '护照', phon: '帕斯波尔特' },
      { x: 34, y: 52, nl: 'inschrijven', zh: '注册登记', phon: '因斯赫赖芬' },
      { x: 15, y: 76, nl: 'het huurcontract', zh: '租房合同', phon: '许尔孔特拉克特' },
    ],
  },
  buren_noise: {
    image: '/delft/comic-scenes/buren_noise.webp',
    openSfx: 'KLOP KLOP!',
    hotspots: [
      { x: 20, y: 63, nl: 'de muziek', zh: '音乐', phon: '米齐克' },
      { x: 41, y: 46, nl: 'de deur', zh: '门', phon: '德尔' },
      { x: 21, y: 47, nl: 'zachter', zh: '小声一点', phon: '扎赫特尔' },
    ],
  },
  ziekmelden: {
    image: '/delft/comic-scenes/ziekmelden.webp',
    openSfx: 'BZZT!',
    hotspots: [
      { x: 30, y: 34, nl: 'ziekmelden', zh: '请病假', phon: '齐克梅尔登' },
      { x: 56, y: 70, nl: 'de vergadering', zh: '会议', phon: '费尔哈德林' },
      { x: 32, y: 78, nl: 'thuiswerken', zh: '居家办公', phon: '陶斯韦尔肯' },
    ],
  },
  smalltalk_tikkie: {
    image: '/delft/comic-scenes/smalltalk_tikkie.webp',
    openSfx: 'PING!',
    hotspots: [
      { x: 44, y: 65, nl: 'een Tikkie', zh: 'AA 收款链接', phon: '蒂基' },
      { x: 36, y: 67, nl: 'een bakkie', zh: '一杯咖啡（口语）', phon: '巴基' },
      { x: 11, y: 78, nl: 'stroopwafel', zh: '荷兰焦糖华夫饼', phon: '斯特罗普瓦费尔' },
    ],
  },
};

SCENARIOS.forEach(s => {
  s.comic = SCENARIO_COMICS[s.id] || { image: '', openSfx: 'Hoi!', hotspots: [] };
});

export function getScenarioById(id) {
  return SCENARIOS.find(s => s.id === id) || null;
}

export function buildRoleplayPrompt({ scenario, personaId = 'friendly', level = 'a1', history = [], userMessage = '', completedGoals = [], weakSpots = [] }) {
  const persona = PERSONAS[personaId] || PERSONAS.friendly;
  const doneSet = new Set(Array.isArray(completedGoals) ? completedGoals : []);
  const remainingGoals = scenario.goals.filter(g => !doneSet.has(g.id));
  const safeHistory = (Array.isArray(history) ? history : []).slice(-10);
  const levelGuide = level === 'a0'
    ? 'A0 零基础（回复简短，每句不超过12词，优先高频基础词）'
    : level === 'a2'
      ? 'A2 进阶日常（正常荷兰日常表达，允许常见从句 want/omdat/als）'
      : 'A1 日常起步（简单清晰的荷兰日常短句，1-2 句）';

  const transcript = safeHistory.length
    ? safeHistory.map(m => `${m.role === 'user' ? '学习者' : scenario.npcName}: ${m.text}`).join('\n')
    : '（首轮回应）';

  const weakSpotLine = Array.isArray(weakSpots) && weakSpots.length
    ? `\n【学习者历史高频薄弱点】\n${weakSpots.slice(0, 3).join('、')}（如果本轮恰好自然相关，可在回复或提示里顺带制造一次练习机会，不要生硬说教）`
    : '';

  return `你同时扮演两个角色：
1. 荷兰生活情景模拟中的真实本地 NPC：${scenario.npcName}（场景：${scenario.title}，地点：${scenario.place}）。
2. 一位克制、高情商、专教中国人在荷兰生活开口说荷兰语的私教。

【NPC 设定】
${scenario.rolePrompt}
【当前 NPC 性格难度】
${persona.label}：${persona.promptRule}
【学习者当前目标水平】
${levelGuide}${weakSpotLine}

【本场景办事目标（共 ${scenario.goals.length} 项）】
${scenario.goals.map(g => `- id="${g.id}" | ${doneSet.has(g.id) ? '[已完成]' : '[未完成]'} ${g.label}`).join('\n')}
尚待完成目标：${remainingGoals.map(g => g.id).join(', ') || '全部已完成'}

【此前对话】
${transcript}

【学习者本轮刚说的话】
${userMessage}

请严格输出单个合法 JSON 对象，不要输出任何 Markdown 代码块或额外文本：
{
  "understoodUserNl": "如果学习者夹杂了中文或表达极不完整，帮他整理成贴近原意的自然 A1/A2 荷兰语（供跟读）；如果他已经全用正常荷兰语表达，可返回空字符串或微调后的句子",
  "wasMixedChinese": true或false（学习者输入里是否包含中文）,
  "npcReply": {
    "nl": "NPC 的清晰标准荷兰语回复（推进剧情，1-2 句；若所有目标已达成则自然礼貌收尾）",
    "spokenNl": "同一句话在荷兰街头真实会怎么说（带口语连读/缩略如 Goeiemorgen / 't / ff / hoor / maar，让耳朵脱敏）",
    "zh": "准确自然的中文翻译"
  },
  "npcMood": "friendly" | "curious" | "impatient" | "happy" | "surprised"（最贴合本轮 NPC 语气的情绪状态，用于漫画分镜演出）,
  "comicSfx": "极短的欧漫拟声词或荷兰口语感叹贴纸（1-2词，最多16字符，如 BEEP! / TOP! / HM? / ZUCHT... / PRIMA! / PARACETAMOL?）",
  "newlyCompletedGoalIds": ["本轮学习者刚达成的未完成目标 id，没有则 []"],
  "allGoalsDone": true或false（合并已完成目标后，全部 ${scenario.goals.length} 项是否都已达成）,
  "coaching": {
    "needed": true或false,
    "severity": "none" | "tip" | "fix",
    "original": "有问题的荷语片段（needed=false 时为空字符串）",
    "better": "更自然的荷语改法（needed=false 时为空字符串）",
    "reasonZh": "不超过35字的通俗中文解释（不要堆砌术语，needed=false 时为空字符串）",
    "weakSpotTag": "可选短标签，仅从：V2 语序 | de/het 冠词 | niet/geen 否定 | 时间表达 | 动词变位 | 礼貌语气 中选一个，无则空字符串"
  },
  "nativeUpgrade": {
    "nl": "如果本轮学习者说得虽对但偏生硬/教科书，给 1 句荷兰本地人真会说的地道口语升级版；若已经很自然则为空字符串",
    "noteZh": "一句话点出妙处（如加 hoor / even / maar 软化语气），没有升级版则空字符串"
  },
  "nextHints": [
    {
      "intent": "下一步可选择的真实意图（中文，12字以内）",
      "starter": "对应的一句可直接说出口的 A1/A2 荷语参考句",
      "keywords": [
        { "nl": "荷语关键词", "zh": "中文", "phon": "简洁中文谐音" }
      ]
    }
  ],
  "closingSummary": null 或当 allGoalsDone=true 时输出 {
    "headlineZh": "1句有成就感的中文通关评语",
    "takeaways": [
      { "nl": "本场最值得带出门的荷语金句", "zh": "中文意思" }
    ]
  }
}

严格遵守以下原则：
1. **克制纠错（最重要！）**：如果学习者意思清楚、没有影响理解或明显语法硬伤，coaching.needed 必须为 false、severity 为 "none"！绝不吹毛求疵打断聊天。仅在 V2 动词第二位错、niet/geen 混用、half tien 时间理解错、明显语病或语气过硬时才设 needed=true。
2. **中荷混说救场**：只要学习者夹杂中文（如"Ik wil afspraak maken, 我咳嗽三天了"），wasMixedChinese=true，understoodUserNl 给出完整自然荷语，且 NPC 照常无缝接话推进剧情，绝不批评对方用了中文！
3. **剧情推进**：NPC 必须根据学习者真实说了什么来回应（例如改时间、问生日、回应砍价），绝不机械重复。
4. **nextHints**：如果 allGoalsDone=false，提供 2 到 3 个不同意图的下一步回复提示；如果 allGoalsDone=true，可返回 []。`;
}

const VALID_WEAK_TAGS = new Set(['V2 语序', 'de/het 冠词', 'niet/geen 否定', '时间表达', '动词变位', '礼貌语气']);
const VALID_MOODS = new Set(['friendly', 'curious', 'impatient', 'happy', 'surprised']);

export function sanitizeRoleplayTurn(raw, scenario, prevCompleted = []) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const validGoalIds = new Set(scenario.goals.map(g => g.id));
  const prevSet = new Set((Array.isArray(prevCompleted) ? prevCompleted : []).filter(id => validGoalIds.has(id)));
  const newly = (Array.isArray(obj.newlyCompletedGoalIds) ? obj.newlyCompletedGoalIds : [])
    .map(id => String(id || '').trim())
    .filter(id => validGoalIds.has(id) && !prevSet.has(id));
  newly.forEach(id => prevSet.add(id));

  const completedGoalIds = [...prevSet];
  const allGoalsDone = Boolean(obj.allGoalsDone) || completedGoalIds.length >= scenario.goals.length;

  const npc = obj.npcReply && typeof obj.npcReply === 'object' ? obj.npcReply : {};
  const nl = String(npc.nl || '').trim().slice(0, 420) || 'Prima! Zegt u het maar.';
  const spokenNl = String(npc.spokenNl || '').trim().slice(0, 420) || nl;
  const zh = String(npc.zh || '').trim().slice(0, 420) || '好的，请继续说。';

  const rawMood = String(obj.npcMood || '').trim().toLowerCase();
  const npcMood = VALID_MOODS.has(rawMood) ? rawMood : (allGoalsDone ? 'happy' : 'friendly');
  const comicSfx = String(obj.comicSfx || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 18) || (allGoalsDone ? 'TOP!' : '');

  const coachRaw = obj.coaching && typeof obj.coaching === 'object' ? obj.coaching : {};
  const severity = ['none', 'tip', 'fix'].includes(coachRaw.severity) ? coachRaw.severity : 'none';
  const needed = Boolean(coachRaw.needed) && severity !== 'none' && Boolean(String(coachRaw.better || coachRaw.reasonZh || '').trim());
  const rawTag = String(coachRaw.weakSpotTag || '').trim();
  const coaching = {
    needed,
    severity: needed ? severity : 'none',
    original: needed ? String(coachRaw.original || '').trim().slice(0, 200) : '',
    better: needed ? String(coachRaw.better || '').trim().slice(0, 220) : '',
    reasonZh: needed ? String(coachRaw.reasonZh || '').trim().slice(0, 140) : '',
    weakSpotTag: needed && VALID_WEAK_TAGS.has(rawTag) ? rawTag : '',
  };

  const upRaw = obj.nativeUpgrade && typeof obj.nativeUpgrade === 'object' ? obj.nativeUpgrade : {};
  const upNl = String(upRaw.nl || '').trim().slice(0, 240);
  const nativeUpgrade = upNl
    ? { nl: upNl, noteZh: String(upRaw.noteZh || '').trim().slice(0, 140) }
    : null;

  const nextHints = allGoalsDone
    ? []
    : (Array.isArray(obj.nextHints) ? obj.nextHints : [])
        .filter(h => h && typeof h === 'object' && (h.intent || h.starter))
        .slice(0, 3)
        .map(h => ({
          intent: String(h.intent || '').trim().slice(0, 48),
          starter: String(h.starter || '').trim().slice(0, 220),
          keywords: (Array.isArray(h.keywords) ? h.keywords : [])
            .filter(k => k && typeof k === 'object' && k.nl)
            .slice(0, 4)
            .map(k => ({
              nl: String(k.nl || '').trim().slice(0, 40),
              zh: String(k.zh || '').trim().slice(0, 30),
              phon: String(k.phon || '').trim().slice(0, 30),
            })),
        }));

  let closingSummary = null;
  if (allGoalsDone) {
    const cs = obj.closingSummary && typeof obj.closingSummary === 'object' ? obj.closingSummary : {};
    const takeaways = (Array.isArray(cs.takeaways) ? cs.takeaways : [])
      .filter(t => t && typeof t === 'object' && t.nl)
      .slice(0, 4)
      .map(t => ({
        nl: String(t.nl || '').trim().slice(0, 200),
        zh: String(t.zh || '').trim().slice(0, 120),
      }));
    closingSummary = {
      headlineZh: String(cs.headlineZh || '').trim().slice(0, 140) || `漂亮！你已经独立用荷兰语办完了「${scenario.title}」！`,
      takeaways,
    };
  }

  return {
    understoodUserNl: String(obj.understoodUserNl || '').trim().slice(0, 260),
    wasMixedChinese: Boolean(obj.wasMixedChinese),
    npcReply: { nl, spokenNl, zh },
    npcMood,
    comicSfx,
    newlyCompletedGoalIds: newly,
    completedGoalIds,
    allGoalsDone,
    coaching,
    nativeUpgrade,
    nextHints,
    closingSummary,
  };
}
