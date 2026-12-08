// Practical rights, daily bureaucracy & civic action guides for Chinese residents in the Netherlands.
// Pure ES module shared by the frontend UI, /guides OG metadata, and tests.

export const GUIDES_CHECKED_ON = '2026-12-08';

export const GUIDE_CATEGORIES = [
  { id: 'all', label: '全部' },
  { id: 'housing', label: '租房' },
  { id: 'work', label: '职场与身份' },
  { id: 'health', label: '看病' },
  { id: 'civic', label: '公共与维权' },
];

const todayNlDate = () => {
  try {
    return new Intl.DateTimeFormat('nl-NL', {
      timeZone: 'Europe/Amsterdam',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return '2026';
  }
};

const valOr = (v, fallback) => {
  const s = String(v ?? '').trim();
  return s || fallback;
};

export const GUIDES = [
  {
    id: 'deposit',
    category: 'housing',
    categoryLabel: '租房',
    tone: 'clay',
    title: '房东拖着不退押金怎么办',
    summary: '正常退房 14 天内必须退还；如需扣款须在 30 天内给出书面明细，否则可免费向市政厅投诉。',
    keyDeadline: '14 天退押金',
    hasTemplateLabel: '含荷语催款信',
    steps: [
      {
        title: '核对法定时限（art. 7:261b BW）',
        body: '按荷兰《良好房东法》（Wet goed verhuurderschap），如果退房时没有合法扣款项，房东必须在租约结束后 14 天内退还全部押金；若有维修或欠费扣款，也必须在 30 天内退还余额并附书面账单。',
      },
      {
        title: '整理交房证据，再发书面催款信',
        body: '把退房拍照/视频、交接单（opleverrapport）、退房确认邮件和押金转账记录留好。超过 14 天未收到款，先用下方模板发一封正式荷语邮件（Ingebrekestelling），明确给出最后 14 天转账期限。',
      },
      {
        title: '逾期不理，向市政厅 Meldpunt 免费投诉',
        body: '荷兰各市政厅都设有租房投诉窗口（Meldpunt goed verhuurderschap，免费），房东拒退押金或无故扣款可直接在线提交；同时可拨打或前往免费法律援助 Juridisch Loket 协助下一步催讨。',
      },
    ],
    officialLinks: [
      {
        label: 'Rijksoverheid · 租房押金退还规定',
        note: '官方条文说明（14 天 / 30 天规则）',
        url: 'https://www.rijksoverheid.nl/onderwerpen/woning-huren/vraag-en-antwoord/wanneer-krijg-ik-mijn-borg-terug-als-ik-ga-verhuizen',
      },
      {
        label: 'Juridisch Loket · 押金讨回步骤与免费咨询',
        note: '中低收入可免费获得法律顾问协助',
        url: 'https://www.juridischloket.nl/wonen-en-buren/huurwoning/borg-terugvragen/',
      },
      {
        label: 'Rijksoverheid · 查找所在市政厅 Meldpunt',
        note: '市政厅免费受理房东违规投诉',
        url: 'https://www.rijksoverheid.nl/onderwerpen/woning-huren/vraag-en-antwoord/meldpunt-goed-verhuurderschap',
      },
    ],
    template: {
      title: '荷语催退押金信草稿',
      note: '正式催告信（Ingebrekestelling），超过 14 天未退押金时邮件发送并保留记录。',
      defaultLang: 'nl',
      langs: [{ id: 'nl', label: 'Nederlands' }],
      fields: [
        { key: 'landlordName', label: '房东或中介名称', placeholder: '例如：de heer De Vries / X Vastgoed' },
        { key: 'address', label: '退租房屋地址', placeholder: '例如：Voorstraat 12, Delft' },
        { key: 'endDate', label: '退房日期', placeholder: '例如：30 november 2026' },
        { key: 'amount', label: '押金金额 (€)', placeholder: '例如：1500' },
        { key: 'iban', label: '收款 IBAN（选填）', placeholder: '例如：NL00INGB0001234567' },
        { key: 'tenantName', label: '你的姓名', placeholder: '例如：Li Wei' },
      ],
      buildText(values = {}) {
        const landlord = valOr(values.landlordName, '[naam verhuurder/beheerder]');
        const address = valOr(values.address, '[huuradres]');
        const endDate = valOr(values.endDate, '[einddatum huur]');
        const amount = valOr(values.amount, '[bedrag]').replace(/^€\s*/, '');
        const iban = valOr(values.iban, '[jouw IBAN]');
        const tenant = valOr(values.tenantName, '[jouw naam]');
        return [
          `Onderwerp: Ingebrekestelling terugbetaling waarborgsom – ${address}`,
          '',
          `Geachte ${landlord},`,
          '',
          `Op ${endDate} is de huurovereenkomst voor de woning aan ${address} beëindigd en heb ik de woning volgens afspraak opgeleverd.`,
          '',
          `Tot op heden heb ik de betaalde waarborgsom van € ${amount} nog niet terugontvangen. Op grond van artikel 7:261b van het Burgerlijk Wetboek dient de waarborgsom binnen 14 dagen na beëindiging van de huurovereenkomst te worden terugbetaald (of binnen 30 dagen met een schriftelijke specificatie bij aantoonbare verrekening).`,
          '',
          `Ik verzoek u vriendelijk doch dringend het bedrag van € ${amount} binnen 14 dagen na dagtekening (${todayNlDate()}) over te maken op rekeningnummer ${iban} ten name van ${tenant}.`,
          '',
          `Mocht ik het bedrag of een deugdelijke schriftelijke specificatie niet binnen deze termijn ontvangen, dan zie ik mij genoodzaakt vervolgstappen te ondernemen, waaronder een melding bij het gemeentelijk Meldpunt goed verhuurderschap en juridische bijstand via het Juridisch Loket.`,
          '',
          'Met vriendelijke groet,',
          tenant,
        ].join('\n');
      },
    },
    helpPrefill: {
      kind: 'help',
      direction: 'ask',
      category: '其他',
      title: '退房押金遇到争议，想问问同城有没有类似经历',
      scheduleType: 'flexible',
    },
  },
  {
    id: 'rent_repair',
    category: 'housing',
    categoryLabel: '租房',
    tone: 'blue',
    title: '房租偏高或报修一直拖着不修',
    summary: '入住 6 个月内可找 Huurcommissie 核定起租价；房屋故障书面通知 6 周不修可申请临时减租。',
    keyDeadline: '入住 6 个月内可查租',
    hasTemplateLabel: '含荷语报修催告',
    speakScenarioId: 'verhuurder_repair',
    steps: [
      {
        title: '怀疑房租虚高：先用官方 WWS 算分',
        body: '《平价租房法》（Wet betaalbare huur）已于 2024 年 7 月生效，186 分以下（含中档租金 middenhuur）均有法定租金上限。通常可在搬入后 6 个月内（art. 7:249 BW）向租金委员会 Huurcommissie 申请核定起租价。',
      },
      {
        title: '漏水、暖气或发霉：先发书面报修通知',
        body: '只发 WhatsApp 语音或口头催促往往不算正式起算点。把故障拍清晰照片，发一封写明日期和问题的荷语书面通知，这封信是后续申请减租的必备凭证。',
      },
      {
        title: '等满 6 周仍未修好，提交 Huurcommissie',
        body: '书面报修后给房东 6 周合理修复期。若仍未解决，可向 Huurcommissie 申请临时降租（租客先垫付 €25 受理费，胜诉退还）。切忌自己直接停付房租，以免构成违约。',
      },
    ],
    officialLinks: [
      {
        label: 'Huurcommissie · 官方租金计分测算（Rent Check）',
        note: '输入面积、能效等级与设施即可估算上限',
        url: 'https://www.huurcommissie.nl/support/rent-check',
      },
      {
        label: 'Huurcommissie · 维修与起租价申诉入口',
        note: '独立法定仲裁机构，受理费 €25（胜诉退还）',
        url: 'https://www.huurcommissie.nl/',
      },
      {
        label: 'Juridisch Loket · 租房故障与减租条件',
        note: '列出属于房东维修责任的常见故障清单',
        url: 'https://www.juridischloket.nl/wonen-en-buren/huurwoning/gebreken-huurwoning/',
      },
    ],
    template: {
      title: '荷语书面报修草稿',
      note: '发给房东或物业邮箱以启动 6 周法定修复期；满 6 周未修即可附此信提交 Huurcommissie。',
      defaultLang: 'nl',
      langs: [{ id: 'nl', label: 'Nederlands' }],
      fields: [
        { key: 'landlordName', label: '房东或物业名称', placeholder: '例如：mevrouw Jansen / Beheer B.V.' },
        { key: 'address', label: '租房地址', placeholder: '例如：Binnenwatersloot 8, Delft' },
        { key: 'issue', label: '具体故障（荷语或英语）', placeholder: '例如：De verwarming werkt niet en er is schimmel in de badkamer' },
        { key: 'sinceDate', label: '发现日期', placeholder: '例如：1 december 2026' },
        { key: 'tenantName', label: '你的姓名', placeholder: '例如：Chen Ming' },
      ],
      buildText(values = {}) {
        const landlord = valOr(values.landlordName, '[naam verhuurder/beheerder]');
        const address = valOr(values.address, '[huuradres]');
        const issue = valOr(values.issue, '[omschrijving van het gebrek]');
        const sinceDate = valOr(values.sinceDate, '[datum]');
        const tenant = valOr(values.tenantName, '[jouw naam]');
        return [
          `Onderwerp: Schriftelijke melding gebrek en verzoek tot herstel – ${address}`,
          '',
          `Geachte ${landlord},`,
          '',
          `Hierbij meld ik formeel een gebrek in mijn huurwoning aan ${address}. Sinds ${sinceDate} is sprake van het volgende probleem:`,
          `- ${issue}`,
          '',
          'In de bijlage vindt u foto’s ter verduidelijking. Ik verzoek u vriendelijk dit gebrek zo spoedig mogelijk, maar uiterlijk binnen zes weken na vandaag, te laten verhelpen en mij per e-mail een voorstel voor een afspraak met de monteur te sturen.',
          '',
          'Mocht het gebrek niet binnen zes weken zijn hersteld, dan kan ik de Huurcommissie verzoeken de huurprijs tijdelijk te verlagen totdat het herstel is uitgevoerd.',
          '',
          'Met vriendelijke groet,',
          tenant,
        ].join('\n');
      },
    },
    helpPrefill: {
      kind: 'help',
      direction: 'ask',
      category: '其他',
      title: '租房报修或 Huurcommissie 申诉想请教有经验的朋友',
      scheduleType: 'flexible',
    },
  },
  {
    id: 'vso_km',
    category: 'work',
    categoryLabel: '职场与身份',
    tone: 'gold',
    title: '收到裁员 / VSO 协议与 KM 工签缓冲',
    summary: '不要当场签字；签后仍有 14 天法定反悔期，KM 正式离职后最长有 3 个月找工作缓冲期。',
    keyDeadline: '签后 14 天反悔期',
    hasTemplateLabel: '含英文/荷语回复',
    steps: [
      {
        title: '第一步：先带回家看，不要当场签字',
        body: '荷兰雇主提出解除合同协议（Vaststellingsovereenkomst / VSO）属于协商解除，你有权要求 1–2 周带回家审阅，并向雇主申请报销一笔法律审阅费（通常 €500–€1,000 不等，在荷兰职场非常常见）。',
      },
      {
        title: '记住 14 天法定反悔期（bedenktijd）',
        body: '即使已经签字，法律仍给予 14 天无理由书面撤销权；如果协议里忘了写这条反悔期条款，自动延长为 21 天。签前重点核对离职措辞是否保住失业金（WW）资格、补偿金（transitievergoeding）与未休年假结算。',
      },
      {
        title: '核对 KM 3 个月缓冲期与 30%/27% 退税衔接',
        body: '高技术移民（Kennismigrant）在雇佣关系正式终止后有最长 3 个月找工作缓冲期（zoekperiode，不能超过现有居留卡到期日）。注意免出勤期（garden leave）期间合同仍在，但若要延续 30%/27% 退税，需格外留意税务局关于「停止实际工作后 3 个月内签下新合同」的判定规则。',
      },
    ],
    officialLinks: [
      {
        label: 'IND · Kennismigrant 离职与 3 个月缓冲期说明',
        note: '移民局关于 zoekperiode 与换雇主通知的官方说明',
        url: 'https://ind.nl/en/residence-permits/work/highly-skilled-migrant',
      },
      {
        label: 'Juridisch Loket · VSO 条款核对与 14 天反悔期',
        note: '逐项说明 WW 资格、补偿金与撤销信写法',
        url: 'https://www.juridischloket.nl/werk-en-inkomen/ontslag/vaststellingsovereenkomst/',
      },
      {
        label: 'UWV · 协商离职与失业金（WW）条件',
        note: '确认协议措辞不影响失业金申请',
        url: 'https://www.uwv.nl/nl/ontslag/ontslag-met-wederzijds-goedvinden',
      },
    ],
    template: {
      title: '回复 HR 争取审阅时间',
      note: '收到 VSO 草案后的第一步书面回复，保持礼貌冷静、同时询问律师费报销。',
      defaultLang: 'en',
      langs: [
        { id: 'en', label: 'English' },
        { id: 'nl', label: 'Nederlands' },
      ],
      fields: [
        { key: 'hrName', label: 'HR 或经理称呼', placeholder: '例如：Sarah / Mr. Bakker' },
        { key: 'replyDate', label: '预计反馈日期', placeholder: '例如：18 December 2026' },
        { key: 'legalBudget', label: '希望申请的律师费上限（选填）', placeholder: '例如：€750 excl. VAT' },
        { key: 'employeeName', label: '你的姓名', placeholder: '例如：Zhang Lin' },
      ],
      buildText(values = {}, lang = 'en') {
        const hr = valOr(values.hrName, '[HR / Manager name]');
        const replyDate = valOr(values.replyDate, '[date, e.g. 10 days from now]');
        const budget = valOr(values.legalBudget, '€750 excl. VAT');
        const employee = valOr(values.employeeName, '[Your name]');
        if (lang === 'nl') {
          return [
            'Onderwerp: Ontvangst concept-vaststellingsovereenkomst',
            '',
            `Beste ${hr},`,
            '',
            'Dank voor het gesprek van vandaag en het toesturen van de concept-vaststellingsovereenkomst. Omdat dit een belangrijk besluit is, wil ik de voorwaarden rustig doornemen en laten controleren door een arbeidsrechtjurist.',
            '',
            `Zouden jullie akkoord gaan met een reactietermijn tot ${replyDate}, en kan het bedrijf een bijdrage van ${budget} vergoeden voor deze juridische toetsing?`,
            '',
            'Tot nader bericht blijf ik beschikbaar voor mijn werkzaamheden conform mijn arbeidsovereenkomst. Zodra ik het advies heb ontvangen, kom ik bij jullie terug.',
            '',
            'Met vriendelijke groet,',
            employee,
          ].join('\n');
        }
        return [
          'Subject: Receipt of draft settlement agreement (VSO)',
          '',
          `Dear ${hr},`,
          '',
          'Thank you for our conversation today and for sharing the draft settlement agreement (vaststellingsovereenkomst). Because this is an important step, I would like to review the terms carefully with an employment lawyer before responding.',
          '',
          `Could we confirm a review period until ${replyDate}, and confirm whether the company will reimburse legal review costs up to ${budget}?`,
          '',
          'In the meantime, I remain available to perform my work under my current employment contract. I will get back to you as soon as I have completed the legal review.',
          '',
          'Kind regards,',
          employee,
        ].join('\n');
      },
    },
    helpPrefill: {
      kind: 'help',
      direction: 'ask',
      category: '其他',
      title: '职场 VSO 协商或 KM 换雇主，想请教有经验的同行',
      scheduleType: 'flexible',
    },
  },
  {
    id: 'discrimination',
    category: 'civic',
    categoryLabel: '公共与维权',
    tone: 'clay',
    title: '遇到歧视或言语骚扰如何留证上报',
    summary: '荷兰有免费且可匿名的官方歧视登记口 Discriminatie.nl；每一条记录都会进入市政与国会年度统计。',
    keyDeadline: '可匿名登记',
    hasTemplateLabel: '含登记草稿模板',
    steps: [
      {
        title: '第一时间记下时间、地点、原话与证据',
        body: '不论发生在租房筛选、职场晋升、学校还是公共交通，先把日期、精确地点、对方原话（保留荷语或英语原文）、聊天截图、邮件或目击者信息记下来。越早记录越完整。',
      },
      {
        title: '在线提交 Discriminatie.nl（免费、可匿名）',
        body: '即使不打算打官司，也建议花 3 分钟在 Discriminatie.nl 登记（或拨免费电话 0800-0880）。所有登记都会进入地方与全国年度歧视监测报告；只有进入官方数据，市政和议会才会重视针对亚裔/华人群体的问题。',
      },
      {
        title: '区分安全警情与制度性歧视渠道',
        body: '若涉及人身威胁、推搡、尾随或毁坏财物，紧急拨 112，非紧急拨 0900-8844 报 Politie，并要求笔录中注明 discriminatie-aspect。若涉及租房、招聘或服务不公，还可免费向人权委员会 College voor de Rechten van de Mens 申请裁定。',
      },
    ],
    officialLinks: [
      {
        label: 'Discriminatie.nl · 全国统一歧视登记（免费、可匿名）',
        note: '支持在线填报或免费电话 0800-0880',
        url: 'https://discriminatie.nl/',
      },
      {
        label: 'Politie · 警方歧视报案说明（非紧急 0900-8844）',
        note: '人身威胁或治安事件请直接报警并备注歧视因素',
        url: 'https://www.politie.nl/onderwerpen/discriminatie.html',
      },
      {
        label: 'College voor de Rechten van de Mens · 荷兰人权委员会',
        note: '可免费就租房/职场/教育歧视申请正式裁定',
        url: 'https://www.mensenrechten.nl/',
      },
    ],
    template: {
      title: 'Discriminatie.nl 登记草稿',
      note: '按官方表单顺序整理时间、地点与经过；提交时可自行选择匿名或留联系方式。',
      defaultLang: 'en',
      langs: [
        { id: 'en', label: 'English' },
        { id: 'nl', label: 'Nederlands' },
      ],
      fields: [
        { key: 'when', label: '发生日期与大致时间', placeholder: '例如：2026-12-06 around 18:30' },
        { key: 'where', label: '城市与具体地点/平台', placeholder: '例如：Delft station / Pararius message' },
        { key: 'context', label: '涉及场景', placeholder: '例如：Housing / Workplace / Public transport' },
        { key: 'facts', label: '客观经过与对方原话', placeholder: '尽量写清事实和对方说的原句' },
        { key: 'evidence', label: '手头证据（选填）', placeholder: '例如：Screenshots of emails / 1 witness' },
      ],
      buildText(values = {}, lang = 'en') {
        const when = valOr(values.when, '[date & time]');
        const where = valOr(values.where, '[city & location/platform]');
        const context = valOr(values.context, '[housing / workplace / public space]');
        const facts = valOr(values.facts, '[factual description & exact words used]');
        const evidence = valOr(values.evidence, '[screenshots / emails / witnesses, if any]');
        if (lang === 'nl') {
          return [
            'Melding discriminatie / ongelijke behandeling',
            `Datum en tijd: ${when}`,
            `Plaats / platform: ${where}`,
            `Situatie: ${context}`,
            '',
            'Wat is er gebeurd:',
            facts,
            '',
            `Beschikbaar bewijs / getuigen: ${evidence}`,
            'Verzoek: Graag deze melding registreren voor monitoring en mij informeren over eventuele vervolgstappen.',
          ].join('\n');
        }
        return [
          'Report of discrimination / unequal treatment',
          `Date & time: ${when}`,
          `City & location/platform: ${where}`,
          `Context: ${context}`,
          '',
          'What happened (facts):',
          facts,
          '',
          `Available evidence / witnesses: ${evidence}`,
          'Request: Please register this incident in official records and let me know if any follow-up advice is available.',
        ].join('\n');
      },
    },
    helpPrefill: {
      kind: 'help',
      direction: 'ask',
      category: '其他',
      title: '遇到不公待遇，想问问同城有没有熟悉申诉流程的朋友',
      scheduleType: 'flexible',
    },
  },
  {
    id: 'huisarts',
    category: 'health',
    categoryLabel: '看病',
    tone: 'sage',
    title: '看家庭医生（Huisarts）怎么争取检查与转诊',
    summary: '看 Huisarts 本身不扣 €385 自付额；提前写好 3 句症状与影响，沟通效率高得多。',
    keyDeadline: '不扣自付额',
    hasTemplateLabel: '含就诊沟通备忘',
    speakScenarioId: 'huisarts_appt',
    steps: [
      {
        title: '先分清费用：GP 问诊免扣 eigen risico',
        body: '看家庭医生（Huisarts）和诊所护士本身不消耗每年 €385 自付额（eigen risico）；但如果医生开出抽血化验、影像检查、处方药或医院专科转诊（verwijzing），这些项目会计入自付额。',
      },
      {
        title: '约诊时说清时长，带一张 3 句话备忘',
        body: '标准问诊只有 10 分钟；如果有 2 个以上问题或症状较复杂，打电话给助理（assistente）时直接要求 dubbel consult（双倍时长）。看诊时重点说清：持续多久、如何影响睡眠或工作、已经试过什么无效。',
      },
      {
        title: '觉得被草率打发时的礼貌追问与申诉权',
        body: '你可以直接询问是否需要化验或转诊，或礼貌请医生在病历中写明暂不做检查的原因及复诊警戒信号。如果仍不放心，你有权约诊所内另一位医生或申请 second opinion；每家诊所均配有免费 klachtenfunctionaris（投诉协调员）和 SKGE 争议渠道。',
      },
    ],
    officialLinks: [
      {
        label: 'Thuisarts.nl · 荷兰家庭医生协会官方症状指南',
        note: '荷兰 GP 普遍按此标准判断，看诊前对照很好用',
        url: 'https://www.thuisarts.nl/',
      },
      {
        label: 'Rijksoverheid · 自付额（eigen risico）免扣范围',
        note: '确认哪些看病项目免费、哪些计入 €385',
        url: 'https://www.rijksoverheid.nl/onderwerpen/zorgverzekering/vraag-en-antwoord/eigen-risico-zorgverzekering',
      },
      {
        label: 'SKGE · 家庭医生投诉与争议调解',
        note: '如与诊所沟通无果，可走独立免费调解流程',
        url: 'https://www.skge.nl/',
      },
    ],
    template: {
      title: '就诊前 3 句话备忘',
      note: '适合带去诊所或发 e-consult，10 分钟问诊里不容易漏掉重点。',
      defaultLang: 'nl',
      langs: [
        { id: 'nl', label: 'Nederlands' },
        { id: 'en', label: 'English' },
      ],
      fields: [
        { key: 'symptom', label: '主要症状', placeholder: '例如：aanhoudende hoest en koorts / persistent pain' },
        { key: 'duration', label: '持续时间', placeholder: '例如：al 10 dagen / for 2 weeks' },
        { key: 'impact', label: '对日常的影响', placeholder: '例如：ik slaap slecht en kan niet goed werken' },
        { key: 'request', label: '希望医生确认或检查什么', placeholder: '例如：bloedonderzoek of een verwijzing naar een specialist' },
      ],
      buildText(values = {}, lang = 'nl') {
        const symptom = valOr(values.symptom, '[klacht / symptom]');
        const duration = valOr(values.duration, '[duur / duration]');
        const impact = valOr(values.impact, '[invloed op slaap of werk]');
        const req = valOr(values.request, '[bloedonderzoek / verwijzing / beoordeling]');
        if (lang === 'en') {
          return [
            'Notes for GP appointment / e-consult:',
            `1. Main symptom: ${symptom}, ongoing for ${duration}.`,
            `2. Impact on daily life: ${impact}.`,
            `3. What I would like to discuss: Could we check whether ${req} is needed? If we decide to wait, what red-flag symptoms mean I should come back sooner?`,
          ].join('\n');
        }
        return [
          'Korte notitie voor de huisarts / e-consult:',
          `1. Klacht: Ik heb last van ${symptom}, inmiddels ${duration}.`,
          `2. Invloed op mijn dagelijks leven: ${impact}.`,
          `3. Mijn vraag: Kunt u beoordelen of ${req} nodig is? Als we het nog even aankijken, bij welke alarmsignalen moet ik direct terugkomen?`,
        ].join('\n');
      },
    },
    helpPrefill: {
      kind: 'help',
      direction: 'ask',
      category: '其他',
      title: '想问问同城有没有推荐的 Huisarts 或看病陪诊经验',
      scheduleType: 'flexible',
    },
  },
  {
    id: 'vote2027',
    category: 'civic',
    categoryLabel: '公共与维权',
    tone: 'blue',
    title: '2027.3.17 投票实操：水务局与省议会',
    summary: '不入籍也能投水务局（Waterschap）：2027 年 2 月 1 日前登记地址，带选票卡和居留卡 2 分钟投完。',
    keyDeadline: '2027.3.17',
    hasTemplateLabel: '含投票日清单',
    openPolicyVote: true,
    steps: [
      {
        title: '确认资格与 2027 年 2 月 1 日 BRP 截止日',
        body: '只要在 2027 年 2 月 1 日前于荷兰市政厅（BRP）登记住址并年满 18 岁，持有合法荷兰居留卡（工签、学生、永居、配偶签）就有权投水务局选举（Waterschapsverkiezingen，直接决定防洪与水税）；持荷兰国籍则同时投省议会（Provinciale Staten，间接选举参议院）。',
      },
      {
        title: '2 月底查收信箱里的 Stempas（选票卡）',
        body: '2027 年 2 月底至 3 月初，市政厅会把印有你姓名的 Stempas 寄到登记地址。如果临近投票还没收到或弄丢了，可通过市政厅官网用 DigiD 在线申请补发，一般截止到投票前几天。',
      },
      {
        title: '3 月 17 日 07:30–21:00 带两样东西进站',
        body: '带齐 Stempas + 有效身份证件（荷兰居留卡或护照，过期不超过 5 年仍有效），去所在水务局辖区任意投票站（stembureau，常见在火车站、图书馆、学校），用红铅笔涂满一个圆圈即可。当天不在本地可在 Stempas 背面签字委托同区选民代投（machtigen）。',
      },
    ],
    checklist: [
      '2027-02-01 前确认市政厅（BRP）登记地址准确',
      '2027 年 2 月底留意信箱，收好 Stempas（选票卡）',
      '投票日带齐 Stempas + 居留卡或护照（过期 ≤5 年有效）',
      '若当天出差/上学走不开，提前在 Stempas 背面签字委托代投（machtigen）',
    ],
    officialLinks: [
      {
        label: 'Kiesraad · 荷兰选举委员会水务局投票说明',
        note: '官方投票资格、日期与代投规则',
        url: 'https://www.kiesraad.nl/verkiezingen/waterschappen',
      },
      {
        label: 'Rijksoverheid · 投票需要带什么证件',
        note: '详细说明可接受的身份证件及过期 5 年内规则',
        url: 'https://www.rijksoverheid.nl/onderwerpen/verkiezingen/vraag-en-antwoord/hoe-kan-ik-stemmen',
      },
      {
        label: 'Waar is mijn stemlokaal · 查询附近投票站',
        note: '投票日前上线全荷投票站地图与开放时间',
        url: 'https://waarismijnstemlokaal.nl/',
      },
    ],
    helpPrefill: {
      kind: 'buddy',
      category: '散步',
      title: '2027.3.17 同城一起去投票站顺路喝杯咖啡',
      scheduleType: 'flexible',
    },
  },
];

export function getGuideById(id) {
  const clean = String(id || '').trim().toLowerCase();
  return GUIDES.find(g => g.id === clean) || null;
}

export function guideShareLink(id = '', origin = 'https://hebaogj.xyz') {
  const base = String(origin || 'https://hebaogj.xyz').replace(/\/+$/, '');
  const guide = getGuideById(id);
  return guide ? `${base}/guides?id=${encodeURIComponent(guide.id)}` : `${base}/guides`;
}

export function guideShareCopy(guide, { origin = 'https://hebaogj.xyz' } = {}) {
  if (!guide) return `在荷办事指南（押金 / 报修 / VSO / 歧视登记 / 看病 / 投票）：${guideShareLink('', origin)}`;
  const url = guideShareLink(guide.id, origin);
  return `${guide.title}（${guide.keyDeadline}）\n${guide.summary}\n整理了步骤、官方免费渠道和模板：${url}`;
}
