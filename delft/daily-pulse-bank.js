// 30 handcrafted daily editions of authentic Dutch survival expressions & 3-tier (easy/medium/hard, 9 questions/day) challenges.
// Every day rotates deterministically by Europe/Amsterdam date so all users share the exact same daily edition.
import { DAILY_PULSE_TIERS } from './daily-pulse-tiers.js';

export const DAILY_PULSE_EPOCH = '2026-11-29';

export const PULSE_TIERS = ['easy', 'medium', 'hard'];

export const PULSE_TIER_META = {
  easy: { id: 'easy', label: '简单', short: '简', hint: '高频日常 · 30秒热身' },
  medium: { id: 'medium', label: '中等', short: '中', hint: '独立生活 · 进阶办事' },
  hard: { id: 'hard', label: '难', short: '难', hint: '老荷友段位 · 俚语深水区' },
};

export function pulseClipIdFor(entryId, tier = 'easy') {
  if (tier === 'medium') return `${entryId}-q1-m`;
  if (tier === 'hard') return `${entryId}-q1-h`;
  return `${entryId}-q1`;
}

export const DAILY_PULSE_BANK = [
  {
    "id": "p01",
    "phrase": {
      "scene": "超市结账",
      "nl": "Spaar je zegels?",
      "zh": "攒超市印花吗？",
      "replyNl": "Nee hoor, dank je!",
      "replyZh": "不用啦，谢谢！",
      "tipZh": "AH、Jumbo 收银员常以 2 倍速问这句，用来换锅具或餐具积分；不攒直接微笑回上面那句秒过关。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Wilt u het bonnetje mee?",
        "promptZh": "听这段超市收银员常问的话，对方在问你什么？",
        "options": [
          "要不要把购物小票带走",
          "要不要多买一个塑料袋",
          "要不要用会员卡积分"
        ],
        "answer": 0,
        "whyZh": "het bonnetje = 购物小票，mee = 带走。想拿小票答「Ja, graag」，不要答「Nee, hoeft niet」。"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "超市价签",
        "signText": "2e halve prijs",
        "promptZh": "超市货架标着「2e halve prijs」，买两件实际相当于？",
        "options": [
          "买一送一（5 折）",
          "第二件半价（合计 75 折）",
          "两件合起来半价"
        ],
        "answer": 1,
        "whyZh": "tweede (2e) = 第二件，halve prijs = 半价。只有写「1+1 gratis」才是真正的买一送一。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰超市把易拉罐投入退押金机（Statiegeld）时，最容易被机器“吐出来拒收”的原因是？",
        "options": [
          "罐子里没用清水洗干",
          "只能退在本超市买的品牌",
          "罐身被捏扁，机器扫不到条码和轮廓"
        ],
        "answer": 2,
        "whyZh": "荷兰回收机靠扫描条码与完整罐形识别押金，千万别把带 Statiegeld 标志的易拉罐压扁！"
      }
    ]
  },
  {
    "id": "p02",
    "phrase": {
      "scene": "职场寒暄",
      "nl": "Lekker bezig!",
      "zh": "干得漂亮 / 状态不错！",
      "replyNl": "Dank je, jij ook!",
      "replyZh": "谢谢，你也是！",
      "tipZh": "荷兰人最高频的随口夸奖，不管是同事刚做完 PPT、朋友去健身还是室友大扫除，丢一句立刻显得很地道。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Zullen we straks even een bakkie doen?",
        "promptZh": "荷兰同事走到你工位旁说了这句，他在约你做什么？",
        "options": [
          "明天提前半小时开例会",
          "下班顺路一起去买菜",
          "等会儿一起喝杯咖啡聊两句"
        ],
        "answer": 2,
        "whyZh": "een bakkie (doen) = 荷兰口语里的“喝杯咖啡”（源自 bakje koffie），荷兰职场破冰神句。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "快递通知",
        "signText": "Bezorgd bij de buren op nr. 14",
        "promptZh": "收到 PostNL 这条推送，你的包裹现在在哪里？",
        "options": [
          "已经放在 14 号邻居家代收",
          "退回分拣中心明天重派",
          "放在楼下 14 号快递柜"
        ],
        "answer": 0,
        "whyZh": "de buren = 邻居，op nr. 14 = 14 号门牌。在荷兰快递放邻居家非常常见，直接按门铃去拿就行。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰职场人周五下午四点半喊你参加「VrijMiBo」，这到底是什么局？",
        "options": [
          "周五例行项目复盘会",
          "周五下午同事小酌闲聊局",
          "免费领周末零食的活动"
        ],
        "answer": 1,
        "whyZh": "VrijMiBo = Vrijdagmiddagborrel（周五下午小酌），通常配啤酒、无酒精饮品和炸肉丸 bitterballen。"
      }
    ]
  },
  {
    "id": "p03",
    "phrase": {
      "scene": "骑车通勤",
      "nl": "Mag ik er even langs?",
      "zh": "借过一下好吗？",
      "replyNl": "Ja hoor, ga je gang!",
      "replyZh": "当然，请过！",
      "tipZh": "在火车过道、超市窄通道或车站扶梯礼貌超人必备，语气比直说 Sorry 更自然地道。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Vergeet niet uit te checken!",
        "promptZh": "下火车或公交时常听到这句广播，它在提醒你什么？",
        "options": [
          "别忘拿走头顶行李架上的包",
          "出站时别忘了刷卡出站",
          "下一站需要换乘接驳巴士"
        ],
        "answer": 1,
        "whyZh": "uitchecken = 刷卡出站。忘记 uitchecken 会被按最高票价（€20 或 €4）预扣，事后可去 uitcheckgemist.nl 申退。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "路边警示牌",
        "signText": "Verboden fietsen te plaatsen",
        "promptZh": "火车站墙边挂着这块牌子，把自行车锁在这里会怎样？",
        "options": [
          "仅限夜间免费停放",
          "只允许停放共享单车",
          "违停会被市政剪锁拖走"
        ],
        "answer": 2,
        "whyZh": "verboden = 禁止，fietsen te plaatsen = 停放自行车。荷兰市政 Fietsdepot 真会定期剪锁清理，赎车要花约 €25–30。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰骑自行车遇到警察临检，下面哪种违章行为的罚款通常最贵？",
        "options": [
          "骑车时手里拿着手机看屏幕",
          "天黑没开车灯",
          "自行车铃铛坏了不响"
        ],
        "answer": 0,
        "whyZh": "在荷兰骑车手持手机罚款高达 €160 以上（还不算行政费），比没开车灯（约 €70）贵一倍多！"
      }
    ]
  },
  {
    "id": "p04",
    "phrase": {
      "scene": "荷兰文化",
      "nl": "Helaas, pindakaas!",
      "zh": "真可惜，没办法咯！",
      "replyNl": "Volgende keer beter!",
      "replyZh": "下次好运！",
      "tipZh": "字面意思是「可惜，花生酱」，纯粹图押韵的荷兰国民口头禅——赶掉末班车或特价卖光时拿来化解尴尬超好用。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Ik stuur je straks wel even een Tikkie.",
        "promptZh": "和荷兰朋友聚餐后对方说了这句，意思是什么？",
        "options": [
          "待会儿发你一个 AA 收款链接",
          "这顿饭他请客不用给钱",
          "把今天的合照发到群里"
        ],
        "answer": 0,
        "whyZh": "een Tikkie sturen = 发 Tikkie 银行收款链接。在荷兰连 €2 的咖啡发 Tikkie 都很正常，不是小气而是习惯。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "信箱贴纸",
        "signText": "NEE / JA — Geen ongeadresseerd reclamedrukwerk",
        "promptZh": "荷兰家家户户信箱贴的「NEE / JA」贴纸代表什么意思？",
        "options": [
          "只收超市折扣册，拒收政府信",
          "任何信件和包裹都不要投递",
          "拒收商业广告传单，但保留免费社区报纸"
        ],
        "answer": 2,
        "whyZh": "第一个 NEE = 不要商业广告传单，第二个 JA = 要本地免费报纸（huis-aan-huisblad）。全不要则贴 NEE / NEE。"
      },
      {
        "kind": "culture",
        "promptZh": "去参加荷兰人的传统家庭生日派对（Kringverjaardag 围坐一圈），除了寿星本人外，你通常还要向谁说「Gefeliciteerd」？",
        "options": [
          "只恭喜寿星一个人就够了",
          "寿星的伴侣、父母甚至满屋亲戚都要挨个恭喜",
          "只恭喜比你年长的客人"
        ],
        "answer": 1,
        "whyZh": "荷兰独有的“全家连坐式恭喜”！进门绕圈握手时，对着寿星伴侣和爸妈也要说 Gefeliciteerd met [寿星名字]。"
      }
    ]
  },
  {
    "id": "p05",
    "phrase": {
      "scene": "日常消费",
      "nl": "Pinnen, graag.",
      "zh": "刷卡，谢谢。",
      "replyNl": "U kunt uw pas aanbieden.",
      "replyZh": "请贴卡支付。",
      "tipZh": "在荷兰几乎不怎么说 \"met de creditcard\"，日常借记卡或手机感应付款统一用动词 pinnen，简短又地道。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "U kunt hier alleen pinnen.",
        "promptZh": "走进一家荷兰咖啡馆听到店员说这句，意思是？",
        "options": [
          "刷卡需要额外加收手续费",
          "这里只能刷卡或手机支付，不收现金",
          "必须先在门口自助机点单"
        ],
        "answer": 1,
        "whyZh": "alleen pinnen = 仅限刷卡（含 Apple/Google Pay），荷兰很多咖啡店、面包房和电影院已全面无现金。"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "促销标签",
        "signText": "OP = OP",
        "promptZh": "在 Kruidvat、Action 或超市看到大红牌写着「OP = OP」，意思是？",
        "options": [
          "售完即止，卖光不再补货",
          "买两件立减一半",
          "今日营业时间延长"
        ],
        "answer": 0,
        "whyZh": "op = 用完/卖光。OP = OP 是荷兰打折季最常见的“手慢无，卖完就没了”。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰餐厅吃完饭坐着聊了二十分钟，服务员却始终不拿账单过来，最常见的原因是？",
        "options": [
          "服务员太忙把你这桌忘了",
          "需要自己去门口收银台查价格",
          "荷兰礼仪觉得主动递账单像在赶客人走"
        ],
        "answer": 2,
        "whyZh": "在荷兰用餐节奏偏慢，服务员不会主动塞账单；想买单时眼神示意并说「Mag ik de rekening, alstublieft?」就行。"
      }
    ]
  },
  {
    "id": "p06",
    "phrase": {
      "scene": "看病办事",
      "nl": "Even kijken hoor...",
      "zh": "让我看看哈……",
      "replyNl": "Neem uw tijd!",
      "replyZh": "您慢慢来不急！",
      "tipZh": "市政厅职员、诊所前台、超市店员查电脑时几乎人人挂嘴边，不是让你等很久，只是荷兰版“我帮您瞧瞧”。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Heeft u een afspraak gemaakt?",
        "promptZh": "刚走进家庭医生诊所或市政厅，前台问你这句是在确认什么？",
        "options": [
          "你是否需要中文翻译服务",
          "你有没有带医疗保险卡",
          "你是不是提前预约过时间"
        ],
        "answer": 2,
        "whyZh": "een afspraak maken = 预约。在荷兰办政务、理发、看诊几乎都讲求提前预约（op afspraak）。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "药房短信",
        "signText": "Uw recept ligt klaar bij de apotheek",
        "promptZh": "看完家庭医生后收到这条短信，接下来你该怎么做？",
        "options": [
          "再去医院补做一次化验",
          "直接去药房取已经配好的处方药",
          "自己在网上重新提交报销"
        ],
        "answer": 1,
        "whyZh": "het recept = 处方，ligt klaar = 已准备好，de apotheek = 药房。带证件去药房直接领药即可。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰买了基础医疗保险后，去注册的家庭医生（Huisarts）面诊看病，会扣你每年 €385 的自付额（Eigen risico）吗？",
        "options": [
          "不会，家庭医生看诊本身免自付额",
          "每次挂号都要先从 €385 里扣",
          "只有 18 岁以下才免自付额"
        ],
        "answer": 0,
        "whyZh": "家庭医生首诊属于基础医保免自付项目；只有抽血化验、开处方药或转诊去医院专科时才开始动用 eigen risico。"
      }
    ]
  },
  {
    "id": "p07",
    "phrase": {
      "scene": "租房生活",
      "nl": "Komt goed!",
      "zh": "没问题的，会搞定的！",
      "replyNl": "Fijn, alvast bedankt!",
      "replyZh": "太好了，提前谢谢你！",
      "tipZh": "荷兰人安慰你或答应帮你处理事情时最爱说的一句，语气轻松靠谱，日常发 WhatsApp 回复也超高频。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "De huur is exclusief gas, water en licht.",
        "promptZh": "看房时房东说了这句话，意味着房租里？",
        "options": [
          "不含燃气、水费和电费，需要另付",
          "已经全包水电网费",
          "只需要自己额外付网费"
        ],
        "answer": 0,
        "whyZh": "exclusief (excl.) = 不含，gas, water en licht (g/w/l) = 水电燃气。荷兰冬季暖气费不低，签合同前务必看清 incl. 还是 excl.！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "租房标签",
        "signText": "Oplevering: Gestoffeerd",
        "promptZh": "荷兰租房网站（如 Funda / Pararius）写着「Gestoffeerd」，通常代表房子里有？",
        "options": [
          "全套床、沙发和书桌，拎包入住",
          "有地板、窗帘和基础灯具，但没有家具",
          "完全毛坯，连地板都没有铺"
        ],
        "answer": 1,
        "whyZh": "荷兰租房三档必背：Kaal（毛坯无地板）→ Gestoffeerd（有地板窗帘无家具）→ Gemeubileerd（带家具拎包住）。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰很多运河老房子的屋顶正中央都会伸出一根显眼的黑色铁钩（Hijsbalk），它的真实用途是？",
        "options": [
          "古代用来挂油灯照明",
          "防雷击的传统避雷针",
          "老宅楼梯太窄，搬家时用滑轮直接从窗户吊家具"
        ],
        "answer": 2,
        "whyZh": "荷兰老式联排屋楼梯又陡又窄，沙发、衣柜根本搬不上去，至今不少搬家公司还会利用屋顶铁钩或升降梯从窗口吊入！"
      }
    ]
  },
  {
    "id": "p08",
    "phrase": {
      "scene": "超市结账",
      "nl": "Wilt u een tasje?",
      "zh": "要买个袋子吗？",
      "replyNl": "Nee, ik heb zelf een tas.",
      "replyZh": "不用，我自己带了袋子。",
      "tipZh": "荷兰超市塑料袋统统收费（约 €0.50 起），绝大多数人都自带帆布袋或大环保袋，学会回这句省钱又环保。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "De zelfscankassa geeft een steekproef aan.",
        "promptZh": "在超市自助结账扫码付款时，店员走过来说了这句，意思是？",
        "options": [
          "你扫漏了免费塑料袋的条码",
          "你的银行卡余额不足无法付款",
          "系统随机抽检，店员需要复扫几件商品"
        ],
        "answer": 2,
        "whyZh": "een steekproef = 随机抽样检查。不是怀疑你逃单，只是系统按概率随机触发，微笑等店员扫 3–5 件即可。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "食品日期",
        "signText": "THT: 12-03-2027",
        "promptZh": "酸奶或饼干包装上的「THT」与肉类上的「TGT」有什么区别？",
        "options": [
          "THT 是赏味期，过期闻着没坏通常还能吃",
          "THT 代表过了当天绝对有毒不能吃",
          "两者意思完全一样，只是拼写不同"
        ],
        "answer": 0,
        "whyZh": "THT (Ten minste houdbaar tot) = 最佳赏味期（看/闻/尝没变质仍可吃）；TGT (Te gebruiken tot) = 严格保质期（多见于生肉鲜鱼，过期别吃）。"
      },
      {
        "kind": "culture",
        "promptZh": "为什么荷兰大多数小学每周三中午 12 点出头，街上就会突然涌出一大堆接娃放学的家长？",
        "options": [
          "周三是全国儿童体育比赛日",
          "荷兰小学传统上周三下午停课半天",
          "周三下午老师统一去市政厅开会"
        ],
        "answer": 1,
        "whyZh": "Woensdagmiddag vrij！荷兰很多小学仍保留周三只上半天课的传统，所以周三下午公园、泳池和图书馆格外热闹。"
      }
    ]
  },
  {
    "id": "p09",
    "phrase": {
      "scene": "荷兰文化",
      "nl": "Doe maar normaal",
      "zh": "平常心 / 别太高调",
      "replyNl": "Precies, lekker simpel.",
      "replyZh": "没错，简单舒服就好。",
      "tipZh": "整句谚语是 \"Doe maar normaal, dan doe je al gek genoeg\"（正常点就已经够疯了），浓缩了荷兰人反炫耀、重务实的国民性格。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Gezellig dat je er bent!",
        "promptZh": "刚到荷兰朋友家做客，主人开门笑着对你说了这句，意思是？",
        "options": [
          "你今天穿得真正式",
          "你来了真热闹/太开心你能来",
          "外面下雨快进来擦干"
        ],
        "answer": 1,
        "whyZh": "Gezellig 是荷兰语最难直译的灵魂词，融合了温馨、惬意、热闹、聊得来等一切让人舒服的氛围。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "交通标线",
        "signText": "Haaientanden（白色倒三角标线）",
        "promptZh": "骑车到路口，发现自己脚下画着一排尖头朝向自己的白色三角形（鲨鱼齿），你应该？",
        "options": [
          "加速优先通过路口",
          "必须下车推行过马路",
          "减速并给横向主路车辆和骑行者让行"
        ],
        "answer": 2,
        "whyZh": "Haaientanden（鲨鱼齿）= 让行标线！尖头对着谁，谁就必须让行（voorrang verlenen），骑车千万别抢！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰火车或公交车上，如果你进站时刷了手机 Apple Pay，出站时换成同一张银行卡的实体卡刷闸机，会发生什么？",
        "options": [
          "系统当成两张不同的卡，两边都按未完成行程扣款",
          "系统自动关联同一银行账户正常扣费",
          "闸机直接报错打不开门"
        ],
        "answer": 0,
        "whyZh": "OVpay 会把手机 NFC 虚拟卡号和实体银行卡识别为两张完全独立的卡！同一趟行程进出站必须刷同一个设备/同一张卡。"
      }
    ]
  },
  {
    "id": "p10",
    "phrase": {
      "scene": "职场沟通",
      "nl": "Ik ben er zo.",
      "zh": "我马上就到 / 马上回来。",
      "replyNl": "Geen haast!",
      "replyZh": "不急，慢慢来！",
      "tipZh": "开线上会晚 1 分钟进房、或者快走到约定地点时发消息最顺口的一句，\"zo\" 在这里指几分钟之内。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Sorry, ik ben vijf minuten later.",
        "promptZh": "收到荷兰朋友发来的这条语音，对方的意思是？",
        "options": [
          "抱歉，我大概要晚到五分钟",
          "对不起，我已经等了五分钟了",
          "我们把见面改到五点钟吧"
        ],
        "answer": 0,
        "whyZh": "荷兰人非常看重守时（op tijd komen），哪怕只迟到 5 分钟通常也会提前发消息告知。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "政务来信",
        "signText": "De blauwe envelop van de Belastingdienst",
        "promptZh": "在荷华人圈常说“看到蓝色信封心头一紧”，这封蓝信封是谁寄来的？",
        "options": [
          "荷兰移民局（IND）",
          "荷兰交通违章局（CJIB）",
          "荷兰税务局（Belastingdienst）"
        ],
        "answer": 2,
        "whyZh": "Belastingdienst（税务局）标志性的蓝色信封里装的可能是退税/补贴通知，也可能是补税账单；CJIB 罚单则是紫/白信封。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰公司工作期间生病请病假（ziekmelden），按照荷兰隐私法，老板依法不能向你追问什么？",
        "options": [
          "你预计大概哪天能回来上班",
          "你的具体病因、症状和医生诊断细节",
          "手头有哪些紧急工作需要同事交接"
        ],
        "answer": 1,
        "whyZh": "荷兰劳动隐私法保护极严！雇主只能问预计返岗时间和工作交接，无权打听具体病情；长期病假由独立的职业医生（Arbo-arts）评估。"
      }
    ]
  },
  {
    "id": "p11",
    "phrase": {
      "scene": "道别祝福",
      "nl": "Fijne dag nog!",
      "zh": "祝你今天剩下的时光愉快！",
      "replyNl": "Hetzelfde!",
      "replyZh": "你也一样！",
      "tipZh": "买完单、下公交、结束对话时荷兰人几乎必说这句；学会回一个词「Hetzelfde!」（同祝），立刻告别词穷。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Fijn weekend alvast!",
        "promptZh": "周四或周五下班前同事跟你说这句，意思是什么？",
        "options": [
          "周末还要加班辛苦了",
          "提前祝你周末愉快",
          "下周一早上记得准时开会"
        ],
        "answer": 1,
        "whyZh": "alvast = 提前。周四下午起荷兰办公室就开始互道 Fijn weekend alvast，周五更是满楼回荡。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "火车站屏幕",
        "signText": "Trein rijdt niet — bussen ingezet",
        "promptZh": "在 NS 车站站台看到这行滚动提示，说明当前状况是？",
        "options": [
          "该段火车停运，NS 已安排接驳巴士替代",
          "火车晚点但马上进站",
          "这班车改为直达快车不停中途站"
        ],
        "answer": 0,
        "whyZh": "rijdt niet = 停运，bussen ingezet = 投入接驳大巴。去站外跟着黄色 NS Bus 指示牌坐即可，记得同样刷卡！"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰火车 NS 规定的「Spitsuur（高峰全价时段）」具体是工作日的哪些时间段？",
        "options": [
          "全天 8:00–18:00 都是高峰",
          "只有上午 7:00–9:30",
          "上午 6:30–9:00 与下午 16:00–18:30"
        ],
        "answer": 2,
        "whyZh": "用 NS Dal Voordeel 平峰 6 折卡时，重点看**刷卡进站时间**：只要在 6:30 前或 9:00 后（以及 16:00 前或 18:30 后）进站，整趟车都算 6 折！"
      }
    ]
  },
  {
    "id": "p12",
    "phrase": {
      "scene": "关心问候",
      "nl": "Beterschap!",
      "zh": "早日康复！",
      "replyNl": "Lief van je, dank je wel!",
      "replyZh": "你真贴心，谢谢！",
      "tipZh": "同事请病假、朋友感冒发烧时最标准也最温暖的一词祝福，发消息时直接单独发这两个字都很自然。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Neem maar rustig de tijd, hoor.",
        "promptZh": "在窗口填表或者找卡有点手忙脚乱时，对方对你说这句是在？",
        "options": [
          "催你快点后面还有人排队",
          "告诉你窗口马上要午休了",
          "安慰你别着急，慢慢来就好"
        ],
        "answer": 2,
        "whyZh": "rustig de tijd nemen = 慢慢来不着急，语气词 hoor 在荷语里经常用来柔化语气、显得亲切。"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "超市价签",
        "signText": "1 + 1 GRATIS",
        "promptZh": "在 Albert Heijn 看到标着「Bonus: 1 + 1 gratis」的商品，结账时怎么才能享受到折扣？",
        "options": [
          "直接扫码自动半价，不用任何卡",
          "通常需要扫一下 AH Bonuskaart 会员卡",
          "必须下载银行 App 绑定才行"
        ],
        "answer": 1,
        "whyZh": "在 AH 买 Bonus 特价必须扫 Bonuskaart（实体卡或 App 条码都行，忘了带也可以直接问旁边人或店员借扫一下）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰晚上 8 点或者周末突然发高烧/摔伤（还没到叫 112 救护车那么危急），应该先联系哪里？",
        "options": [
          "先打电话给本地夜间/周末值班诊所（Huisartsenspoedpost）",
          "直接冲去大医院急诊室排队",
          "等到下周一早上再约家庭医生"
        ],
        "answer": 0,
        "whyZh": "荷兰急诊室（SEH）主要留给危及生命的急症；夜间和周末突发不适，应先致电所在城市的 Huisartsenspoedpost（原 HAP）由分诊护士安排看诊。"
      }
    ]
  },
  {
    "id": "p13",
    "phrase": {
      "scene": "餐饮点单",
      "nl": "Mag ik de rekening?",
      "zh": "可以结账吗？",
      "replyNl": "Natuurlijk, ik kom eraan!",
      "replyZh": "当然，马上给您拿来！",
      "tipZh": "在荷兰餐厅想买单别傻等，举手微笑说这句，或者加上 alstublieft 更礼貌。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Wilt u er iets bij drinken?",
        "promptZh": "刚在餐厅坐下，服务员第一时间走过来问这句是在问？",
        "options": [
          "你想先点点什么喝的吗",
          "你对哪些食物过敏吗",
          "你需要加一张儿童座椅吗"
        ],
        "answer": 0,
        "whyZh": "荷兰餐馆习惯一落座先点饮品（drinken），等酒水上桌后再慢慢点主菜；只喝免费自来水（kraanwater）不是每家都乐意单点。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "菜单缩写",
        "signText": "Met of zonder prik?",
        "promptZh": "在荷兰点水时服务员问你「Met of zonder prik?」，他在问什么？",
        "options": [
          "要加冰还是去冰",
          "要气泡水还是无气矿泉水",
          "要大杯还是小杯"
        ],
        "answer": 1,
        "whyZh": "prik = 气泡（碳酸感）。met prik = 气泡水（bruisend water），zonder prik = 普通无气水（plat water）。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰人吃早餐或午餐时，把巧克力碎撒在涂了黄油的面包上当正餐吃，这种国民级“甜味三明治”叫什么？",
        "options": [
          "Stroopwafel",
          "Oliebollen",
          "Hagelslag"
        ],
        "answer": 2,
        "whyZh": "Hagelslag（巧克力米）配白面包是荷兰小孩和打工人的经典午餐！而 Stroopwafel 是焦糖华夫饼，Oliebollen 是跨年油炸面球。"
      }
    ]
  },
  {
    "id": "p14",
    "phrase": {
      "scene": "省钱聊天",
      "nl": "Dat scheelt!",
      "zh": "那省事/省钱多了！",
      "replyNl": "Ja, echt een aanrader!",
      "replyZh": "是啊，真心推荐！",
      "tipZh": "动词 schelen 表示“相差/省下”，不管是打折省了 20 欧，还是换了近路少骑 10 分钟，荷兰人都爱感叹一句 Dat scheelt!"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Dat is een goede deal, zeg!",
        "promptZh": "朋友看你淘到一辆二手自行车后说了这句，意思是？",
        "options": [
          "这辆车看起来有点旧",
          "记得再去配一把好锁",
          "这笔买卖太划算了！"
        ],
        "answer": 2,
        "whyZh": "een goede deal = 划算的交易，句尾的 zeg 是感叹语气词，相当于中文的“哇/真是”。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "二手平台",
        "signText": "Bieden vanaf €40 — Alleen ophalen",
        "promptZh": "在荷兰二手网站 Marktplaats 看到这行说明，代表卖家要求？",
        "options": [
          "€40 起出价，且仅支持上门自取不邮寄",
          "€40 包邮直接寄到家",
          "最多只接受 €40 以下还价"
        ],
        "answer": 0,
        "whyZh": "bieden vanaf = 起拍/最低报价，alleen ophalen = 仅限自取（verzenden 才是邮寄）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰租房或买房时，房源卡片上醒目的「Energielabel A+++ 到 G」标签，对租客日常生活最直接的影响是？",
        "options": [
          "决定能不能在房子里养宠物",
          "直接关系到冬天取暖/燃气电费账单高低",
          "决定能不能申请市政落户 BSN"
        ],
        "answer": 1,
        "whyZh": "荷兰老房保温差异极大！Energielabel A/B 的现代公寓和 G 级老洋房，冬天每月的燃气暖气费可能相差 €150 以上。"
      }
    ]
  },
  {
    "id": "p15",
    "phrase": {
      "scene": "咖啡社交",
      "nl": "Anders nog iets?",
      "zh": "还需要点别的吗？",
      "replyNl": "Dat was het, bedankt!",
      "replyZh": "就这些了，谢谢！",
      "tipZh": "在集市买奶酪、面包房或肉铺点完一样东西后，摊主必问这句；回「Dat was het」（就这些）干脆利落。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Uw bestelling staat klaar bij de balie.",
        "promptZh": "在咖啡店或快餐店听到这句提醒，意思是？",
        "options": [
          "这道菜今天已经卖完了",
          "你的餐已经做好放在柜台了",
          "请先到柜台补交押金"
        ],
        "answer": 1,
        "whyZh": "de bestelling = 订单/点的餐，staat klaar = 准备好了，de balie = 柜台/前台。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "路边标识",
        "signText": "Alleen bestemmingsverkeer",
        "promptZh": "开车或骑车看到小区入口挂着这块牌子，意思是？",
        "options": [
          "前方道路彻底施工封闭",
          "仅限公交车和出租车通行",
          "仅限目的地在本街区的车辆进入，禁止借道穿行"
        ],
        "answer": 2,
        "whyZh": "bestemming = 目的地，verkeer = 交通车辆。住在里面或去拜访里面的人可以进，单纯抄近路穿过的不行。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰街头看到卖生鲱鱼（Haring）的小摊，传统吃法「Haring met uitjes」通常会配什么一起吃？",
        "options": [
          "切碎的生洋葱丁和酸黄瓜片",
          "辣椒酱和香菜",
          "芝士粉和番茄酱"
        ],
        "answer": 0,
        "whyZh": "uitjes = 小洋葱丁，经常还配几片酸黄瓜（zuur），既可以夹进软面包（Broodje haring），也可以捏着鱼尾直接抬头吃！"
      }
    ]
  },
  {
    "id": "p16",
    "phrase": {
      "scene": "鼓励打气",
      "nl": "Niet geschoten is altijd mis.",
      "zh": "不试怎么知道行不行！",
      "replyNl": "Je hebt gelijk, ik probeer het gewoon!",
      "replyZh": "说得对，我就去试试！",
      "tipZh": "字面意思「不开枪就永远打不中」，投简历、约房源、报 A2 考试犹豫时，荷兰朋友最爱用这句给你壮胆。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Succes met je examen morgen!",
        "promptZh": "考试前一天荷兰同学给你发来这句，他在说什么？",
        "options": [
          "祝你明天考试顺利成功！",
          "你昨天考试成绩出来了吗？",
          "明天的考试改时间了"
        ],
        "answer": 0,
        "whyZh": "Succes (met...) = 祝……顺利成功，比英语里的 Good luck 在荷兰日常里出现频率还要高！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "天气预警",
        "signText": "KNMI: Code geel — zware windstoten",
        "promptZh": "手机弹出荷兰气象局 KNMI 的这条提醒，出门应该注意什么？",
        "options": [
          "高温酷暑注意防晒",
          "全城交通已全面停运",
          "黄色预警有强阵风，骑车通勤要小心防风"
        ],
        "answer": 2,
        "whyZh": "zware windstoten = 强阵风。KNMI 预警分三档：Code geel（黄色注意）→ Code oranje（橙色高危尽量少出门）→ Code rood（红色极端天气停课停运）。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰人常把 4 月 27 日的国王节（Koningsdag）过成全城狂欢，如果那一年 4 月 27 日正好撞上星期日，国王节会怎么安排？",
        "options": [
          "顺延到周一 4 月 28 日",
          "提前一天在周六 4 月 26 日庆祝",
          "照常在周日庆祝不变"
        ],
        "answer": 1,
        "whyZh": "按照荷兰王室传统，如果 4 月 27 日落到周日，国王节会**提前一天到周六 4 月 26 日**举行（比如 2025 年就是 4 月 26 日）！"
      }
    ]
  },
  {
    "id": "p17",
    "phrase": {
      "scene": "工作学习",
      "nl": "Werkse!",
      "zh": "工作顺利 / 搬砖加油！",
      "replyNl": "Dank je, jij ook!",
      "replyZh": "谢谢，你也是！",
      "tipZh": "荷兰语里神奇的 \"-se\" 祝福法：上班说 Werkse!，吃东西说 Eetse!，睡觉说 Slaapse!，简短又带点可爱亲切感。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "We hebben een korte pauze van tien minuten.",
        "promptZh": "上课或开会时主持人说了这句，接下来安排是？",
        "options": [
          "还有十分钟就下班了",
          "大家休息十分钟",
          "迟到十分钟的人需要签到"
        ],
        "answer": 1,
        "whyZh": "een korte pauze = 短暂休息，van tien minuten = 时长十分钟。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "垃圾回收桶",
        "signText": "PMD — Plastic, Metaal en Drankkartons",
        "promptZh": "荷兰小区垃圾站常见标着「PMD」的分类桶，里面应该扔什么？",
        "options": [
          "塑料包装、金属罐与牛奶/果汁纸盒",
          "废旧电池和坏掉的小家电",
          "碎玻璃瓶和旧纸箱"
        ],
        "answer": 0,
        "whyZh": "PMD 是荷兰垃圾分类高频缩写：Plastic（塑料包装）+ Metaal（金属罐）+ Drankkartons（饮料纸盒）；玻璃扔 Glas，纸箱扔 Papier。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰住合租房或公寓时，如果你要扔一张旧床垫或坏书桌，直接放在楼下普通垃圾桶旁边会怎样？",
        "options": [
          "环卫车每天早上都会顺手收走",
          "只要贴一张免费纸条就完全合法",
          "属于非法乱扔大件垃圾（Grofvuil），被查到可能罚款 €100+"
        ],
        "answer": 2,
        "whyZh": "大件家具属于 Grofvuil，必须提前在市政官网免费预约上门清运时间（或自己送到 Milieustraat 回收站），直接堆在街边很容易吃高额罚单！"
      }
    ]
  },
  {
    "id": "p18",
    "phrase": {
      "scene": "街头提醒",
      "nl": "Kijk uit!",
      "zh": "小心 / 当心！",
      "replyNl": "Oeps, bedankt!",
      "replyZh": "哎呀，谢谢提醒！",
      "tipZh": "比 Pas op 更口语的“当心看路”——过马路忘看电车或差点踩到自行车道时，常听到荷兰人脱口喊这句。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "De volgende halte is Centraal Station.",
        "promptZh": "在电车或公交上听到这句报站，意思是？",
        "options": [
          "本车终点站已经到达",
          "本车不停靠中心火车站",
          "下一站是中心火车站"
        ],
        "answer": 2,
        "whyZh": "de volgende halte = 下一站，Centraal Station = 中心火车站。下车前记得按车厢扶手上的 Stop 按钮！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "荷兰路牌",
        "signText": "Verplicht fietspad（蓝色圆形自行车标志）",
        "promptZh": "看到蓝色圆形白色自行车图案的专用道，下面哪种说法是对的？",
        "options": [
          "行人可以随意在上面并排散步",
          "这是强制自行车道，骑车人必须走这条道不能上机动车道",
          "只允许电动自行车通行"
        ],
        "answer": 1,
        "whyZh": "蓝底圆形自行车牌 = 强制非机动车道（verplicht fietspad），行人走上去极容易被高速骑过的荷兰通勤自行车叮铃警告！"
      },
      {
        "kind": "culture",
        "promptZh": "为什么很多刚来荷兰的朋友在鹿特丹、海牙或阿姆斯特丹过马路时特别容易被电车（Tram）吓一跳？",
        "options": [
          "在多数无红绿灯路口，电车几乎享有绝对优先通行权（即使从你左边来）",
          "电车红灯也可以通行",
          "电车行驶时完全没有铃声"
        ],
        "answer": 0,
        "whyZh": "荷兰交规铁律：在没有红绿灯或专门让行标志的路口，**有轨电车享有最高路权**（哪怕它从左侧驶来也要让它），而且车身重刹距长，务必先让电车！"
      }
    ]
  },
  {
    "id": "p19",
    "phrase": {
      "scene": "轻松应对",
      "nl": "Geen probleem, joh!",
      "zh": "没事儿，小问题！",
      "replyNl": "Super, heel erg bedankt!",
      "replyZh": "太好了，非常感谢！",
      "tipZh": "joh 是荷兰口语里的随性语气词（男女老少都能用），加上它瞬间从教科书变得像地道荷兰朋友。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Kunt u uw legitimatiebewijs laten zien?",
        "promptZh": "在荷兰市政厅、邮局或超市买酒时工作人员问了这句，你需要拿出什么？",
        "options": [
          "护照、居留卡（ID）等有效身份证件",
          "荷兰银行借记卡",
          "住房合同复印件"
        ],
        "answer": 0,
        "whyZh": "het legitimatiebewijs = 身份证件。在荷兰年满 14 岁出门依法需随身携带有效 ID（居留卡或护照），买酒看起来未满 25 岁也会被查。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "门铃字条",
        "signText": "Niet thuis? Graag bij de buren afgeven",
        "promptZh": "如果你在门口贴上这张纸条，是想告诉快递员什么？",
        "options": [
          "不在家请把包裹直接放在门口台阶上",
          "如果我不在家，请麻烦交给邻居代收",
          "请改到下周六再派送"
        ],
        "answer": 1,
        "whyZh": "niet thuis = 不在家，bij de buren afgeven = 交给邻居代收。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰超市买啤酒或红酒时，即使你已经 22 岁，收银员还是要求看你的居留卡，是因为荷兰实行什么规定？",
        "options": [
          "买酒法定最低年龄是 25 岁",
          "外国人买酒一律需要登记居留卡",
          "法定 18 岁可买酒，但收银员必须查验所有看起来不满 25 岁的人（Nix18）"
        ],
        "answer": 2,
        "whyZh": "荷兰法定饮酒年龄是 18 岁，但为了防误判，超市统一执行“看着像 25 岁以下（tot 25 jaar）必查证件”，被查说明你显年轻！"
      }
    ]
  },
  {
    "id": "p20",
    "phrase": {
      "scene": "聚餐社交",
      "nl": "Eet smakelijk!",
      "zh": "祝你好胃口 / 慢用！",
      "replyNl": "Jij ook, eet smakelijk!",
      "replyZh": "你也是，慢用！",
      "tipZh": "在荷兰不管是和朋友下馆子、还是公司食堂路过正在吃饭的陌生同事，说一句 Eet smakelijk 都是超加分的礼貌。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Zullen we de rekening delen?",
        "promptZh": "饭局快结束时荷兰朋友说了这句，他的提议是？",
        "options": [
          "一起看看账单有没有算错",
          "我先刷卡下次你再请回来",
          "咱们把账单平摊 AA 吧"
        ],
        "answer": 2,
        "whyZh": "de rekening delen = 分摊账单（也就是英语里 \"Going Dutch\" 的由来，AA 制在荷兰完全理所当然）。"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "超市价签",
        "signText": "35% korting — Weggooien is zonde",
        "promptZh": "超市冷柜里贴着这张黄/橙色圆贴纸的商品，为什么打 65 折？",
        "options": [
          "临近保质期的惜食折扣品，当天或次日吃超划算",
          "包装破损的残次品",
          "会员生日专属折扣"
        ],
        "answer": 0,
        "whyZh": "weggooien is zonde = 扔掉太可惜了！AH、Jumbo 和 Lidl 每天都有临期 30%–35% 折扣（还有 Too Good To Go 盲袋），当天做饭买肉菜巨省钱。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰超市或面包房买切片面包，为什么货架上标着「Volkoren」的面包通常最受荷兰营养师推崇？",
        "options": [
          "它是唯一完全不含麸质的面包",
          "荷兰法律规定必须 100% 全麦粉才能标 Volkoren",
          "它里面加了蜂蜜和坚果"
        ],
        "answer": 1,
        "whyZh": "在荷兰，深色面包（bruin brood）有时只是加了焦糖上色；只有写明 **Volkoren** 才受法律保护、保证 100% 全谷物面粉制作！"
      }
    ]
  },
  {
    "id": "p21",
    "phrase": {
      "scene": "天气寒暄",
      "nl": "Wat een weertje, hè?",
      "zh": "这天气真是绝了哈！",
      "replyNl": "Ja, echt typisch Nederlands!",
      "replyZh": "是啊，太经典荷兰了！",
      "tipZh": "不管是突然妖风瓢泼大雨，还是难得大太阳 22 度，荷兰人见面聊天气永远不会冷场，指小词 weertje 带着调侃味。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Het klaart vanmiddag gelukkig op.",
        "promptZh": "早上阴沉沉下雨时同事说了这句，带来什么好消息？",
        "options": [
          "下午风力会进一步加大",
          "今天下午幸好会放晴转好",
          "今天公司允许提前下班"
        ],
        "answer": 1,
        "whyZh": "opklaren = （天气）放晴转好，gelukkig = 幸好。在荷兰看天气推荐用 Buienradar 精准到 5 分钟看降雨云图！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "学校/公司邮件",
        "signText": "Let op: dit weekend gaat de zomertijd in",
        "promptZh": "每年三月底看到这句提醒，你的作息会发生什么变化？",
        "options": [
          "时钟拨慢一小时，周末可以多睡 1 小时",
          "放假多一天公休",
          "时钟拨快一小时，周末少睡 1 小时（与国内时差变 6 小时）"
        ],
        "answer": 2,
        "whyZh": "进入夏令时（zomertijd）时钟往前拨快 1 小时，荷兰与中国时差从 7 小时变成 6 小时；十月底冬令时则拨慢 1 小时可以多睡 1 小时。"
      },
      {
        "kind": "culture",
        "promptZh": "为什么荷兰人几乎很少在暴雨大风天撑雨伞骑车？",
        "options": [
          "妖风一吹伞骨秒翻，荷兰人普遍穿防水冲锋衣和雨裤（regenpak）",
          "荷兰法律明文禁止骑车打伞",
          "荷兰超市买不到折叠伞"
        ],
        "answer": 0,
        "whyZh": "虽然法律没禁止打伞，但荷兰海风分分钟把伞吹成“天线”，在荷标配永远是一件靠谱的防风防水冲锋衣（regenjas）！"
      }
    ]
  },
  {
    "id": "p22",
    "phrase": {
      "scene": "办事确认",
      "nl": "Klopt dat?",
      "zh": "对吗 / 是这样没错吧？",
      "replyNl": "Ja, dat klopt helemaal!",
      "replyZh": "对，完全没错！",
      "tipZh": "动词 kloppen 原意是“敲门”，在口语里高频用来确认信息是否正确——核对地址、价格、预约时间全能用。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Heeft u uw BSN-nummer bij de hand?",
        "promptZh": "打电话给医保公司或银行时对方问了这句，他在要什么？",
        "options": [
          "你的荷兰市民服务号（BSN）是不是就在手边",
          "你的银行卡背面三位安全码",
          "你的毕业证书编号"
        ],
        "answer": 0,
        "whyZh": "bij de hand hebben = 就在手边/方便查看。BSN 是荷兰生活万能身份证号，办医保、开户、报税全要它。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "政务提醒",
        "signText": "Nieuw bericht in uw Berichtenbox (MijnOverheid)",
        "promptZh": "邮箱收到 MijnOverheid 的这封通知邮件，意味着？",
        "options": [
          "你中了市政环保抽奖",
          "这是一封常见的钓鱼垃圾邮件不用理",
          "你的荷兰政府官方电子信箱有新文件，需用 DigiD 登录查看"
        ],
        "answer": 2,
        "whyZh": "Berichtenbox 是荷兰政府统一电子信箱（税务、市政税、IND、DUO 通知都发这里），务必用 DigiD 及时登进去看，以免错过缴费期限！"
      },
      {
        "kind": "culture",
        "promptZh": "搬到荷兰新城市租房住满 4 个月以上，你需要在入住后几天内去当地市政厅（Gemeente）登记新住址？",
        "options": [
          "随时都可以，年底报税前登记就行",
          "入住后 5 天内（部分市政允许提前 4 周线上申报）",
          "只有买房的人需要登记，租房不用"
        ],
        "answer": 1,
        "whyZh": "荷兰法律要求搬家后 **5 天内** 向新市政厅申报地址变更（verhuizing doorgeven），否则可能影响补贴、选民/税务信件甚至被罚！"
      }
    ]
  },
  {
    "id": "p23",
    "phrase": {
      "scene": "礼貌拒绝",
      "nl": "Nee hoor, het lukt wel.",
      "zh": "不用啦，我自己搞得定！",
      "replyNl": "Laat maar weten als je hulp nodig hebt!",
      "replyZh": "需要帮忙随时喊我！",
      "tipZh": "在超市搬重物或修车时热心路人问要不要帮忙，如果自己可以，用这句客气又不生分地回应。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Kan ik u ergens mee helpen?",
        "promptZh": "在宜家、药妆店或书店逛的时候店员走过来问这句，意思是？",
        "options": [
          "这里马上要打烊了",
          "请问有什么我可以帮您的吗",
          "您需要办理会员退换货吗"
        ],
        "answer": 1,
        "whyZh": "如果只是随便逛逛，可以礼貌回「Ik kijk alleen even rond, dank u wel」（我就先随便看看，谢谢）。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "门店招牌",
        "signText": "Koopavond: donderdag tot 21:00",
        "promptZh": "荷兰商业街商店门口写着「Koopavond: donderdag」，是什么意思？",
        "options": [
          "周四是“晚间购物日”，商店延迟到晚上 9 点关门",
          "周四全场清仓特卖",
          "周四暂停营业盘点"
        ],
        "answer": 0,
        "whyZh": "荷兰普通商店平时下午 5–6 点就关门了，但每座城市每周都会定一天 Koopavond（通常是周四或周五）延长营业到 21:00！"
      },
      {
        "kind": "culture",
        "promptZh": "很多刚来荷兰的人周一下午 1 点去市中心逛街，发现不少衣服店和书店居然关着门，为什么？",
        "options": [
          "荷兰法律禁止周一上午卖非食品",
          "只有节假日后的周一才这样",
          "很多荷兰零售店习惯周一上午休息，下午 13:00 才开门"
        ],
        "answer": 2,
        "whyZh": "周一上午不开门（maandagochtend gesloten）是荷兰零售业的经典传统，通常 12:00 或 13:00 才营业，逛街前记得先查 Google Maps！"
      }
    ]
  },
  {
    "id": "p24",
    "phrase": {
      "scene": "邻居相处",
      "nl": "Goedemorgen, lekker geslapen?",
      "zh": "早安，睡得香吗？",
      "replyNl": "Heerlijk, en jij?",
      "replyZh": "睡得超香，你呢？",
      "tipZh": "荷兰合租室友或早上走廊碰见邻居时的暖心开场白，回一个词「Heerlijk!」（超棒/美滋滋）非常自然。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Zou de muziek iets zachter mogen?",
        "promptZh": "晚上十一点邻居敲门很有礼貌地说了这句，他的请求是？",
        "options": [
          "明天家里要装修提前打招呼",
          "能分享一下这首歌的歌名吗",
          "能不能把音乐声音调小一点"
        ],
        "answer": 2,
        "whyZh": "iets zachter = 稍微轻/小声一点。荷兰公寓隔音普遍一般，晚上 22:00 以后洗衣机、音箱和吸尘器最好调静音或次日再用。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "小区告示",
        "signText": "Stilte na 22:00 uur",
        "promptZh": "学生宿舍或荷兰公寓楼道贴着这条规定，意思是？",
        "options": [
          "晚上 10 点后关闭大门禁止出入",
          "晚上 10 点后请保持安静勿扰邻",
          "晚上 10 点后禁止使用厨房"
        ],
        "answer": 1,
        "whyZh": "stilte = 安静。如果要开小型聚会，提前几天在楼道贴张小字条或给邻居发条消息打招呼，荷兰邻居通常会宽容得多！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰路过许多一楼临街住户，发现他们晚上开了灯也不拉窗帘，你能一眼看清屋里客厅，最主要的文化原因是？",
        "options": [
          "受历史新教文化影响，讲究“坦荡没什么好藏的”且喜欢采光通透",
          "荷兰买窗帘税特别高",
          "房东合同禁止安装窗帘"
        ],
        "answer": 0,
        "whyZh": "荷兰著名的“无窗帘文化”既源于新教“光明磊落（niets te verbergen）”传统，也是因为荷兰冬天日照短、大家极珍惜每一缕自然光（不过路过别凑近盯着看就行）。"
      }
    ]
  },
  {
    "id": "p25",
    "phrase": {
      "scene": "约饭邀约",
      "nl": "Heb je zin in een drankje?",
      "zh": "想不想去喝一杯？",
      "replyNl": "Ja, lijkt me leuk!",
      "replyZh": "好呀，听起来不错！",
      "tipZh": "zin hebben in = 想要/有兴致做某事；想答应任何邀约，一句「Lijkt me leuk!」（听起来很赞）万能又自然。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Zullen we in de agenda kijken wanneer je kunt?",
        "promptZh": "和荷兰朋友约吃饭，对方说完这句顺手掏出了手机，他在干嘛？",
        "options": [
          "直接查日历敲定几周后彼此都有空的日子",
          "在地图上找今晚最近的餐厅",
          "查看今晚会不会下雨"
        ],
        "answer": 0,
        "whyZh": "荷兰人的「Agenda（日程表）文化」深入骨髓！临时约饭常常约不到，大家习惯提前两三周把见面写进日历并严格遵守。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "咖啡馆黑板",
        "signText": "Dagspecial: Soep van de dag + brood €8,50",
        "promptZh": "路过荷兰小馆子看到黑板写着这行，代表今日特价是？",
        "options": [
          "自助汤品无限续杯",
          "主厨当日例汤配面包，仅 €8.50",
          "只限外卖打包不能堂食"
        ],
        "answer": 1,
        "whyZh": "soep van de dag = 当日例汤（常见番茄汤或芥末汤），配两片脆面包，是荷兰性价比极高的经典热午餐。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰朋友邀请你周末去家里喝咖啡，如果对方顺口补了一句「Ik heb om 18:00 weer plannen」，这句潜台词通常是？",
        "options": [
          "暗示他晚上 6 点要留你一起吃晚饭",
          "想约你 6 点一起出门散步",
          "直接告诉你 6 点他有别的安排（也就是 6 点前该告辞啦）"
        ],
        "answer": 2,
        "whyZh": "荷兰人以“直来直去”著称，这绝不是不礼貌，而是帮你省去猜来猜去的精力——在荷兰做客，没有提前说留晚饭，通常下午 5 点半前就会自然散场。"
      }
    ]
  },
  {
    "id": "p26",
    "phrase": {
      "scene": "学习备考",
      "nl": "Stap voor stap!",
      "zh": "一步一步来！",
      "replyNl": "Precies, elke dag een beetje.",
      "replyZh": "没错，每天进步一点点。",
      "tipZh": "学荷语、找工作、等签证焦虑时最好的座右铭，荷兰语老师和同事鼓励新人时都超爱用。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Kun je dat iets langzamer zeggen?",
        "promptZh": "和荷兰人聊天对方语速太快听不清，用这句话可以礼貌请求什么？",
        "options": [
          "麻烦你把那句话写下来",
          "我们可以改说英语吗",
          "你能不能说得稍微慢一点"
        ],
        "answer": 2,
        "whyZh": "iets langzamer = 稍微慢一点。很多荷兰人一听你开口练荷语怕你听不懂就会秒切英语，主动说这句并加一句「Ik wil graag Nederlands oefenen」就能稳住练习机会！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "考试通知",
        "signText": "DUO: Uw uitslag staat klaar in Mijn Inburgering",
        "promptZh": "考完荷兰融入考试 A2 几周后收到这封邮件，代表？",
        "options": [
          "你的考试成绩已公布，可登录 Mijn Inburgering 查看",
          "你的准考证已经生成",
          "考场地点发生变更"
        ],
        "answer": 0,
        "whyZh": "de uitslag = 考试结果/成绩。通常阅读、听力、KNM 客观题出分很快，写作和口语一般等 2–6 周左右。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰准备 DUO 融入考试（Inburgeringsexamen），以下哪一科专门考查荷兰社会常识、租房看病和历史文化？",
        "options": [
          "Lezen（阅读）",
          "KNM（Kennis van de Nederlandse Maatschappij）",
          "ONA（就业市场导向）"
        ],
        "answer": 1,
        "whyZh": "KNM 就是“荷兰社会知识”，考的都是非常贴近真实生活的常识（如看家庭医生、垃圾分类、劳动权利、荷兰节日与地理）！"
      }
    ]
  },
  {
    "id": "p27",
    "phrase": {
      "scene": "日常救急",
      "nl": "Sorry, ik heb het niet verstaan.",
      "zh": "不好意思，我刚才没听清。",
      "replyNl": "Geen punt, ik herhaal het wel.",
      "replyZh": "没关系，我再说一遍。",
      "tipZh": "比只说 \"Wat?\"（干嘛/啥？）礼貌一百倍！听不懂荷语时用这句，对方会立刻放慢语速耐心重复。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Het spoor is dit weekend afgesloten door werkzaamheden.",
        "promptZh": "周五刷 NS 看到或听到这条公告，说明本周末？",
        "options": [
          "周末凭学生卡全线免费乘车",
          "这条铁路因维修施工封闭，出行需换乘或改线",
          "站台闸机系统升级无需刷卡"
        ],
        "answer": 1,
        "whyZh": "werkzaamheden = 维修施工，afgesloten = 封闭。荷兰铁路非常喜欢挑周末集中检修，周末跨城出门前一晚一定要看一眼 NS App！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "公园/车站牌",
        "signText": "Stiltecoupé — Gelieve niet te praten",
        "promptZh": "坐荷兰双层火车（NS）进了标着「Stilte」的静音车厢，下面哪种行为容易被荷兰乘客礼貌提醒？",
        "options": [
          "戴着耳机安静看书办公",
          "在座位上吃自带三明治",
          "小声打电话或和同行朋友聊天"
        ],
        "answer": 2,
        "whyZh": "荷兰火车的静音车厢（Stiltecoupé）管得非常认真！连轻声聊天、打电话或耳机漏音都常会被旁人礼貌指着窗上的「Stilte」提醒。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰坐 NS 火车时，买二等座（2e klas）却不小心坐进印着数字「1」的头等车厢，查票员通常会？",
        "options": [
          "按无有效对应车票处理，可能直接开补票罚单",
          "提醒你换回二等座就完事",
          "只在早晚高峰查一等座"
        ],
        "answer": 0,
        "whyZh": "NS 对一等座（1e klas）查得很严，哪怕车厢很空，拿二等座票坐过去也可能被罚款（约 €50+补差价），上车前留意车门和玻璃上的大数字 `1` 和 `2`！"
      }
    ]
  },
  {
    "id": "p28",
    "phrase": {
      "scene": "庆祝祝福",
      "nl": "Proost!",
      "zh": "干杯！",
      "replyNl": "Proost, op een mooi jaar!",
      "replyZh": "干杯，敬美好的一年！",
      "tipZh": "在荷兰碰杯时记得**看着对方的眼睛**说 Proost！欧洲餐桌文化里碰杯不看眼睛被调侃会“倒霉七年”。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Van harte gefeliciteerd met je nieuwe baan!",
        "promptZh": "收到荷兰朋友这条热情的语音，他在恭喜你什么？",
        "options": [
          "衷心祝贺你找到了新工作",
          "恭喜你搬进了新家",
          "祝贺你顺利拿到驾照"
        ],
        "answer": 0,
        "whyZh": "van harte gefeliciteerd = 由衷祝贺，nieuwe baan = 新工作（nieuwe woning 才是新家）。"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "超市价签",
        "signText": "3 halen, 2 betalen",
        "promptZh": "在荷兰超市或药妆店看到「3 halen, 2 betalen」，意思是？",
        "options": [
          "每人限购 2 件",
          "买满 3 欧减 2 欧",
          "买 3 件付 2 件的钱（相当于 67 折）"
        ],
        "answer": 2,
        "whyZh": "halen = 拿/买，betalen = 付钱。买 3 件付 2 件价（通常免掉最便宜那一件），屯洗护用品和零食时最常见。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰工作满一年，每年 5 月工资单上通常会突然多出一笔相当于年薪 8% 的额外收入，它叫什么？",
        "options": [
          "年终十三薪（13e maand）",
          "度假津贴（Vakantiegeld）",
          "交通通勤年终补贴"
        ],
        "answer": 1,
        "whyZh": "Vakantiegeld（法定 8% 度假金）是荷兰打工人每年 5 月最盼望的“快乐到账日”，法律保障所有受雇员工享有！"
      }
    ]
  },
  {
    "id": "p29",
    "phrase": {
      "scene": "日常闲聊",
      "nl": "Doe rustig aan!",
      "zh": "放轻松，别太拼！",
      "replyNl": "Zal ik doen, bedankt!",
      "replyZh": "我会的，谢谢你！",
      "tipZh": "朋友最近赶论文、加班太累或刚病愈时送上一句 Doe rustig aan，既地道又很有人情味。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Ik heb vandaag vrij genomen.",
        "promptZh": "同事发消息说了这句，代表他今天？",
        "options": [
          "今天在家远程办公",
          "今天请了年假休息",
          "今天要出差见客户"
        ],
        "answer": 1,
        "whyZh": "vrij nemen = 请假/休假（thuiswerken 才是在家远程办公）。荷兰人非常重视工作生活平衡，休假时真的不会回工作邮件！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "博物馆卡",
        "signText": "Gratis toegang met Museumkaart",
        "promptZh": "在荷兰各大博物馆门口看到这句提示，意味着？",
        "options": [
          "持有荷兰博物馆年卡（Museumkaart）可免费入场",
          "仅限荷兰籍公民免费参观",
          "仅限每月第一个周日免费"
        ],
        "answer": 0,
        "whyZh": "荷兰博物馆年卡（约 €75/年）覆盖全国 450+ 博物馆（梵高博物馆、国立博物馆、莫瑞泰斯皇家美术馆全含），去 4 次就回本！"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰的“博物馆、动物园、主题公园”很多都要求持年卡或免票观众提前在官网做什么？",
        "options": [
          "打印纸质照片贴在卡片上",
          "必须提前一天电话人工确认",
          "提前在线免费预约入场时段（tijdslot）"
        ],
        "answer": 2,
        "whyZh": "像梵高博物馆、安妮之家等热门场馆，即便有 Museumkaart 也必须提前上网抢免费 tijdslot（入场时间段），直接跑去门口大概率进不去！"
      }
    ]
  },
  {
    "id": "p30",
    "phrase": {
      "scene": "贴心收尾",
      "nl": "Laat maar weten!",
      "zh": "随时告诉我一声！",
      "replyNl": "Doe ik zeker, tot snel!",
      "replyZh": "一定一定，回头见！",
      "tipZh": "无论是约搭子、问闲置还是跟同事确认进展，结尾顺手加一句 Laat maar weten，友好又有分寸。"
    },
    "questions": [
      {
        "kind": "listen",
        "nl": "Stuur me maar een appje als je er bent.",
        "promptZh": "约了荷兰朋友在车站碰面，对方发来这句让你做什么？",
        "options": [
          "下载一个专门的车站导航 App",
          "把火车车票截图发给他",
          "到了车站给他发条 WhatsApp 消息"
        ],
        "answer": 2,
        "whyZh": "een appje sturen = 发一条 WhatsApp 消息！在荷兰 \"appen\" 已经成了专指发 WhatsApp 的高频动词。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "车站通道",
        "signText": "Uitgang Centrum — Fietsenstalling",
        "promptZh": "下火车跟着站内这个蓝色大牌子走，你会走到哪里？",
        "options": [
          "长途大巴售票处",
          "市中心出口与自行车停放区",
          "火车站失物招领处"
        ],
        "answer": 1,
        "whyZh": "Uitgang = 出口，Centrum = 市中心，Fietsenstalling = 自行车停放库（荷兰各大火车站地下停车库通常前 24 小时免费！）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰大多数大型火车站的地下自行车停放库（NS Fietsenstalling），用 OV 卡刷卡停车前 24 小时通常收费多少？",
        "options": [
          "免费（€0），超过 24 小时后按天计费",
          "固定每次 €2.50",
          "仅限月卡用户免费"
        ],
        "answer": 0,
        "whyZh": "荷兰绝大多数 NS 火车站室内车库**前 24 小时完全免费**（进出刷同一张 OV 卡即可），既防雨又防偷，比锁在露天安全太多！"
      }
    ]
  }
];

export function amsterdamDayKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export function dayOffsetFromEpoch(dayStr) {
  const m1 = String(DAILY_PULSE_EPOCH).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m2 = String(dayStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1 || !m2) return 0;
  const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.round((t2 - t1) / 86400000);
}

function attachClip(entryId, tier, list) {
  const clip = pulseClipIdFor(entryId, tier);
  return (list || []).map(q => (q.kind === 'listen' ? { ...q, clip } : q));
}

export function pulseEditionForDay(dayStr) {
  const offset = dayOffsetFromEpoch(dayStr);
  const len = DAILY_PULSE_BANK.length;
  const idx = ((offset % len) + len) % len;
  const issueNo = offset >= 0 ? offset + 1 : idx + 1;
  const entry = DAILY_PULSE_BANK[idx];
  const extra = DAILY_PULSE_TIERS[entry.id] || { medium: [], hard: [] };
  const tiers = {
    easy: attachClip(entry.id, 'easy', entry.questions),
    medium: attachClip(entry.id, 'medium', extra.medium),
    hard: attachClip(entry.id, 'hard', extra.hard),
  };
  return {
    day: dayStr,
    issueNo,
    issueLabel: `#${String(issueNo).padStart(3, '0')}`,
    ...entry,
    questions: tiers.easy,
    tiers,
  };
}

export function recentPulseDays(count = 7, now = new Date()) {
  const out = [];
  const todayStr = amsterdamDayKey(now);
  const m = todayStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return [todayStr];
  const baseUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  for (let i = 0; i < count; i++) {
    const dt = new Date(baseUtc - i * 86400000);
    const y = dt.getUTCFullYear();
    const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    out.push(`${y}-${mo}-${d}`);
  }
  return out;
}
