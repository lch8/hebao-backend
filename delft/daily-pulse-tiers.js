/**
 * 每日荷兰通 · 中等（medium）与难（hard）进阶题库（p01–p30，共 180 道原创题）。
 * 与 daily-pulse-bank.js 中的 90 道简单题组成 30 期 × 9 题 = 270 道实景与文化题。
 * 每一题均围绕真实在荷生活规则、地道表达与常见踩坑点编写。
 */

export const DAILY_PULSE_TIERS = {
  "p01": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Kunt u deze even scannen bij de servicebalie?",
        "promptZh": "超市自助结账红灯亮起，工作人员走过来说了这句，意思是要你？",
        "options": [
          "把这个商品拿去服务台重新扫码处理",
          "换一台自助结账机重新刷卡",
          "去出口把小票交给保安盖章"
        ],
        "answer": 0,
        "whyZh": "servicebalie = 超市服务台；遇到无条码、防盗扣或年龄核验商品，工作人员常请你去 servicebalie 扫码处理。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "生鲜保质期",
        "signText": "Te gebruiken tot (TGT): 02-12-2026",
        "promptZh": "鸡胸肉或鲜鱼包装上的「TGT」日期一旦过了，应该怎么处理？",
        "options": [
          "闻着没异味就能再多放三五天慢慢吃",
          "切勿再吃，TGT 针对易腐生鲜，过期存在安全风险",
          "只需高温油炸就能恢复安全可食用"
        ],
        "answer": 1,
        "whyZh": "TGT（Te gebruiken tot）用于肉类、海鲜、切好沙拉等高易腐食品，过期后即便闻不出异味也可能滋生致病菌，切勿食用。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰超市（如 AH / Jumbo）买散装牛角包或散装番茄，走到自助结账机却没看到条码，正确操作是？",
        "options": [
          "随便扫一个同价位商品条码代替",
          "只能退出队列改去人工收银台结账",
          "在屏幕搜索或点选对应商品图，输入个数或直接放机台秤盘称重"
        ],
        "answer": 2,
        "whyZh": "荷兰超市自助机内置「Geen streepjescode（无条码商品）」图库与内置秤，直接点面包或蔬果图标即可，不用去人工台排队。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Nou, dat loopt flink in de papieren!",
        "promptZh": "荷兰同事聊起在阿姆斯特丹修车或装修时叹了句这话，意思是？",
        "options": [
          "要填的书面申请表格特别多",
          "这笔开销可真不小、花大钱了",
          "事情已经写进正式合同跑不掉了"
        ],
        "answer": 1,
        "whyZh": "地道习语 in de papieren lopen 字面是“跑进票据里”，意为“花费迅速飙升、开销很大”，跟填表无关。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "路边停车牌",
        "signText": "Alleen voor vergunninghouders",
        "promptZh": "开车去市中心老街看到车位旁立着这块蓝底白字牌，外地访客能花钱停吗？",
        "options": [
          "可以，在路边自助机刷卡买小时票就行",
          "晚上 6 点以后所有车都免费停",
          "不行，仅限持有该街区停车许可证的居民停放，误停会直接开罚单"
        ],
        "answer": 2,
        "whyZh": "vergunninghouders = 持许可证者。荷兰老城许多街区车位仅供当地居民持证停放，外车就算想交钱也不允许停。"
      },
      {
        "kind": "culture",
        "promptZh": "按荷兰食品安全法规，过了「THT（Ten minste houdbaar tot）」但未开封的干意面或饼干，商店还能合法打折出售吗？",
        "options": [
          "可以，只要未变质，过 THT 仍允许合法售卖；只有过 TGT 才严禁出售",
          "绝对不行，THT 和 TGT 过期当天都必须强制销毁",
          "仅允许免费赠送，严禁标价收钱"
        ],
        "answer": 0,
        "whyZh": "THT 只是最佳风味期，荷兰法律允许商店继续打折销售过 THT 的完好食品；而过 TGT 的生鲜则严格禁止售卖。"
      }
    ]
  },
  "p02": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Zullen we dit na de lunch even kortsluiten?",
        "promptZh": "荷兰同事发消息或口头说这句，是在邀请你午饭后？",
        "options": [
          "把电脑电源和会议室设备关掉",
          "把这个项目直接叫停取消",
          "快速对齐一下并把方案敲定下来"
        ],
        "answer": 2,
        "whyZh": "kortsluiten 原意是“短路”，在荷兰职场中是超高频动词，意为“简短高效地沟通对齐、拍板敲定”。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "日历邀请",
        "signText": "Outlook: Even bijpraten — 15 min",
        "promptZh": "老板或导师突然发来一条标题为「Even bijpraten」的 15 分钟会议邀请，通常意味着？",
        "options": [
          "轻松同步一下近况和手头进展",
          "正式年度绩效考核大会",
          "必须当场做英文 PPT 汇报"
        ],
        "answer": 0,
        "whyZh": "bijpraten = catch up（叙旧/同步近况），荷兰职场非常常用，一般氛围轻松，无需过度紧张。"
      },
      {
        "kind": "culture",
        "promptZh": "你问荷兰同事一个细节，对方笑着说「Ik kom er nog op terug」，你该怎么理解？",
        "options": [
          "对方委婉拒绝了你的请求，别再问了",
          "对方先记下了，查清楚或确认后会再回复你",
          "对方要你立刻把文件退回重写"
        ],
        "answer": 1,
        "whyZh": "erop terugkomen = 稍后回复/跟进。荷兰人沟通偏直接，说这句话就是字面意思“我回头给你答复”，不是敷衍拒绝。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Hij viel meteen met de deur in huis tijdens de vergadering.",
        "promptZh": "同事评价某人开会时用了这句荷兰成语，意思是他？",
        "options": [
          "迟到推门太用力差点撞坏会议室门",
          "在会上把家里私事全都抖了出来",
          "完全不寒暄，一上来就开门见山直奔核心"
        ],
        "answer": 2,
        "whyZh": "met de deur in huis vallen（连门带人跌进屋里）= 开门见山、毫不铺垫直奔主题，非常贴合荷兰人的直爽风格。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "劳动合同条款",
        "signText": "Proeftijd: 1 maand (contract van 12 maanden)",
        "promptZh": "按荷兰劳动法，如果你签的是一份「正好 6 个月」的短期工作合同，雇主最多可以设多久试用期（Proeftijd）？",
        "options": [
          "最多 1 个月试用期",
          "0 天——6 个月及以下的合同依法不得设立试用期",
          "最多 2 个月试用期"
        ],
        "answer": 1,
        "whyZh": "荷兰《民法典》规定：合同期 ≤ 6 个月严禁设试用期；> 6 个月且 < 2 年最多设 1 个月；≥ 2 年或永久合同最多设 2 个月。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰职场与社会常被提到的「Poldermodel（圩田模式）」，核心指哪种决策文化？",
        "options": [
          "各方平等坐下来充分协商、寻求共识（即使开会更久）",
          "老板一人拍板、下属绝对服从的高效执行文化",
          "遇到分歧直接抓阄或匿名投票决定"
        ],
        "answer": 0,
        "whyZh": "源于荷兰中世纪众人合力筑堤排水的历史：哪怕老板地位高，也习惯听取团队甚至实习生意见并达成共识。"
      }
    ]
  },
  "p03": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Let op, deze fietsenstalling sluit om middernacht.",
        "promptZh": "把车停进室内车库时广播响起这句，是在提醒你？",
        "options": [
          "这间自行车停放库半夜 12 点准时关门",
          "过午夜后每小时加收 5 欧停车费",
          "车库今天临时维修全天关闭"
        ],
        "answer": 0,
        "whyZh": "fietsenstalling = 自行车停放库，middernacht = 午夜 00:00。如果半夜回来取车，记得提前确认车库是否 24 小时开放。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "步行街标识",
        "signText": "Afstappen a.u.b.",
        "promptZh": "骑车进入老城商业步行街或火车站通道看到这块牌子，应该？",
        "options": [
          "把车就地锁在路边栏杆上离开",
          "靠右减速慢骑即可通过",
          "下车推行，不要骑在车座上穿梭人群"
        ],
        "answer": 2,
        "whyZh": "afstappen = 下车（骑行中下车步行推行），a.u.b. = alstublieft（请）。很多商业街白天巡警抓骑行非常严。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰天黑后骑自行车，如果前灯亮着但「红色尾灯没亮」，遇到警察临检会怎样？",
        "options": [
          "只要前灯亮就不会罚款，口头提醒而已",
          "照样吃罚单（约 €70 + 行政费），前后灯必须同时亮且固定在车身或衣包上",
          "只有骑电动自行车才会查尾灯"
        ],
        "answer": 1,
        "whyZh": "荷兰交规要求夜间或能见度低时，自行车前白/黄灯与后红灯必须同时常亮（不可闪烁），缺一个就被罚约 €70+。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Geen zorgen, dat komt heus wel op zijn pootjes terecht.",
        "promptZh": "你担心新工作或搬家出岔子，荷兰老友安慰你说这句，字面像猫落地，实际意思是？",
        "options": [
          "别担心，你得先站稳脚跟再签字",
          "别担心，最后肯定会稳稳妥妥解决好的",
          "别担心，这事儿反正没人会管"
        ],
        "answer": 1,
        "whyZh": "op zijn pootjes terechtkomen（像猫一样四脚稳稳着地）= 最终逢凶化吉、顺理成章步入正轨。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "荷兰交通路牌",
        "signText": "Woonerf（蓝底白屋、行人、汽车牌）",
        "promptZh": "开车或骑电动滑板车驶入标有「Woonerf（住宅生活区）」的路段，法定最高限速是多少？",
        "options": [
          "15 km/h（行人可使用整条路面且享有优先权）",
          "30 km/h",
          "50 km/h，只需礼让儿童"
        ],
        "answer": 0,
        "whyZh": "Woonerf（或简写 Erf）是荷兰首创的“人车共存社区”，行人与嬉戏儿童拥有全路权，机动车法定限速仅 15 km/h。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰没有任何红绿灯、也无让行标志（haaientanden）的普通十字路口，你骑自行车直行，右侧驶来另一辆自行车或汽车，谁先走？",
        "options": [
          "直行车辆永远优先，你直接骑过去",
          "机动车永远要让自行车先过",
          "右侧来车享有优先权（Rechts heeft voorrang），你必须减速让行"
        ],
        "answer": 2,
        "whyZh": "荷兰铁律「Rechts heeft voorrang（右方优先）」适用于所有车辆（含自行车）！在无标志等权路口，切记看右边并主动让行。"
      }
    ]
  },
  "p04": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Mag ik het geld ook via een betaalverzoek overmaken?",
        "promptZh": "买二手物品或和朋友聚餐结账时听到这句，对方在问？",
        "options": [
          "能不能发一个收款链接（如 Tikkie）给我转账",
          "能不能分两期慢慢把钱转给你",
          "能不能刷信用卡免手续费"
        ],
        "answer": 0,
        "whyZh": "betaalverzoek = 付款请求/收款链接（各荷兰银行 App 均内置，Tikkie 只是最出名的一款），overmaken = 转账。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "Tikkie 收款链接",
        "signText": "Tikkie: €12,50 voor pizza gisteren — verloopt over 14 dagen",
        "promptZh": "看到链接里写着「verloopt over 14 dagen」，是什么意思？",
        "options": [
          "必须满 14 天后钱才会从你账户扣走",
          "这条收款链接 14 天后自动失效过期",
          "超过 14 天未付会自动加收滞纳金"
        ],
        "answer": 1,
        "whyZh": "verlopen = 过期/失效。Tikkie 链接默认有效期 14 天，过期后需对方重新生成，不会自动收滞纳金。"
      },
      {
        "kind": "culture",
        "promptZh": "和关系不错的荷兰同学喝完咖啡，回家收到他发来一个 €2.80 的 Tikkie 收款链接，这通常说明？",
        "options": [
          "对方对你很有意见，打算绝交",
          "对方手误发错人了，装作没看见就好",
          "非常正常的荷兰 AA 习惯（Going Dutch），金额再小也习惯算清"
        ],
        "answer": 2,
        "whyZh": "荷兰社交强调平等独立，发 €1–€3 的 Tikkie 在本地朋友间司空见惯，爽快点完链接反而让彼此更轻松。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Daar heb ik echt geen kaas van gegeten.",
        "promptZh": "你向荷兰朋友请教税法或修电路，对方摊手笑说这句（字面“没吃过这奶酪”），意思是？",
        "options": [
          "我对乳制品过敏，不吃奶酪",
          "我对这个领域一窍不通、完全是门外汉",
          "这事儿太简单了，闭着眼睛都能搞定"
        ],
        "answer": 1,
        "whyZh": "ergens geen kaas van gegeten hebben 是荷兰最经典的日常成语之一，用来幽默地表示“我对这事完全不懂/零经验”。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "催款通知函",
        "signText": "Aanmaning: betaal binnen 14 dagen om incassokosten te voorkomen",
        "promptZh": "不小心漏交一笔网费收到写着「14-dagenbrief / Aanmaning」的催缴函，按荷兰法律你在 14 天内还清原账单会怎样？",
        "options": [
          "已经自动进入黑名单无法挽回",
          "仍需按天补交 15% 滞纳金",
          "无需支付任何额外催收罚金（Incassokosten），只付原账单即可"
        ],
        "answer": 2,
        "whyZh": "按荷兰《WIK 催收费法》，商家向个人消费者收取催收费前，必须先发一次免费的 14 天宽限催缴函；14 天内付清原款即免罚金。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰朋友家喜得贵子，上门祝贺时主人常端出一盘涂黄油、撒满蓝白或粉白糖粒的脆饼干，这传统点心叫什么？",
        "options": [
          "Beschuit met muisjes（糖粒脆面包干）",
          "Poffertjes（迷你松饼）",
          "Bitterballen（炸肉丸）"
        ],
        "answer": 0,
        "whyZh": "Beschuit met muisjes 是荷兰新生儿必备传统！蓝白糖粒代表男宝，粉白代表女宝，甚至会在公司茶水间请同事分享喜讯。"
      }
    ]
  },
  "p05": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Wilt u contactloos betalen of met uw pincode?",
        "promptZh": "在小店结账听到店员问这句话，意思是问你？",
        "options": [
          "想现在付清还是记在账上",
          "想刷借记卡还是刷信用卡",
          "想手机/卡片感应碰一下付，还是插卡输密码"
        ],
        "answer": 2,
        "whyZh": "contactloos = 非接触感应支付（拍卡或 Apple/Google Pay），pincode = 银行卡密码。超过一定累计额度系统会偶尔要求输密码。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "收银台告示",
        "signText": "Geen contant geld — Alleen pin of creditcard",
        "promptZh": "看到咖啡馆柜台贴着这条提示，以下哪种支付方式会被拒收？",
        "options": [
          "欧元纸币与硬币现金",
          "荷兰本土借记卡",
          "手机里的 Apple Pay / Google Pay"
        ],
        "answer": 0,
        "whyZh": "contant geld = 现金。荷兰越来越多咖啡馆、面包房甚至市政窗口彻底无现金化，只认刷卡或手机碰一碰。"
      },
      {
        "kind": "culture",
        "promptZh": "过去在荷兰办的 Maestro / V Pay 借记卡常无法直接用来海淘，近两年荷兰各大银行正把它们全面换成什么新卡？",
        "options": [
          "只能存现金的预付交通卡",
          "Debit Mastercard 与 Visa Debit（带 16 位卡号与 CVV，既能本地 pinnen 也能全球网购）",
          "强制绑定年费的透支信用卡"
        ],
        "answer": 1,
        "whyZh": "荷兰自 2023 年起逐步淘汰 Maestro/V Pay，全面换发 Debit Mastercard / Visa Debit，新卡终于像国际借记卡一样通畅网购了！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "We moeten vandaag echt spijkers met koppen slaan.",
        "promptZh": "项目拖了好几周，荷兰主管在早会上说这句（字面“把钉子敲出头”），意思是？",
        "options": [
          "今天要自己动手把展板钉好",
          "今天大家分工去把错误全挑出来",
          "今天必须拍板定案、拿出实质性结果，别再光讨论了"
        ],
        "answer": 2,
        "whyZh": "spijkers met koppen slaan = 拿出果断行动、真正敲定并落实方案，是荷兰开会推动决策时的王牌表达。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "金融信用提示",
        "signText": "Let op: geld lenen kost geld · BKR-registratie vanaf €250",
        "promptZh": "在荷兰签手机套餐时选择“0 欧拿旗舰手机、分 24 个月月供”，若分期总额超过 €250 会触发什么隐藏记录？",
        "options": [
          "只是运营商内部积分，不影响任何银行贷款",
          "会被登记进荷兰信用局 BKR，将来在荷兰买房时可能直接拉低可贷房贷额度",
          "只要按时还款就不会出现在 BKR 记录里"
        ],
        "answer": 1,
        "whyZh": "在荷买房避坑常识！哪怕按时还款，只要背着超过 €250 的手机分期或透支额度（rood staan），BKR 正面登记也会按倍数扣减你的最高房贷额度。"
      },
      {
        "kind": "culture",
        "promptZh": "如果你打算未来一两年在荷兰申请房贷（Hypotheek），下面哪项日常金融设置最容易悄悄把你的最高贷款额拉低几千甚至上万欧？",
        "options": [
          "开通了银行账户透支功能（Rood staan）或合约机分期付款",
          "往活期储蓄账户里定期存钱",
          "每个月用 iDEAL 交水电费"
        ],
        "answer": 0,
        "whyZh": "哪怕你从没透支过，只要银行账上开着 €1000 的透支额度或信用卡分期，BKR 都会视为潜在负债并在算房贷时放大扣减！买房前记得关掉。"
      }
    ]
  },
  "p06": {
    "medium": [
      {
        "kind": "listen",
        "nl": "U kunt morgenochtend om acht uur bellen voor het spreekuur.",
        "promptZh": "下午给家庭医生诊所打电话，助理这样回复你，意思是？",
        "options": [
          "明早 8 点整打电话来抢当天的看诊号",
          "明早 8 点直接去诊所门口排队免预约",
          "明早 8 点医生会主动回拨给你"
        ],
        "answer": 0,
        "whyZh": "spreekuur = 门诊时间。荷兰很多家庭医生诊所每天早上 8:00 放当天的预约名额，晚打半小时往往就约到下周了。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "诊所通知",
        "signText": "Huisarts: Uw labuitslag staat klaar in het patiëntenportaal",
        "promptZh": "抽血化验几天后收到这条短信，应该去哪里看结果？",
        "options": [
          "必须亲自跑一趟医院打印纸质报告",
          "说明化验失败需要重新抽血",
          "登录诊所的患者在线门户（如 Uw Zorg Online / MijnGezondheid.net）查看"
        ],
        "answer": 2,
        "whyZh": "uitslag = 化验/检查结果，patiëntenportaal = 患者在线门户（通常用 DigiD 登录），里面不仅能看化验单还能线上给医生发图文咨询。"
      },
      {
        "kind": "culture",
        "promptZh": "想换一家保费更划算的荷兰医疗保险公司（Zorgverzekering），一年中什么时候能办理切换？",
        "options": [
          "随时提前一个月就能换保险公司",
          "每年 11 月中旬公布新保费起，须在 12 月 31 日前取消旧保单（次年 1 月底前签新保单）",
          "只能在自己生日当月更换"
        ],
        "answer": 1,
        "whyZh": "荷兰医保一年只有年底一次换保窗口（Overstapseizoen）：12 月 31 日前退旧保单（或直接签新保单由新公司自动代退），错过就得再等一年！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ik voel me vandaag niet helemaal lekker in mijn vel.",
        "promptZh": "荷兰同事小声说自己「niet lekker in mijn vel」，意思是？",
        "options": [
          "今天皮肤过敏起红疹了",
          "今天身心状态不太对劲、有点低落或不舒服",
          "今天穿的衣服不合身太紧了"
        ],
        "answer": 1,
        "whyZh": "lekker in je vel zitten（在自己皮肤里待着很舒服）= 身心状态很好；反之就是身心疲惫、状态欠佳，既可指微恙也可指心情低落。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "医保套餐对比",
        "signText": "Basisverzekering + Aanvullende tandartsverzekering",
        "promptZh": "18 岁以上成年人在荷兰去牙医诊所常规洗牙或补蛀牙，基础医疗保险（Basisverzekering）能报销吗？",
        "options": [
          "不报销！成人常规看牙需全额自费或单独加购牙医附加险（Tandartsverzekering）",
          "能报销，只是要扣年度起付额（Eigen risico）",
          "每年免费洗牙两次，补牙才自费"
        ],
        "answer": 0,
        "whyZh": "18 岁以下儿童在荷看牙由基础医保免费包干；但 18 岁以上成人常规牙科完全不在基础险内，如果只需要一年洗一次牙，直接自费往往比买附加险更划算。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰选医保时看到的「Naturapolis」和「Combinatiepolis / Restitutiepolis」主要区别在于？",
        "options": [
          "是否包含在国外旅游的紧急医疗救援",
          "看家庭医生需不需要先排队",
          "能否自由去未与保险公司签约的医院/诊所还能拿到高比例报销"
        ],
        "answer": 2,
        "whyZh": "Naturapolis（签约险）保费便宜，但去没签合同的医院可能只报 65%–75%；自由选择度更高的保单保费更贵。换险前建议先查常去医院是否在合约名单内。"
      }
    ]
  },
  "p07": {
    "medium": [
      {
        "kind": "listen",
        "nl": "De borg krijgt u terug na de eindinspectie van de woning.",
        "promptZh": "退租前房东发来这段语音，意思是？",
        "options": [
          "押金会在退房终检确认房屋无损后退还给你",
          "押金自动抵扣最后一个月房租不用交了",
          "退房前必须先补交一笔清洁押金"
        ],
        "answer": 0,
        "whyZh": "de borg = 租房押金，eindinspectie = 退房终检。按荷兰《良好房东法》，房屋无损时房东须在退租后 14 天内退还押金（如有扣款争议最长 30 天）。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "租房房源说明",
        "signText": "Oplevering: Kaal (kale huur €1.050/mnd)",
        "promptZh": "在 Funda 或 Pararius 看到房源标着「Kaal（毛坯交付）」，搬进去时屋里会是什么状态？",
        "options": [
          "有床有桌子，只差锅碗瓢盆",
          "连地板、窗帘和吊灯都没有，只剩裸水泥地与墙面",
          "铺好了地板和窗帘，但没有家具"
        ],
        "answer": 1,
        "whyZh": "记住荷兰租房三档：Kaal（无地板无灯纯毛坯）、Gestoffeerd（有地板窗帘无家具）、Gemeubileerd（带全套家具）。看房前千万看清！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰签了按月交租的普通租房合同，租客想提前退租搬家，通常需要提前多久书面通知房东（Opzegtermijn）？",
        "options": [
          "提前 7 天发 WhatsApp 就行",
          "必须提前 6 个月通知否则没收全部押金",
          "至少提前 1 个完整交租周期（通常是整 1 个自然月，如想 6 月底退须在 5 月底前通知）"
        ],
        "answer": 2,
        "whyZh": "Opzegtermijn 依法与交租周期一致（按月交租即为 1 个日历月），且须在每月 1 号之前书面送达，晚一天可能要多付一整月房租！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Dat huis is echt een buitenkansje voor die prijs!",
        "promptZh": "朋友看完你发去的房源链接惊呼这句，说明这套房子？",
        "options": [
          "位置太偏僻都在郊区外面了",
          "这个价格能拿下简直是千载难逢的好机会",
          "看起来像假房源骗局，千万别去"
        ],
        "answer": 1,
        "whyZh": "een buitenkansje = 难得的捡漏机会、天上掉馅饼的好事，在荷兰找房或逛二手市场时特别爱用。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "租客维权工具",
        "signText": "Huurcommissie · WWS-puntentelling (Wet betaalbare huur)",
        "promptZh": "如果在荷兰租到一套普通公寓，但怀疑房东收的裸租（Kale huur）远超法定积分上限，应该找哪个官方机构测算裁定降租？",
        "options": [
          "只能自己辞租搬走，荷兰租房价格完全自由市场化",
          "去警察局报案要求冻结房东账户",
          "向荷兰租金委员会（Huurcommissie）申请 WWS 积分核定，裁定结果具法律约束力"
        ],
        "answer": 2,
        "whyZh": "2024 年 7 月起荷兰《可负担租金法》已把中端房源也纳入 WWS 强制积分上限！入住前 6 个月内（或部分情形随时）均可上 huurcommissie.nl 自测并申诉降租。"
      },
      {
        "kind": "culture",
        "promptZh": "2024 年 7 月荷兰《固定租约法（Wet vaste huurcontracten）》生效后，普通私人房东出租住房的新标准原则是什么？",
        "options": [
          "原则上默认为不设期限的长期合同（Onbepaalde tijd），不再允许随意只签 2 年临时合同赶人",
          "所有新租约统一只能签 1 年",
          "房东可以随时提前 1 个月无理由收回房子"
        ],
        "answer": 0,
        "whyZh": "荷兰租客保护极强！除学生等法定少数例外群体外，自 2024 年 7 月起普通新签租房合同默认为无限期合同，房东不能到期随意涨价赶人。"
      }
    ]
  },
  "p08": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Uw pakketje past niet door de brievenbus en ligt bij het afhaalpunt.",
        "promptZh": "听完这条快递语音提醒，你接下来应该去哪里取包裹？",
        "options": [
          "去自家门口信箱里直接拿",
          "等快递员明天再免费上门一次",
          "去附近的快递自提点（Afhaalpunt，常在超市或书店里）凭身份证取件"
        ],
        "answer": 2,
        "whyZh": "brievenbus = 信箱投递口，afhaalpunt = 自提点（PostNL/DHL 常设在 Primera、Bruna、AH 或 Primera 便利店柜台）。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "PostNL 物流提醒",
        "signText": "Bezorger onderweg — verwacht tijdvak 14:00 - 16:30",
        "promptZh": "短信里的「tijdvak」指的是？",
        "options": [
          "预计上门派送的时间段窗口",
          "快递柜的取件密码编号",
          "包裹的重量与体积规格"
        ],
        "answer": 0,
        "whyZh": "tijdvak = 时间段/时间窗口。装一个 PostNL 或 DHL App 绑定地址，包裹还没到就能提前改寄到自提点或邻居家。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰正规电商网站（如 Bol.com、Coolblue）网购商品，欧盟与荷兰法律保障消费者的无理由退货冷静期（Bedenktijd）至少是多少天？",
        "options": [
          "7 天",
          "14 天（从收到货次日起算，不少大平台还会自愿给到 30 天）",
          "3 天，且拆开快递盒就不能退"
        ],
        "answer": 1,
        "whyZh": "按欧盟远程购物法规，网购享有至少 14 天 Bedenktijd（冷静期），拆箱试穿/检验外观不影响退货权（卫生密封与定制品除外）。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ik zie door de bomen het bos niet meer.",
        "promptZh": "选能源公司或看医保条款看到头大时，荷兰人常脱口而出这句，意思是？",
        "options": [
          "荷兰公园里的树太多挡住视线了",
          "我根本找不到通往郊外的路",
          "选项和信息太繁杂，彻底看晕理不清头绪了"
        ],
        "answer": 2,
        "whyZh": "door de bomen het bos niet meer zien（只见树木不见森林）= 细节太多看花眼、不知道该怎么选了。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "合约续期规则",
        "signText": "Stilzwijgende verlenging na jaar 1: maandelijks opzegbaar",
        "promptZh": "办了一年期的荷兰健身房或手机卡套餐，满一年忘取消被自动续约了，按荷兰法律你现在必须再熬一年才能退吗？",
        "options": [
          "是的，自动续约默认再锁定 12 个月",
          "不需要！首年期满自动续期后，消费者有权随时提前 1 个月解约（Wet Van Dam）",
          "只能付 50% 违约金才能提前退"
        ],
        "answer": 1,
        "whyZh": "荷兰超实用的《Van Dam 消费者保护法》规定：手机、宽带、健身房等个人订阅首年期满后不可自动再锁死一整年，随时可提前 1 个月取消！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰花 €600 买了一台新笔记本电脑，厂商标明「1 年保修」，但用到第 18 个月正常使用下主板突然烧了，按荷兰消费者法你能找商家免费修吗？",
        "options": [
          "可以维权！荷兰实行「合理使用寿命法定质保（Wettelijke garantie）」，耐用电器远不止 1 年",
          "不能，过了一年厂商保修只能自认倒霉",
          "必须提前买过延保套餐才行"
        ],
        "answer": 0,
        "whyZh": "荷兰法律没有“固定 1 年/2 年一刀切”的硬上限，而是按商品合理预期寿命（Conformiteit）保护消费者，找卖家（不是厂商）依法主张免费维修或换新！"
      }
    ]
  },
  "p09": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Deze trein rijdt niet verder dan Rotterdam Centraal.",
        "promptZh": "火车上列车长突然广播了这句，要去阿姆斯特丹的你应该？",
        "options": [
          "准备在鹿特丹中央站下车换乘其他列车",
          "安心坐着不动，这趟车只是稍微晚点",
          "现在立刻在下一站下车改坐大巴"
        ],
        "answer": 0,
        "whyZh": "rijdt niet verder dan... = 终点只开到……为止。听到广播里出现自己路线中的站点 + niet verder，立刻打开 NS App 查换乘站台。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "车站换乘提醒",
        "signText": "Let op: uitchecken bij overstap naar een andere vervoerder",
        "promptZh": "坐完 NS 火车转乘 Arriva、Blauwnet 地方火车，或者换乘地铁/电车时，刷卡规则是？",
        "options": [
          "一路坐到底最后下车刷一次就行",
          "只有换公交车才需要重新刷卡",
          "每换一家不同交通运营公司，都必须先刷出前一家再刷入下一家"
        ],
        "answer": 2,
        "whyZh": "荷兰铁路不全是 NS 一家运营！转 Arriva/Keolis/Connexxion 或地铁电车时，换乘站台上都有不同颜色刷卡柱，务必先 uitchecken 再 inchecken。"
      },
      {
        "kind": "culture",
        "promptZh": "坐荷兰公交车或电车下车太匆忙忘了刷卡出站（uitchecken），系统会按多少预扣金（Instaptarief）扣费？能不能要回来？",
        "options": [
          "公交扣 €20 且绝对不退",
          "公交/电车扣 €4（火车扣 €20）；且可在 3 天后上 uitcheckgemist.nl 申请退回多扣差价",
          "不刷出就默认本次免费"
        ],
        "answer": 1,
        "whyZh": "救命网站记牢：uitcheckgemist.nl！无论用 OV 卡还是银行卡 OVpay 忘了刷出，每年有数次机会在线补登记下车点、自动退还多扣金额。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Laten we het zekere voor het onzekere nemen.",
        "promptZh": "出发去机场前朋友提议早坐一班火车并说了这句，意思是？",
        "options": [
          "咱们随便挑一班最便宜的坐吧",
          "稳妥起见，宁可保险一点以防万一",
          "别想那么多了，随机应变就好"
        ],
        "answer": 1,
        "whyZh": "het zekere voor het onzekere nemen = 宁可求稳不冒风险、以防万一，出国赶飞机或签合同前超常听到。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "环保交通牌",
        "signText": "Milieuzone — alleen toegang voor schonere dieselauto’s",
        "promptZh": "自驾租车或开二手老柴油车进入阿姆斯特丹、海牙、鹿特丹等市中心看到「Milieuzone」标牌，不合规车辆硬闯会怎样？",
        "options": [
          "由路边摄像头自动扫描车牌识别排放等级，不达标直接邮寄 €120 左右罚单",
          "只在工作日早高峰限行，周末随便开",
          "路边交警拦下劝返不罚款"
        ],
        "answer": 0,
        "whyZh": "荷兰主要大城市均设 Milieuzone（低排放区，2025 起更针对商用车升级 Zero-emissie 零排放区），全自动抓拍车牌，买老柴油车前务必上 milieuzones.nl 查车牌。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰坐 NS 国内火车遇到严重晚点，晚点满多少分钟就可以在线申请退还至少 50% 单程票价（Geld terug bij vertraging）？",
        "options": [
          "满 15 分钟退 50%",
          "必须满 2 小时才赔代金券",
          "满 30 分钟退 50%，满 60 分钟退 100%（含月票/订阅卡也可按比例退！）"
        ],
        "answer": 2,
        "whyZh": "千万别白白忍气吞声！NS 国内列车（Intercity Direct 甚至 15 分钟起退！）晚点 ≥ 30 分钟即可在 Mijn NS 或表单申请退 50%，≥ 60 分钟全额退 100%！"
      }
    ]
  },
  "p10": {
    "medium": [
      {
        "kind": "listen",
        "nl": "U moet de aangifte vóór één mei indienen.",
        "promptZh": "税务局语音提醒或 HR 邮件里提到这句，是在催你什么事？",
        "options": [
          "5 月 1 日之前必须提交年度个人所得税申报（Belastingaangifte）",
          "5 月 1 日之前必须去市政厅更新居留卡",
          "5 月 1 日之前必须交完下一年医保费"
        ],
        "answer": 0,
        "whyZh": "aangifte = 申报（报税），indienen = 提交。荷兰每年 3 月 1 日开放报税、5 月 1 日截止，很多兼职/实习生或年中入职者报税反而能退回几百甚至上千欧！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "补贴局提醒",
        "signText": "Toeslagen: Geef een hoger inkomen direct door om terugbetalen te voorkomen",
        "promptZh": "毕业找到全职工作后，如果你之前一直在领医保补贴（Zorgtoeslag）或租房补贴，必须马上做什么？",
        "options": [
          "不用管，税务局发工资那天就会自动帮你停掉",
          "立刻登录 Mijn Toeslagen 调高预估年收入或停领，否则次年会被全额追缴退还",
          "等到年底 12 月一起取消就行"
        ],
        "answer": 1,
        "whyZh": "在荷留学生毕业第一坑！补贴局是按你“当年总收入”年底清算的，找到工作不主动调收入会继续白发好几个月，来年一张蓝色追款单直接要你吐回上千欧！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰做过实习、学生助教或全职工作，每年 1–2 月雇主都会发给你一份「Jaaropgave」，它的核心用途是？",
        "options": [
          "证明你有权免费坐火车",
          "续签下一年租房合同的唯一凭证",
          "年度收入与已代扣税款总表，3 月个人报税/退税时用来核对数据"
        ],
        "answer": 2,
        "whyZh": "Jaaropgave = 年度薪资税单。虽然荷兰报税系统会自动预填大部分数据，但务必拿每个雇主的 Jaaropgave 逐项核对，避免漏退税！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ik baal er echt als een stekker van.",
        "promptZh": "朋友错过抢房或球赛输球后气呼呼说这句（字面“像插头一样懊恼”），意思是？",
        "options": [
          "我手机没电了到处找插座",
          "我真是气死了、懊恼透顶了",
          "我突然来电想到绝妙主意了"
        ],
        "answer": 1,
        "whyZh": "balen als een stekker 是荷兰年轻人日常挂嘴边的地道口语，表示“真倒霉、郁闷透了、气死我了”。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "地方税单提示",
        "signText": "Gemeentelijke belastingen: Kwijtschelding mogelijk bij laag inkomen",
        "promptZh": "年初收到市政垃圾税与水务税（Afvalstoffenheffing & Waterschapsbelasting）账单共三四百欧，无收入穷学生该怎么办？",
        "options": [
          "只要住在荷兰无论穷富都一分不能少交",
          "拖着不交满半年会自动作废",
          "如果收入与银行存款低于当地标准，可在线提交「Kwijtschelding」申请全额或部分免税"
        ],
        "answer": 2,
        "whyZh": "省钱干货！Kwijtschelding = 税费减免/豁免。很多城市允许低收入且存款不超线的在校生申请免交当年垃圾税与水务税，记得在缴费期限前在线提交！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰工作跳槽或毕业首年只工作了半年（比如 7 月才入职），为什么次年 3 月报税时经常能拿到一笔意外的退税？",
        "options": [
          "雇主每月按“全年都是这个高月薪”预扣了较高档个税，实际年总收入落入低税档，报税即退回多扣差额",
          "荷兰政府给新员工发固定 €500 迎新红包",
          "外籍员工第一年免交全部个人所得税"
        ],
        "answer": 0,
        "whyZh": "这就是荷兰的「Middelings / 多扣退税」红利！年内只干了几个月的人，实际全年收入远低于月薪 × 12，主动报税经常退回几百到两千多欧！"
      }
    ]
  },
  "p11": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Reizigers richting Utrecht moeten overstappen op spoor vier.",
        "promptZh": "在火车站台听到这段广播，如果你要去乌得勒支（Utrecht），应该？",
        "options": [
          "说明去乌得勒支的列车延误 4 分钟",
          "在 4 号车厢安静等待发车",
          "去 4 号站台换乘下一趟列车"
        ],
        "answer": 2,
        "whyZh": "reizigers = 乘客，richting = 开往……方向，overstappen = 换乘，spoor = 站台铁轨号。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "站台电子屏",
        "signText": "Spoorwijziging: vertrekt nu van spoor 7b",
        "promptZh": "屏幕闪出「Spoorwijziging」且标着「7b」，你需要特别注意什么？",
        "options": [
          "发车站台临时变更了，要赶去 7 号站台的 b 段（后半段）上车",
          "列车取消了，改坐 7 路公交",
          "只能持二等座车票上车"
        ],
        "answer": 0,
        "whyZh": "spoorwijziging = 站台变更（NS 常临时换台！）；而 a / b 段区分同一站台的前后半截，千万别在 7a 傻等结果车在 7b 开了。"
      },
      {
        "kind": "culture",
        "promptZh": "为什么荷兰一些大车站（如 Utrecht Centraal、Rotterdam）会把同一条铁轨标成「5a」和「5b」？",
        "options": [
          "5a 给一等座、5b 给二等座",
          "这条长站台前后会同时停两列开往不同方向的火车，必须走到对应字母区上车",
          "5a 是老车厢、5b 是新双层列车"
        ],
        "answer": 1,
        "whyZh": "上错前后段是荷兰火车最经典乌龙！有时两列火车在站台上头尾相接、开往完全相反的城市，务必抬头看站台吊牌的 a/b 标识。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Dat ging maar net op het nippertje goed!",
        "promptZh": "你在车门关闭前一秒冲上火车，对面荷兰大叔笑着冲你说这句，意思是？",
        "options": [
          "这趟车肯定要晚点了",
          "你跑太慢了下次早点出门",
          "真是千钧一发、险些就没赶上！"
        ],
        "answer": 2,
        "whyZh": "op het nippertje = 差一点点、千钧一发、压哨险胜，非常适合形容压线赶上火车或卡点提交论文！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "NS 夜间专线",
        "signText": "Nachtnet: elk uur een trein (Amsterdam – Schiphol – Leiden – Den Haag – Delft – Rotterdam – Utrecht)",
        "promptZh": "凌晨 2 点半在阿姆斯特丹看完演唱会或落地史基浦机场，还能坐火车回代尔夫特或鹿特丹吗？",
        "options": [
          "不能，全荷兰火车凌晨 1 点到 5 点全面停运",
          "可以！兰斯塔德（Randstad）环线有 Nachtnet 夜间火车，通宵每小时一班",
          "只有周五和周六晚上才有夜班火车"
        ],
        "answer": 1,
        "whyZh": "兰斯塔德核心城市群（阿姆–机场–莱顿–海牙–代尔夫特–鹿特丹–乌得勒支）全年每晚都有 Nachtnet 通宵火车，票价和普通二等座完全一样！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰坐普通 NS 火车从阿姆斯特丹到鹿特丹，如果你登上了标着「Intercity Direct（高速直达）」的列车，刷普通 OV 卡直接坐会怎样？",
        "options": [
          "需要在站台红色「Toeslagzuil」柱子额外刷一次附加费（约 €2.90），否则查票会被罚高额补票费",
          "完全免费升级，不用多花钱",
          "必须提前一个月买指定座位号"
        ],
        "answer": 0,
        "whyZh": "史基浦–鹿特丹段高速线坐 Intercity Direct 必须交 Toeslag（附加费）！站台上有醒目的红色刷卡柱，上车前嘀一下即可（持部分全包卡除外）。"
      }
    ]
  },
  "p12": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Deze medicijnen moet u twee keer per dag tijdens het eten innemen.",
        "promptZh": "药房药剂师发药时交代了这句，说明这个药应该怎么吃？",
        "options": [
          "每天两次，随餐服用",
          "每天两次，必须空腹服用",
          "每两天吃一次，睡前服用"
        ],
        "answer": 0,
        "whyZh": "tijdens het eten = 吃饭期间（随餐），innemen = 服药。空腹则是 op een lege maag。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "药品包装标识",
        "signText": "U.R. — Uitsluitend op recept",
        "promptZh": "看到荷兰药盒上印着「U.R.」字样，代表这类药品？",
        "options": [
          "纯天然草本补充剂，超市随便买",
          "儿童专用低剂量版本",
          "严格处方药，必须有荷兰医生开具处方才能在 Apotheek 购买"
        ],
        "answer": 2,
        "whyZh": "荷兰药品分三类：AV（超市日化均可买）、UAD（仅 Kruidvat/Etos 等认证药妆店可买）、UR（Uitsluitend op recept，严控处方药）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰发低烧、头痛或流鼻涕，想买一盒基础退烧止痛药（Paracetamol）或润喉糖，需要找家庭医生开处方吗？",
        "options": [
          "需要，所有药都必须医生开单",
          "不需要，Kruidvat / Etos 甚至 AH 超市货架上就能花 €1–€2 随便买",
          "只能去医院急诊药房排队买"
        ],
        "answer": 1,
        "whyZh": "在荷兰家庭医生爱让你“回家吃 Paracetamol 观察几天”，这种基础非处方药（Zelfzorgmedicijnen）超市和 Kruidvat 到处都是，家里常备一盒很省心。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Dat moet je wel met een korreltje zout nemen, hoor.",
        "promptZh": "听完八卦或夸张传言，荷兰同事笑着补了这句（字面“配一小粒盐吃”），意思是？",
        "options": [
          "这道菜太淡了你得加点盐",
          "听听就好，别全当真、打点折扣理解",
          "这消息百分之百保真绝对可靠"
        ],
        "answer": 1,
        "whyZh": "iets met een korreltje zout nemen（对应英文 take with a grain of salt）= 听听就行、别太当真。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "官方登记通知",
        "signText": "Donorregister: Geen bezwaar tegen orgaandonatie",
        "promptZh": "年满 18 岁并在荷兰市政厅注册的居民，收到「Donorregister（器官捐献登记）」信件后如果一直不回复，系统会怎么登记？",
        "options": [
          "默认登记为「Geen bezwaar（无异议捐献）」，但随时可用 DigiD 登录改选",
          "默认视为“拒绝捐献”",
          "会收到 €100 行政罚款"
        ],
        "answer": 0,
        "whyZh": "荷兰自 2020 年起实施「积极捐献登记法（ADR）」：提醒两次仍未填选的居民会自动登记为 Geen bezwaar；无论赞成或反对，上 donorregister.nl 花 1 分钟登记最稳妥。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰通过家庭医生拿了第一盒长期处方药，账单明细里莫名多了一笔约 €14 的「Terhandstellingskosten + Eerste uitgiftegesprek」，这是什么钱？",
        "options": [
          "药房乱收费，直接投诉就能免单",
          "海外保险强制附加税",
          "荷兰药房法定的“配药服务费 + 首次用药指导费”（即便只是收银员递给你一盒药），会先走你的年度 Eigen risico"
        ],
        "answer": 2,
        "whyZh": "在荷看病最让人懵的收费项！药盒本身可能才 €3，但首次开该药药房依法收一笔约 €13–€15 的“首次发药核对指导费”，之后续药才会便宜一半。"
      }
    ]
  },
  "p13": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Heeft u een allergie of dieetwens waar we rekening mee moeten houden?",
        "promptZh": "在荷兰餐厅落座点单时，服务员经常先问这句话，意思是？",
        "options": [
          "您有需要后厨注意的食物过敏或饮食忌口吗",
          "您想先点前菜还是直接上主菜",
          "您今天有没有带会员折扣券"
        ],
        "answer": 0,
        "whyZh": "allergie = 过敏，dieetwens = 饮食偏好（如素食、无麸质、清真等），rekening houden met = 顾及/考虑。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "餐厅门口牌",
        "signText": "Keuken geopend tot 21:00 uur · Borrelen tot 23:00",
        "promptZh": "晚上 21:15 走进这家荷兰小馆子，你还能点什么？",
        "options": [
          "正餐牛排和主菜照常全点",
          "热菜厨房已打烊，但可以点酒水饮料配少量下酒小食（Borrel）",
          "整家店已经清场不接待客人了"
        ],
        "answer": 1,
        "whyZh": "荷兰人晚饭吃得极早（18:00 左右），很多餐厅厨房 20:30–21:00 就关火了，之后只剩 borrelen（小酌配炸肉丸/奶酪块）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰咖啡馆菜单上看到一杯叫「Koffie verkeerd（字面：做错了的咖啡）」的经典饮品，点来其实是什么？",
        "options": [
          "加了辣椒和黑胡椒的怪味咖啡",
          "冰美式加柠檬汁",
          "热牛奶比例占一大半、咖啡偏少的荷兰经典奶咖（近似拿铁）"
        ],
        "answer": 2,
        "whyZh": "因为过去习惯黑咖啡只滴一点奶，做成“一半以上全是热牛奶”就戏称为“搞反了的咖啡（Koffie verkeerd）”，温柔顺口超受欢迎！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Aha, nu komt de aap uit de mouw!",
        "promptZh": "聊到一半终于发现对方真正的意图或隐情，荷兰人笑说这句（字面“猴子从袖子里钻出来了”），意思是？",
        "options": [
          "这家伙动作像猴子一样敏捷",
          "原来如此，真相终于大白/露出狐狸尾巴了！",
          "快把藏在包里的礼物拿出来吧"
        ],
        "answer": 1,
        "whyZh": "nu komt de aap uit de mouw 源于古时魔术师把小猴藏在宽袖里的典故，用来形容“谜底揭晓、真实目的暴露了”。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "荷兰南北文化",
        "signText": "Patat of friet? Boven vs. onder de grote rivieren",
        "promptZh": "荷兰人永不过时的国民辩论“炸薯条到底叫 Patat 还是 Friet”，大致是以什么地理界线区分的？",
        "options": [
          "以首都阿姆斯特丹运河为界",
          "年轻人都叫 Patat，老年人都叫 Friet",
          "以莱茵河与马斯河等「大河（De grote rivieren）」为界：河以北多说 Patat，河以南多说 Friet"
        ],
        "answer": 2,
        "whyZh": "荷兰经典地域梗！在代尔夫特、海牙、阿姆等“大河以北”点 Patat met（带蛋黄酱的薯条）；去埃因霍温、蒂尔堡、马斯特里赫特记得喊 Frietje！"
      },
      {
        "kind": "culture",
        "promptZh": "去荷兰街头薯条店（Snackbar）点一份国民搭配「Patatje Oorlog（字面：战争薯条）」，上面浇的其实是什么酱？",
        "options": [
          "花生沙爹酱（Satésaus）+ 蛋黄酱（Mayonaise）+ 生洋葱碎",
          "超辣红辣椒油加芥末",
          "番茄酱配蒜蓉黄油"
        ],
        "answer": 0,
        "whyZh": "因为花生酱、白蛋黄酱和洋葱碎混在一起乱糟糟像“战场”而得名 Oorlog（战争），却是荷兰人百吃不厌的碳水灵魂！"
      }
    ]
  },
  "p14": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Is de prijs vast of valt er nog over te onderhandelen?",
        "promptZh": "在 Marktplaats 买二手自行车时，买家发来这句话是在问？",
        "options": [
          "车锁和车灯要不要另外加钱",
          "这个价格包不包含送货上门",
          "这是一口价，还是还能稍微砍个价"
        ],
        "answer": 2,
        "whyZh": "vaste prijs = 一口价，onderhandelen = 议价/砍价。在 Marktplaats 上如果标着 Bieden，一般都有小刀空间。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "二手免费送",
        "signText": "Gratis af te halen — 3e verdieping, geen lift",
        "promptZh": "看到一条免费送衣柜或洗衣机的帖子写着这行小字，去之前必须做好什么准备？",
        "options": [
          "东西在荷兰 3 楼（国内 4 楼）且没电梯，需要自己带帮手搬下陡楼梯",
          "卖家会帮忙搬到楼下路边等你",
          "只需给 3 欧电梯使用费"
        ],
        "answer": 0,
        "whyZh": "注意荷兰楼层数！Begane grond = 地面 1 楼，所以 3e verdieping 相当于国内 4 楼，荷兰老房还没电梯楼梯又陡又窄，搬大件千万带朋友！"
      },
      {
        "kind": "culture",
        "promptZh": "刚来荷兰想花十几欧淘齐锅碗瓢盆、台灯、旧书甚至二手冬衣，几乎每个荷兰城市都有哪种超好逛的线下宝藏店？",
        "options": [
          "Slijterij（专卖烈酒铺）",
          "Kringloopwinkel（公益二手循环大卖场）",
          "Drogisterij（日化药妆店）"
        ],
        "answer": 1,
        "whyZh": "Kringloopwinkel 是留学生和本地人的省钱天堂！如 RataPlan、Het Goed，许多还提供便宜的送货上门服务，搬家毕业也能约他们免费上门收旧家具。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ach, voor niets gaat de zon op.",
        "promptZh": "听到某个“零费用超划算”的广告，荷兰朋友冷笑回了这句（字面“只有太阳是免费升起的”），意思是？",
        "options": [
          "早起晒太阳对身体免费又健康",
          "这件事趁天亮赶紧免费办完",
          "天下哪有免费的午餐，背后肯定有隐藏收费或代价"
        ],
        "answer": 2,
        "whyZh": "voor niets gaat de zon op 是最具荷兰务实精神的谚语之一：只有日出不要钱，别信天上掉馅饼。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰买房条款",
        "signText": "Eigendomssituatie: Erfpacht (canon afgekocht t/m 2055)",
        "promptZh": "在阿姆斯特丹或海牙看二手房时，房源写着「Erfpacht」而不是「Eigen grond」，买房前最该搞清什么？",
        "options": [
          "这套房允许自由养宠物",
          "你买的只是地上建筑，土地归市政所有；2055 年买断到期后可能面临高额年地租（Canon）重估",
          "这套房属于政府保护古迹不能装修"
        ],
        "answer": 1,
        "whyZh": "荷兰买房头号专业词！Eigen grond = 土地永久产权；Erfpacht = 土地租赁权。买 Erfpacht 房务必查清是否已永久买断（eeuwigdurend afgekocht）或锁定年地租。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰买房时，房源标价旁边如果写着「€425.000 k.k.（Kosten koper）」，通常意味着买家除了房款外还要额外准备？",
        "options": [
          "约 2% 房产购置税（35 岁以下首次购房满足门槛可免）+ 公证、评估与顾问等过户杂费",
          "不用额外花钱，所有税费全由卖家承担",
          "只需多交 €100 市政改名费"
        ],
        "answer": 0,
        "whyZh": "二手房多标 k.k.（买家付过户费），新房多标 v.o.n.（Vrij op naam，免过户税费）。在荷兰 18–35 岁首次自住购房且房价在法定上限内，可享受一次性的 0% 购置税减免（Startersvrijstelling）！"
      }
    ]
  },
  "p15": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Zal ik het brood voor u in plakjes snijden?",
        "promptZh": "在荷兰面包房买了一整条现烤大面包，店员笑着问这句，意思是？",
        "options": [
          "要不要帮您用切片机把整条面包切好片",
          "要不要在面包里帮您抹上黄油",
          "要不要把面包烤热再装袋"
        ],
        "answer": 0,
        "whyZh": "in plakjes snijden = 切成片（plakje = 一片面包/奶酪）。荷兰面包房和超市面包区基本都免费切片，说 Ja, graag! 就行。"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "集市热卖摊",
        "signText": "Verse stroopwafels — warm uit het ijzer €2,50",
        "promptZh": "逛周六露天集市看到摊位挂着这块牌子，「warm uit het ijzer」形容的是？",
        "options": [
          "含铁元素丰富的无糖燕麦饼",
          "需要回家放微波炉加热的袋装饼干",
          "刚从烤铁板夹出来的现烤热焦糖华夫饼"
        ],
        "answer": 2,
        "whyZh": "超市冷包装的 stroopwafel 和集市上热腾腾刚压出来流心的完全是两种食物！去代尔夫特、豪达或阿姆集市一定要趁热试一块。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰各城市每周一到两次的露天集市（Weekmarkt），如果下午 4 点多快收摊时去逛水果或鲜花摊，常会遇到什么惊喜？",
        "options": [
          "摊主已经涨价收加急费",
          "摊主大声吆喝降价清仓，€2 一大盆草莓或 €5 一大束郁金香随手捡漏",
          "下午 4 点只接待本地退休老人"
        ],
        "answer": 1,
        "whyZh": "生鲜水果和鲜花拉回去不好保存，荷兰集市收摊前半小时（通常 16:00–16:30）简直是性价比天花板！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Maak je geen zorgen, dat is echt een appeltje-eitje voor jou.",
        "promptZh": "考试或面试前荷兰朋友给你打气说了这句（字面“小苹果配鸡蛋”），意思是？",
        "options": [
          "记得带个苹果和鸡蛋垫肚子",
          "对你来说这简直小菜一碟、轻而易举",
          "这道题表面简单其实暗藏玄机"
        ],
        "answer": 1,
        "whyZh": "een appeltje-eitje = 英文 piece of cake，表示“轻而易举、小菜一碟”，超级可爱高频！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "春日隐藏福利",
        "signText": "Boekenweekgeschenk: zondag gratis reizen met de NS",
        "promptZh": "每年春季「荷兰图书周（Boekenweek）」期间，在书店买荷语书满额获赠的官方小册子，在指定周日竟然有什么神仙功能？",
        "options": [
          "直接当火车票刷/给查票员看，全荷兰免费乘坐 NS 二等座一天！",
          "可以免费兑换一杯星巴克咖啡",
          "可以免预约进入国家博物馆"
        ],
        "answer": 0,
        "whyZh": "荷兰最浪漫的文化福利之一！每年图书周买约 €15 荷语书送一本名家短篇赠书，到了图书周最后一个周日，凭这本小书全荷 NS 火车随便免费坐！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰菜市场奶酪摊买豪达奶酪（Goudse kaas），标牌上从「Jong → Belegen → Oud」按顺序排列，主要区别是什么？",
        "options": [
          "按产地远近排列，和口味无关",
          "按脂肪含量高低排列，Oud 是脱脂奶酪",
          "按熟化时间长短排列：Jong 最嫩滑温和，Oud 熟成一年以上、质地硬脆咸香还带晶体颗粒"
        ],
        "answer": 2,
        "whyZh": "想试吃可以直接问摊主 Mag ik een stukje proeven?（我能尝一小块吗？）。喜欢奶香软糯选 Jong belegen，喜欢浓郁咸香结晶选 Oud 或 Overjarig！"
      }
    ]
  },
  "p16": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Wat ga jij doen met Hemelvaart en Pinksteren?",
        "promptZh": "每年五六月同事在茶水间问你这句，是在聊？",
        "options": [
          "耶稣升天节与圣灵降临节两个荷兰法定小长假你有什么安排",
          "夏天去哪片海滩晒太阳",
          "年底圣诞节要不要回国"
        ],
        "answer": 0,
        "whyZh": "Hemelvaartsdag（耶稣升天节，永远在周四，很多荷兰人周五请一天假拼四天长假）和 Pinksteren（圣灵降临节，周一放假）是荷兰春季两大黄金假期！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "国王节现场告示",
        "signText": "Vrijmarkt — plek afzetten verboden vóór 18:00 uur",
        "promptZh": "4 月 26 日傍晚准备去国王节自由跳蚤市场（Vrijmarkt）用胶带占摊位，这块牌子在规定？",
        "options": [
          "必须交 €18 摊位费才能摆摊",
          "18:00 之前禁止提前用粉笔或胶带圈地占摊位",
          "18:00 之后整个跳蚤市场结束散场"
        ],
        "answer": 1,
        "whyZh": "国王节前夕（Koningsnacht）荷兰各城市都会抢黄金摆摊位，很多市政厅会划定最早允许占位的时间（如前一天 18:00 或当日凌晨）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰传统家庭里，哪一天才是大家互送小礼物、拆匿名手工惊喜盒并朗读“押韵吐槽诗（Gedicht）”的主角之夜？",
        "options": [
          "12 月 31 日跨年夜",
          "10 月 31 日万圣节",
          "12 月 5 日的圣尼古拉斯节前夜（Sinterklaas / Pakjesavond）"
        ],
        "answer": 2,
        "whyZh": "12 月 5 日 Pakjesavond 是荷兰最具特色的家庭节日！大家抓阄互做创意纸盒（Surprise）并配一首善意调侃对方的押韵荷语诗；圣诞节反而更偏重安静吃大餐。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Hij praat altijd honderduit over zijn fietsvakantie.",
        "promptZh": "聊起某位酷爱骑行旅行的同事时听到「honderduit praten」，意思是？",
        "options": [
          "他一次骑了一百多公里远",
          "他一聊起这事就滔滔不绝讲个没完",
          "他总是把同一句话重复一百遍"
        ],
        "answer": 1,
        "whyZh": "honderduit praten / vertellen = 兴致勃勃地滔滔不绝、打开话匣子停不下来。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "全国纪念日",
        "signText": "4 mei 20:00 uur — Twee minuten stilte (Dodenherdenking)",
        "promptZh": "每年 5 月 4 日晚上 8 点整在荷兰街头或火车站，如果你听到肃静提示，全荷兰会同时发生什么？",
        "options": [
          "全城放烟花庆祝二战胜利",
          "超市集体打 5 折促销两分钟",
          "全国默哀两分钟悼念战争遇难者，公交车、电车甚至火车都会在 20:00 暂停行驶"
        ],
        "answer": 2,
        "whyZh": "每年 5 月 4 日 20:00 全国两分钟默哀极其庄重：阿姆斯特丹水坝广场、各城广场与公共交通都会静默暂停，务必留意保持安静。"
      },
      {
        "kind": "culture",
        "promptZh": "紧接着 5 月 4 日之后的 5 月 5 日「解放日（Bevrijdingsdag）」，全荷兰上班族每年都自动带薪放假一天吗？",
        "options": [
          "不是！绝大多数行业协议（CAO）仅在每 5 年一次的「Lustrumjaar」（如 2025、2030）才算带薪公休",
          "是的，全荷兰所有企业每年 5 月 5 日都强制放假",
          "只有阿姆斯特丹和鹿特丹放假"
        ],
        "answer": 0,
        "whyZh": "很反直觉的荷兰冷知识！虽然 5 月 5 日全国各地都有免费解放音乐节（Bevrijdingsfestival），但大部分打工人只有逢 5 的年份才法定带薪休假，其余年份正常上班。"
      }
    ]
  },
  "p17": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Het grofvuil wordt alleen op afspraak opgehaald.",
        "promptZh": "搬家前给市政厅打电话咨询扔旧沙发，客服回你这句，意思是？",
        "options": [
          "市政厅不再接收任何旧家具",
          "大件垃圾每天早上直接放楼下就会自动收走",
          "大件垃圾必须提前向市政预约，才会按约定时间上门清运"
        ],
        "answer": 2,
        "whyZh": "grofvuil = 大件生活垃圾，op afspraak = 按预约。乱扔在街头垃圾桶旁极容易被抓拍并收到 €100+ 市政罚单！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰垃圾分类",
        "signText": "GFT — Groente-, Fruit- en Tuinafval",
        "promptZh": "院子或公寓垃圾房里标着「GFT」（通常为绿色桶）的垃圾桶，专门用来扔什么？",
        "options": [
          "果皮菜叶、咖啡渣与枯枝落叶等厨余园艺有机垃圾",
          "玻璃瓶与废旧电池",
          "废旧纸箱和旧报纸"
        ],
        "answer": 0,
        "whyZh": "记住荷兰常见分类缩写：GFT（绿桶，厨余/园艺）、PMD（塑料金属利乐包）、Papier（蓝桶，纸类）、Glas（玻璃瓶）、Restafval（不可回收生活垃圾）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰很多小区路边能看到嵌在地下的大型金属垃圾投口（Ondergrondse container），需要刷「Afvalpas（垃圾卡）」才能掀盖，主要目的是？",
        "options": [
          "只能往里面投旧衣物和鞋子",
          "投放普通生活垃圾（Restafval），防止外人偷倒，且部分城市按开盖次数计入环保垃圾费",
          "刷银行卡买塑料垃圾袋的机器"
        ],
        "answer": 1,
        "whyZh": "搬进新房记得跟房东或前租客要齐 Afvalpas（如果弄丢需在市政官网挂失补办），且投完垃圾切忌把大袋子直接丢在铁桶外地上——绝对会吃罚单！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ach joh, daar kraait geen haan naar.",
        "promptZh": "你纠结 PPT 页码对齐差了一毫米，荷兰同事笑着摆手说这句（字面“没公鸡会为此打鸣”），意思是？",
        "options": [
          "天还没亮别这么早纠结",
          "大家明天一早就会发现并投诉",
          "根本不会有人注意或追究这点小细节的"
        ],
        "answer": 2,
        "whyZh": "daar kraait geen haan naar = 根本没人会在意/追究，用来劝完美主义朋友放轻松超地道！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰买公寓必看",
        "signText": "VvE-bijdrage: €185 per maand (onderhoud & opstalverzekering)",
        "promptZh": "在荷兰买公寓（Appartement）时，每个月除了还房贷还要交给「VvE（Vereniging van Eigenaren）」这笔钱，它是干嘛的？",
        "options": [
          "全额归物业公司老板的纯利润管理费",
          "整栋楼业主共管的物业维护基金，负责屋顶外墙大修、公共保洁与整楼建筑结构保险",
          "市政厅收的房产税"
        ],
        "answer": 1,
        "whyZh": "在荷兰买公寓必查 VvE 财报！如果一个老楼的 VvE 费极低、账上几乎没储备金（slapende VvE），等哪天要换屋顶或外墙，每户会被临时分摊几万欧！"
      },
      {
        "kind": "culture",
        "promptZh": "如果你在荷兰买了套公寓并按月交 VvE，家里阳台的木窗框腐烂或整栋楼屋顶漏雨，通常由谁出钱修？",
        "options": [
          "属于大楼共有结构部分，通常由 VvE 公共维修基金统一安排并承担费用",
          "全部由你自己单独掏钱找工人修",
          "只能向市政厅申请免费翻新"
        ],
        "answer": 0,
        "whyZh": "荷兰公寓的 Splitsingsakte（产权划分契约）把外墙、屋顶、外窗框多划归 VvE 共有，室内地板粉刷才归个人——所以健康活跃的 VvE 对买家太重要了！"
      }
    ]
  },
  "p18": {
    "medium": [
      {
        "kind": "listen",
        "nl": "In het hele centrum geldt betaald parkeren tot elf uur.",
        "promptZh": "开车进老城找车位时听朋友提醒了这句，意思是？",
        "options": [
          "整个市中心收费停车一直持续到晚上 11 点",
          "市中心早上 11 点以后就免费停车了",
          "市中心最多只能连续停 11 分钟"
        ],
        "answer": 0,
        "whyZh": "betaald parkeren = 收费停车。荷兰老城停车费高得惊人（阿姆核心区甚至 €7.50/小时！），而且很多街区晚上 23:00 或午夜前都照常收费，不如把车停在郊区 P+R 换乘。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "蓝色限停区",
        "signText": "Parkeerschijf verplicht — max. 2 uur (ma–za 09:00–18:00)",
        "promptZh": "把车停在路边画着「蓝色实线」的免费车位（Blauwe zone），为什么仍可能收到罚单？",
        "options": [
          "因为周末周六全天禁止停车",
          "因为蓝色车位仅供电动车停放",
          "因为没有在车前挡风玻璃下放蓝色停车计时盘（Parkeerschijf）标明到达时间，或超时超过 2 小时"
        ],
        "answer": 2,
        "whyZh": "Blauwe zone 免费但必须放一张 €2 的蓝色硬纸计时盘（加油站、Action、HEMA 都有卖），把指针拨到刚到达的下一个半点刻度并放在仪表台上！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰开车去阿姆斯特丹、海牙或乌得勒支市中心玩，把车停在城市边缘标着「P+R（Park + Ride）」的大型换乘停车场有什么巨大优势？",
        "options": [
          "P+R 可以顺便免费洗车和充电",
          "把车停在 P+R 再换乘公共交通进城，全天停车费可低至几欧元（省下市中心几十欧停车费！）",
          "P+R 只允许荷兰本地牌照使用"
        ],
        "answer": 1,
        "whyZh": "荷兰自驾进城省钱秘籍！例如阿姆斯特丹 P+R 只要满足乘公交进核心区刷卡条件，24 小时停车可低至 €6–€8（市中心停一天动辄 €60+）！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Op de fiets naar huis, natuurlijk weer tegen de wind in!",
        "promptZh": "荷兰同学推着自行车准备回家时苦笑着吐槽这句，他在自嘲什么荷兰日常魔咒？",
        "options": [
          "自行车链条又在半路掉了",
          "骑车回家永远是逆风/顶风骑！",
          "路上风太大把车吹倒了"
        ],
        "answer": 1,
        "whyZh": "tegen de wind in = 顶风/逆风。在荷兰流传着一条“宇宙定律”：早上出门顶风，晚上往反方向骑回家居然还是顶风！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "驾照换证规则",
        "signText": "Niet-EU rijbewijs: max. 185 dagen geldig na inschrijving",
        "promptZh": "持中国驾照搬来荷兰并在市政厅注册住址后，以下关于在荷开车与换证的说法哪项是正确的？",
        "options": [
          "注册起最多合法开 185 天；只有享受 30% 税务优惠（30%-regeling）者及其同住配偶可直接免考换荷兰驾照，其余须重新考试",
          "只要做好英语公证，在荷兰可以无限期用中国驾照开车",
          "所有持荷兰工作签证的人都能直接免考换荷兰驾照"
        ],
        "answer": 0,
        "whyZh": "在荷开车超重要法规！落地注册市政厅起满 185 天后中国驾照即失效；没拿到 30% ruling 就只能通过 CBR 理论与路考重考荷兰驾照。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰高速公路（Snelweg）白天 06:00–19:00 开车，如果路边没有特别标示更高数字，全国统一的白天最高限速是多少？",
        "options": [
          "130 km/h",
          "80 km/h",
          "100 km/h（为降低氮氧化物排放，白天全荷高速统一限速 100，仅部分路段夜间 19:00–06:00 可开到 120 或 130）"
        ],
        "answer": 2,
        "whyZh": "很多习惯在德国或国内开高速的人一进荷兰就吃超速罚单！荷兰白天高速默认限速 100 km/h，区间测速（Trajectcontrole）极密，连超 5 km/h 都会拍照寄单！"
      }
    ]
  },
  "p19": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Vanaf veertien jaar moet je je altijd kunnen legitimeren.",
        "promptZh": "听到社区安全宣讲或朋友提醒这句，核心意思是什么？",
        "options": [
          "在荷兰年满 14 岁出门就必须随时能出示合法身份证件",
          "满 14 岁才能单独办理银行卡",
          "满 14 岁以后买火车票不再打折"
        ],
        "answer": 0,
        "whyZh": "荷兰实行「Identificatieplicht（携带证件义务）」：年满 14 岁在公共场所遇到警察、市政执法员（BOA）或火车查票员依法要求时，必须能出示实体有效证件。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "市政厅预约提醒",
        "signText": "Gemeente: Neem uw geldige verblijfsvergunning of paspoort mee",
        "promptZh": "这条短信提醒你去市政厅办事时务必带上什么？",
        "options": [
          "租房合同原件与银行流水",
          "在有效期内的居留卡（Verblijfsvergunning）或护照原件",
          "两张刚拍的证件照"
        ],
        "answer": 1,
        "whyZh": "geldig = 有效的，verblijfsvergunning = 居留许可卡。在荷兰日常出门带居留卡或荷兰驾照最轻便安全，护照放家里防丢。"
      },
      {
        "kind": "culture",
        "promptZh": "出门买菜或坐火车忘记带钱包，只带了手机里高清拍摄的「居留卡正反面照片」，遇到执法人员或银行柜台查验时算有效证件吗？",
        "options": [
          "算有效，照片清晰可扫条码即可",
          "坐火车有效，只有去警察局才无效",
          "不算！荷兰法律只认实体原件（居留卡、荷兰驾照、欧盟身份证或护照），手机照片一律无效"
        ],
        "answer": 2,
        "whyZh": "别踩这个坑！手机照片或复印件在荷兰均不具备法定身份证明效力，忘带实体原件被查到可能被处约 €110 罚款。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Kom op, zullen we gewoon een gokje wagen?",
        "promptZh": "面对一个不确定能不能成功的小机会，朋友笑着鼓动你说这句，意思是？",
        "options": [
          "走吧，咱们去赌场玩两把",
          "来吧，要不要试一把、碰碰运气看？",
          "咱们打个赌看谁先猜中"
        ],
        "answer": 1,
        "whyZh": "een gokje wagen = 碰碰运气、大胆试一试（不一定是真赌博，常指申个梦想岗位、投个热门房源或抢个候补票）。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "荷兰司法部邮件",
        "signText": "Justis: Aanvraag Verklaring Omtrent het Gedrag (VOG) klaar om in te vullen",
        "promptZh": "入职新公司、学校助教或做社区志愿者时收到这封邮件，让你办理的「VOG」是什么？",
        "options": [
          "工作签证续签申请表",
          "公司内部入职体检预约单",
          "由荷兰司法部 Justis 针对该岗位风险定向审查签发的「良好行为/无犯罪证明」"
        ],
        "answer": 2,
        "whyZh": "VOG 并非泛泛的“通用无犯罪证明”，而是由雇主先在线勾选岗位风险维度（如接触财务、数据或未成年人），你再用 DigiD 确认缴费（约 €34），入职后通常可找雇主报销。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰街头看到制服胸口印着「BOA（Handhaving）」的执法人员（非普通警察），他们有没有权力对乱扔垃圾、步行街骑车或逃票开具正式罚单？",
        "options": [
          "有！BOA 是荷兰市政特种执法官，有权查验身份证件并开具具有同等法律效力的正式罚单",
          "没有，他们只是物业保安只能口头劝导",
          "只能给机动车开停车罚单，管不了骑车和行人"
        ],
        "answer": 0,
        "whyZh": "千万别把穿蓝黄反光背心的 Handhaving / BOA 当成普通保安！他们受市政授权专管市容、步行街骑车、宠物牵绳、公园禁酒与违停，查得往往比警察还勤。"
      }
    ]
  },
  "p20": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Dit product is volledig plantaardig en lactosevrij.",
        "promptZh": "超市试吃员向你介绍一款新甜点时说了这句，它适合哪类人群？",
        "options": [
          "无麸质且高蛋白肉类制品",
          "纯有机鲜奶制作且不含糖",
          "纯植物基（素食友好）且不含乳糖，乳糖不耐受人群也能放心吃"
        ],
        "answer": 2,
        "whyZh": "plantaardig = 植物基的（荷兰超市素食/燕麦奶品类极全），lactosevrij = 无乳糖。无麸质则是 glutenvrij。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "超市营养标",
        "signText": "Nutri-Score: A (groen) vs. E (rood)",
        "promptZh": "荷兰超市包装正面普及的彩色字母「Nutri-Score A–E」，正确解读方式是？",
        "options": [
          "在「同一食品品类内部」对比营养均衡度：A 最健康均衡，E 往往高糖高盐或高饱和脂肪",
          "A 代表本地产、E 代表海外进口",
          "代表商品新鲜度，每天降一级"
        ],
        "answer": 0,
        "whyZh": "记住它是“同品类横向对比”：比如冷冻披萨里的 A 只是比同类披萨更健康，并不等于比苹果还健康，用来对比两款麦片或酸奶超实用！"
      },
      {
        "kind": "culture",
        "promptZh": "刚来荷兰去超市冷柜买鲜牛奶，看着货架上长得很像的「Halfvolle melk」和「Karnemelk」，如果不小心买错后者，喝第一口会发生什么？",
        "options": [
          "甜到发腻像炼乳",
          "一股酸爽发酵味——Karnemelk 是荷兰人超爱的酸味脱脂酪乳，不是普通纯牛奶！",
          "其实两者味道一模一样，只是品牌不同"
        ],
        "answer": 1,
        "whyZh": "几乎每个留荷新人都踩过的“牛奶盲盒”！买普通鲜奶认准 Volle（全脂）、Halfvolle（半脱脂）或 Magere（脱脂）melk；而 Karnemelk 是发酵酸酪乳，Vla 是布丁状奶昔！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Voor jou is dat toch een fluitje van een cent?",
        "promptZh": "朋友夸你装宜家书桌或写代码很快时用了这句（字面“一分钱的小哨子”），意思是？",
        "options": [
          "这东西便宜得才值一分钱",
          "干完这活你只赚了一分钱太亏了",
          "对你来说这根本小事一桩、毫不费力吧"
        ],
        "answer": 2,
        "whyZh": "een fluitje van een cent = 轻而易举、小菜一碟（和 appeltje-eitje 是荷兰人最爱用的双胞胎表达）。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "肉蛋认证标志",
        "signText": "Keurmerk: Beter Leven ★★★ (3 sterren)",
        "promptZh": "在荷兰超市买鸡蛋、鸡肉或猪肉，包装上醒目的「Beter Leven（1 到 3 颗星）」标志代表什么？",
        "options": [
          "米其林厨师评选的口感美味星级",
          "荷兰动物保护协会评定的「动物饲养福利等级」：星级越高，饲养空间越大、越接近散养有机",
          "保质期长短，3 星可保存三周"
        ],
        "answer": 1,
        "whyZh": "Beter Leven 由荷兰动物保护协会（Dierenbescherming）评定：1 星为改良室内饲养，2 星带室外活动场，3 星对应高标准有机散养。"
      },
      {
        "kind": "culture",
        "promptZh": "荷兰超市蔬菜区常能买到成袋切好的「Stamppot」配菜包，什么是荷兰最具代表性的冬季家常主食 Stamppot？",
        "options": [
          "把土豆泥与羽衣甘蓝（Boerenkool）、胡萝卜洋葱（Hutspot）或酸菜捣在一起，配一根烟熏香肠（Rookworst）和肉汁",
          "用奶酪和白葡萄酒煮成的火锅",
          "油炸咸鱼配柠檬米饭"
        ],
        "answer": 0,
        "whyZh": "冬夜狂风大雨骑车回家，来一盘热乎乎的 Boerenkool stamppot 配 HEMA 烟熏香肠，就是最纯粹的荷兰家常温暖！"
      }
    ]
  },
  "p21": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Vergeet je regenpak niet, er trekt straks een flinke bui over.",
        "promptZh": "出门前室友冲你喊了这句，意思是？",
        "options": [
          "别忘了带雨衣，一会儿有一场不小的阵雨路过",
          "外面已经停雨了，不用穿外套",
          "今天整天都是暴雨，干脆在家别出门了"
        ],
        "answer": 0,
        "whyZh": "regenpak = 雨衣雨裤套装，bui = 阵雨。荷兰雨的特点是“来得急、走得快”，一片雨云往往 15 分钟就飘过去了。"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "降雨雷达推送",
        "signText": "Buienalarm: Over 18 minuten matige regen in Delft (duurt ca. 25 min)",
        "promptZh": "手机弹出这条荷兰人手必备的天气推送，你可以据此怎么安排出门？",
        "options": [
          "说明 18 分钟后要下冰雹发红色预警",
          "今天全天 24 小时都在下大雨，取消计划",
          "立刻出发还有 18 分钟干爽窗口；或者干脆晚 45 分钟等雨云飘完再骑车"
        ],
        "answer": 2,
        "whyZh": "在荷生存神器 Buienradar / Buienalarm 能把降雨精确到“几分钟后下、下多大、持续多久”，真正做到在两朵雨云的缝隙间干爽骑车！"
      },
      {
        "kind": "culture",
        "promptZh": "来荷兰过第一个冬天，除了防风防水冲锋衣之外，为什么很多老荷友还会专门买一条「Regenbroek（防雨裤）」塞进通勤包？",
        "options": [
          "防雨裤骑车时能显著减少风阻提速",
          "荷兰横风斜雨常把裤腿和大腿直接浇透，穿脱方便的套穿式防雨裤比打伞实用十倍",
          "荷兰法律规定雨天骑车必须穿反光雨裤"
        ],
        "answer": 1,
        "whyZh": "在迪卡侬或 HEMA 花 €15–€25 买条带侧拉链的套穿 Regenbroek，从此再也不用顶着湿透贴腿的牛仔裤上早八或开早会了！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Kijk nou eens naar buiten, het regent pijpenstelen!",
        "promptZh": "窗外雨点啪啪砸在玻璃上，荷兰朋友脱口而出这句（字面“在下烟斗杆”），意思是？",
        "options": [
          "外面在下细密的毛毛雨",
          "外面正下着倾盆大雨！",
          "外面刮大风把烟囱吹倒了"
        ],
        "answer": 1,
        "whyZh": "het regent pijpenstelen 是荷兰语形容倾盆大雨最传神的经典习语（类似英文 raining cats and dogs），把粗密雨柱比作一根根长烟斗杆！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "冬季气象预警",
        "signText": "KNMI Code oranje: IJzel — verraderlijk glad op wegen en fietspaden",
        "promptZh": "冬天手机收到 KNMI 橙色预警提示出现「IJzel」，为什么这天哪怕路看起来只是湿漉漉的也千万别贸然骑车？",
        "options": [
          "IJzel 指冻雨落地瞬间结成透明“黑冰”，路面和自行车道滑如溜冰场，极易摔骨折",
          "IJzel 指大雾能见度低",
          "IJzel 指道路融雪盐会腐蚀自行车胎"
        ],
        "answer": 0,
        "whyZh": "IJzel（冻雨结冰）是荷兰冬天头号摔车杀手！路面泛着像水一样的光泽其实全是透明冰层，遇到 IJzel 预警老老实实坐公交或在家办公。"
      },
      {
        "kind": "culture",
        "promptZh": "每逢寒冬荷兰气温连续跌破零度，全荷媒体和男女老少就会集体亢奋讨论「Elfstedentocht（十一城冰上马拉松）」，这项传奇赛事上一次真正办成是在哪一年？",
        "options": [
          "2022 年冬天",
          "每年 1 月固定举办从未间断",
          "1997 年 1 月（因全球变暖河道冰层迟迟达不到安全厚度 15 厘米，近三十年再未办成！）"
        ],
        "answer": 2,
        "whyZh": "全长近 200 公里的弗里斯兰天然河道滑冰长征是荷兰人的终极民族执念，但自 1997 年 1 月 4 日以来冰层再未全线达标，一句「It giet oan!（办成了！）」全荷兰已经等了快三十年！"
      }
    ]
  },
  "p22": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Vergeet niet de meterstanden door te geven bij de sleuteloverdracht.",
        "promptZh": "搬家领钥匙或退房交钥匙时，中介特意叮嘱了这句，提醒你？",
        "options": [
          "交接钥匙当天务必记录并上报水、电、燃气表读数",
          "把每间房间的面积重新测量报给房东",
          "把门锁钥匙多配两把交给物业"
        ],
        "answer": 0,
        "whyZh": "meterstanden = 水电燃气表读数，sleuteloverdracht = 钥匙交接。入住和退租当天务必拍带日期的表盘照片，避免替前后租客背黑锅！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰水电设备",
        "signText": "Slimme meter — automatisch verbruik uitlezen",
        "promptZh": "搬进公寓打开电表箱看到贴着「Slimme meter（智能电/气表）」，它有什么便利？",
        "options": [
          "可以免费用电不计费",
          "能自动把每日/每月用电用气量传给能源公司，在能源 App 里随时查账单走势，无需人工抄表",
          "断电时自动切换备用发电机"
        ],
        "answer": 1,
        "whyZh": "荷兰很多家庭都已装 Slimme meter，配合 Vattenfall/Eneco/Essent 等能源 App 能清楚看到哪天开暖气最费钱，帮你及时调月预缴额（Termijnbedrag）防止年底补巨款。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰自己签能源合同（电和天然气），为什么每个月扣的金额固定不变，但到年底会收到一份「Jaarafrekening（年度结算单）」？",
        "options": [
          "年度结算单只是能源公司寄来的环保宣传册",
          "每个月扣的钱是包年无限量使用费",
          "固定月费其实是按预估用量平摊的预缴款（Termijnbedrag），年底按实际表读数多退少补"
        ],
        "answer": 2,
        "whyZh": "冬天开暖气用量是夏天的四五倍，荷兰能源公司把全年费用平摊到 12 个月预收，满一年按真实抄表读数精准结算——千万别把月付额当成“不限量套餐”狂开暖气！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ik heb vandaag geen tijd om stil te staan, het is echt gekkenwerk.",
        "promptZh": "问荷兰同事最近工作忙不忙，对方连连摇头说「het is gekkenwerk」，意思是？",
        "options": [
          "这个工作内容太枯燥无聊了",
          "手头的事情忙疯了、工作量简直离谱",
          "团队里有人出了疯狂的馊主意"
        ],
        "answer": 1,
        "whyZh": "gekkenwerk = 忙疯了、简直是疯子干的活（工作量大到离谱），非常适合赶 deadline 或期末周吐槽！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "ZZP 税务提醒",
        "signText": "Belastingdienst: Kwartaalaangifte btw indienen vóór eind van de maand",
        "promptZh": "在荷兰商会（KvK）注册了自由职业者（ZZP / Eenmanszaak），如果某个季度一分钱业务都没接到，还需要按期提交季度 BTW（增值税）申报吗？",
        "options": [
          "没收入就不用管，等有收入那季再一起报",
          "只有年营业额超过 €50,000 才需要季报",
          "必须按期提交「零申报（Nihilaangifte）」，漏报会立刻触发自动罚款且税务局会胡乱估算一笔高额税单"
        ],
        "answer": 2,
        "whyZh": "在荷开个人公司/兼职接单铁律：哪怕本季度收入 €0，也必须在季度结束次月底前花 2 分钟点完 0 欧元 BTW 申报（除非已申请 KOR 小规模免税）！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰租房或买房时，除了给市政厅交垃圾税（Afvalstoffenheffing），为什么每年还会收到一张来自「Waterschap（水利局）」的独立税单？",
        "options": [
          "荷兰三分之一国土低于海平面，水利局是独立于市政的古老民主治理机构，专门征税维护堤坝、水泵与污水处理",
          "那是自来水公司收的饮用水费",
          "只有住在运河边游船上的人才需要交"
        ],
        "answer": 0,
        "whyZh": "饮用水费是交给你所在省份的水务公司（如 Dunea、Waternet、Evides），而 Waterschapsbelasting 是保护荷兰不被海水淹没的防洪排涝专款，每四年居民还能投票选举水利局议会！"
      }
    ]
  },
  "p23": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Bewaar de kassabon goed, dat is meteen ook uw garantiebewijs.",
        "promptZh": "在 MediaMarkt 或电器店买完咖啡机，店员把小票递给你时叮嘱这句，意思是？",
        "options": [
          "只有凭小票才能走出商店大门",
          "拿小票去门口可以免费领礼品袋",
          "收好购物小票，它同时就是你的保修凭证"
        ],
        "answer": 2,
        "whyZh": "kassabon = 购物小票，garantiebewijs = 保修凭证。热敏纸放半年容易褪色，买完大件电子产品建议立刻手机拍照存档！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "门店特卖牌",
        "signText": "Opruiming — afgeprijsde artikelen kunnen niet retour",
        "promptZh": "打折季（Opruiming / Sale）逛荷兰实体服装店看到收银台立着这块牌子，意思是？",
        "options": [
          "特价清仓商品一经售出不支持退货（买前务必试准尺码）",
          "打折商品只支持换尺码不能刷卡",
          "特价商品可享 30 天无理由退款"
        ],
        "answer": 0,
        "whyZh": "opruiming = 换季清仓，afgeprijsd = 降价特卖的，retour = 退货。实体店特卖区常规定只换代金券或不退不换。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰实体商店买了一件完好无损的衣服，回家反悔觉得不好看，商家法律上有义务必须给你「14 天无理由退现金」吗？",
        "options": [
          "必须退！荷兰法律强制实体店和网店一律 14 天无理由退款",
          "没有法定义务！14 天冷静期只强制适用于网购；实体店能不能退、退现金还是代金券（Tegoedbon）全看店家自己政策",
          "只要没剪吊牌就受法律强制退款保护"
        ],
        "answer": 1,
        "whyZh": "超多人都以为荷兰实体店也强制 14 天退款！其实只有商品有质量缺陷才受法定退换保护，普通买完反悔叫 Koop = koop（买了就算数），买贵重衣物前先问一句 Mag ik het eventueel ruilen?。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Kom zeg, dat slaat echt helemaal nergens op!",
        "promptZh": "听完一项极不合理的规定或借口，荷兰朋友皱眉直接甩出这句，意思是？",
        "options": [
          "这事儿根本敲不响、没人听见",
          "这根本没说到重点，请再解释一遍",
          "这简直毫无道理、太离谱/太扯了！"
        ],
        "answer": 2,
        "whyZh": "dat slaat nergens op = That makes zero sense / 简直胡扯！是荷兰人表达强烈反对或吐槽荒谬政策时最爽快的口语。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "工作 Offer 福利",
        "signText": "Bruto jaarsalaris incl. 8% vakantiegeld + 13e maand",
        "promptZh": "在荷兰谈工作 Offer 时看到薪资条款包含「13e maand（第十三月薪）」，它通常和 5 月的度假金（Vakantiegeld）有什么区别？",
        "options": [
          "两者是同一笔钱的不同叫法，只能二选一",
          "8% 度假金是几乎人人皆有的法定标配（多在 5 月发）；13e maand 是额外固定年终双薪（多在 12 月发），并非所有公司都有",
          "13e maand 是全额免税的现金红包"
        ],
        "answer": 1,
        "whyZh": "比较两个荷兰工作 Offer 的月薪时，千万换算成「全年总包（Jaarsalaris）」再比！因为有些公司月薪低一点，但多了 13e maand（相当于直接多 8.33% 年薪）。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰公司工作，每年 5 月发度假金或 12 月发 13 薪时，为什么工资单上扣的税率（Bijzonder tarief）看起来比平时月薪高一截？",
        "options": [
          "那是按你全年最高边际税率 + 税收抵免递减预扣的「特别税率」，最终会并入次年个人所得税年度总账多退少补",
          "荷兰政府专门对奖金额外征收 20% 惩罚税",
          "因为公司财务算错了，必须找 HR 手动改"
        ],
        "answer": 0,
        "whyZh": "很多职场新人拿到第一笔度假金或奖金看到扣将近一半税差点心梗！其实最终税率与普通工资完全按同一张年税表算，多扣的部分次年 3 月报税都会自动退回来。"
      }
    ]
  },
  "p24": {
    "medium": [
      {
        "kind": "listen",
        "nl": "We geven zaterdag een klein feestje, laat het vooral weten als je last hebt.",
        "promptZh": "邻居在楼道里笑着跟你说这句，意思是？",
        "options": [
          "周六他们办个小派对，如果太吵打扰到你请尽管说一声",
          "周六他们要大装修，希望你周末别在家待着",
          "邀请你周六必须带酒水来参加派对"
        ],
        "answer": 0,
        "whyZh": "last hebben van = 受到……的困扰/打扰。这是非常得体的荷兰好邻居沟通方式。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "公寓大门提示",
        "signText": "Gelieve de voordeur goed dicht te trekken i.v.m. veiligheid",
        "promptZh": "荷兰老式公寓入口玻璃门上常贴着这句提醒，意思是？",
        "options": [
          "出门时把楼宇大门用力推开通风",
          "快递员禁止从前门进入",
          "为了整栋楼安全，进出时请务必把大门拉严实关紧"
        ],
        "answer": 2,
        "whyZh": "dicht trekken = 拉紧关上，i.v.m. = in verband met（由于/鉴于……原因），荷兰各种公告里超高频的书面缩写！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰公寓信箱里突然收到楼上邻居塞的一张手写纸条：“周六晚办生日会，预计 12 点结束，嫌吵请发消息 06-xxxx”，这是什么用意？",
        "options": [
          "这是在正式邀请整栋楼邻居来蹭饭",
          "荷兰经典邻里礼仪：提前礼貌报备并留手机号，希望吵到你时直接发消息沟通，而不是一声不吭直接叫警察",
          "警告邻居周六晚上禁止投诉"
        ],
        "answer": 1,
        "whyZh": "在荷兰办家庭聚会提前往上下左右邻居家塞一张礼貌的 Briefje（小字条）甚至附两颗糖，几乎百发百中赢得好感，避免尴尬！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ach, beter een goede buur dan een verre vriend.",
        "promptZh": "邻居帮着代收大包裹或借梯子时，荷兰人常笑呵呵念叨这句老谚语，意思是？",
        "options": [
          "和邻居交朋友比老朋友更靠谱",
          "远亲不如近邻",
          "搬家最好搬到老朋友隔壁去"
        ],
        "answer": 1,
        "whyZh": "逐字对应中文“远亲不如近邻”！在荷兰老小区，跟邻居处好关系不仅收快递方便，连出远门浇花、看信箱都能互相照应。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰家庭奇观",
        "signText": "Verjaardagskalender — hangt standaard op het toilet",
        "promptZh": "去荷兰朋友家做客借用卫生间，推开门几乎 90% 都会看到墙上挂着一本密密麻麻写满亲友名字的月历，这是干嘛的？",
        "options": [
          "荷兰特色「厕所生日历」——因为每天上厕所都会盯着看几秒，绝不会忘记给亲友发祝贺！",
          "用来记录全家人每天打扫厕所的轮值表",
          "房东规定的每日通风签到表"
        ],
        "answer": 0,
        "whyZh": "绝对是体验真实荷兰民居的第一震惊名场面！很多荷兰家庭还会热情把新朋友的生日直接当场写进厕所墙上的那本 Verjaardagskalender 里。"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰买完房子或租房入住老社区后，如果想自己动手把临街前门外框漆成亮紫色，或者砍掉自家后院一棵很粗的老树，可以随心所欲直接干吗？",
        "options": [
          "完全自由，自己家的房子和树想怎么改都行",
          "只要邻居口头同意就不需要政府许可",
          "不一定！受保护古建筑街区外立面配色与砍伐大树（Kapvergunning）往往都需要先向市政厅申请许可"
        ],
        "answer": 2,
        "whyZh": "荷兰城市风貌规划极严（Welstandscommissie）！连老城区（如 Delft、Leiden、Amsterdam）换窗户样式或砍院里粗树都可能要办 Omgevingsvergunning，动工前先上 Omgevingsloket 查一下。"
      }
    ]
  },
  "p25": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Neem gerust nog een koekje bij de thee, hoor.",
        "promptZh": "去荷兰朋友家喝茶聊天，主人把饼干盒推过来并说了这句，意思是？",
        "options": [
          "放心再拿一块饼干配茶吃吧，别客气",
          "这盒饼干就剩最后一块留给客人吧",
          "喝茶前先把饼干收进柜子里"
        ],
        "answer": 0,
        "whyZh": "neem gerust = 请放心拿/别客气，hoor 放在句尾表示亲切温和的语气。传统荷兰规矩常开玩笑说“只给一块饼干就盖上盖子”，遇到说这句的都是豪爽好主人！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "WhatsApp 约饭",
        "signText": "Sanne: Zullen we vanavond om half zeven afspreken?",
        "promptZh": "荷兰朋友发消息约你「half zeven」见，你应该几点到达餐厅？",
        "options": [
          "晚上 7:30",
          "晚上 6:30（荷兰语 half + 数字永远是“差半小时到该整点”！）",
          "晚上 7:00 整"
        ],
        "answer": 1,
        "whyZh": "初到荷兰最惨烈的迟到一小时陷阱！half zeven = 6:30，half negen = 8:30，千万别按英语 half past seven 理解！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰和本地朋友约周末喝咖啡，如果你周四下午突然问“明晚有空一起吃饭吗？”，对方回“不好意思这周满了，下个月第三周周四怎么样？”，这代表？",
        "options": [
          "对方非常讨厌你，故意把你推到下个月",
          "荷兰餐厅必须提前一个月才能订到座位",
          "荷兰极度依赖「日程本文化（Agenda）」：连见闺蜜父母都要提前 2–4 周排进日历，绝不是敷衍你"
        ],
        "answer": 2,
        "whyZh": "在荷兰随性临时约饭很难成功，大家甚至会把“在家躺着放松”都写进 Agenda；但只要一旦写进了荷兰人的日程表，他们极少放鸽子，而且准时到分钟！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Eerlijk gezegd maakt dat mij echt geen bal uit.",
        "promptZh": "问荷兰室友晚饭吃意面还是咖喱，对方摊手笑说「maakt mij geen bal uit」，意思是？",
        "options": [
          "我对球类运动一点兴趣都没有",
          "我真的完全不介意、吃什么我都行",
          "这事儿太重要了绝对不能随便定"
        ],
        "answer": 1,
        "whyZh": "het maakt mij geen bal uit（字面“连个球都不算”）= 我压根不在乎/怎么都行！是地道年轻人口语，熟人之间用超级自然。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "街头巨型充气偶",
        "signText": "Hoera! Sarah gezien — 50 jaar! 🎉",
        "promptZh": "骑车路过荷兰居民区，看到某户前院草坪上突然立起一个 3 米高的老奶奶充气人偶并写着「Sarah 50」，发生什么大事了？",
        "options": [
          "这户人家在给 50 年老店做开业促销",
          "社区里走丢了一位叫 Sarah 的老人",
          "这家的女主人刚满 50 岁大寿！荷兰习俗称 50 岁为“见到了 Sarah（女性）或 Abraham（男性）”，亲友连夜立人偶恶搞庆生"
        ],
        "answer": 2,
        "whyZh": "荷兰最搞笑的庆生传统之一！典故源自《圣经》，男性满 50 岁院里立 Abraham 充气大爷、女性立 Sarah 充气大妈，有时还会挂横幅写满黑历史标语！"
      },
      {
        "kind": "culture",
        "promptZh": "如果一个荷兰人在聚会上夸你“你这件大衣真好看！”，你想用最地道、最讨荷兰人喜欢的方式回应，下面哪句最对味？",
        "options": [
          "大方笑说“谢谢！才 €25 在打折/二手店淘的呢！”（炫耀自己买得超划算，荷兰人最爱听！）",
          "谦虚连连摆手说“哪有哪有，丑死了”",
          "严肃介绍大衣的昂贵奢侈品牌原价"
        ],
        "answer": 0,
        "whyZh": "荷兰式「节俭自豪感」文化密码！在荷兰炫富容易被翻白眼（Doe maar normaal），但如果你骄傲地说“谢啦，打三折捡漏买的！”，对方立刻眼睛发光大赞你太会买！"
      }
    ]
  },
  "p26": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Je kunt de taalcursus gratis volgen via de bibliotheek in de buurt.",
        "promptZh": "在社区活动中心听到工作人员介绍这句，她说的好消息是？",
        "options": [
          "在图书馆办卡就能免考 DUO 融入考试",
          "图书馆里所有荷语教材今天免费送",
          "可以通过家附近的公共图书馆免费参加荷语练习课"
        ],
        "answer": 2,
        "whyZh": "bibliotheek = 公共图书馆，in de buurt = 附近的。很多城市图书馆（如 DOK Delft、OBA Amsterdam）都有免费的 Taalhuis / Taalcafé。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "社区免费福利",
        "signText": "Taalcafé — elke woensdag 19:00 gratis Nederlands oefenen",
        "promptZh": "看到图书馆门口海报写着「Taalcafé」，去参加前需要考级或买会员卡吗？",
        "options": [
          "不需要！通常是开放给所有新居民的免费轻松聊荷语角，有本地志愿者边喝咖啡边陪你练口语",
          "需要至少 B1 证书和付费会员卡",
          "只面向荷兰本地小学生开放"
        ],
        "answer": 0,
        "whyZh": "想摆脱“一开口荷兰人就切英文”的困境，去社区图书馆的 Taalcafé 是零成本神级解法，志愿者超级耐心，A1 水平就能大胆聊！"
      },
      {
        "kind": "culture",
        "promptZh": "刚开口跟荷兰店员或同事说荷语，对方一听带口音就秒切流利英文，想礼貌地请对方继续用荷语陪你练，下面哪句最地道自然？",
        "options": [
          "Praat geen Engels tegen mij!（别跟我说英语！）",
          "Zouden we Nederlands kunnen blijven praten? Ik wil graag oefenen!（我们能继续说荷语吗？我很想练习！）",
          "Ik spreek geen Engels.（我不会说英语——哪怕刚用英文打过招呼）"
        ],
        "answer": 1,
        "whyZh": "荷兰人切英文多半是出于好意想提高沟通效率，只要微笑说出 Ik wil graag Nederlands oefenen，绝大多数人都会立刻切回慢速荷语热情配合！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Ach, oefening baart kunst — blijf gewoon lekker doorgaan!",
        "promptZh": "你抱怨荷语喉音 g 和词序老念不顺，荷语老师鼓励你说这句，意思是？",
        "options": [
          "这门课练完可以拿到艺术学分",
          "学语言得像艺术品一样慢慢欣赏",
          "熟能生巧，继续坚持练下去就对了！"
        ],
        "answer": 2,
        "whyZh": "oefening baart kunst（字面“练习孕育艺术”）= 熟能生巧（Practice makes perfect），荷兰语里最经典励志格言！"
      },
      {
        "kind": "sign",
        "signStyle": "sms",
        "badge": "DUO 融入进度",
        "signText": "DUO: Uw inburgeringstermijn loopt 3 jaar vanaf de startdatum",
        "promptZh": "对于受荷兰融入义务约束（Inburgeringsplichtig）的新居民，法定在多长期限内需要完成融入考试？",
        "options": [
          "1 年内",
          "3 年内（自 DUO 通知的起算日起算；自愿考永居/入籍的高技术移民 KM 不受强制 3 年罚款期限限制）",
          "10 年内"
        ],
        "answer": 1,
        "whyZh": "重要区分：有强制融入义务者（如配偶签等）须在 3 年期限内考完，否则可能面临罚款；而持 KM 工签自愿备考永居或入籍者可按自己节奏慢慢考，没有 3 年罚款倒计时！"
      },
      {
        "kind": "culture",
        "promptZh": "如果你以高技术移民（KM）身份满 5 年申请荷兰永居或入籍，除了听、说、读、写四门语言考试外，还必须通过哪一门机考科目？",
        "options": [
          "KNM（Kennis van de Nederlandse Maatschappij，荷兰社会知识，涵盖医保、找工作、礼仪与法律常识）",
          "荷兰语古诗背诵考试",
          "荷兰交通驾照理论考"
        ],
        "answer": 0,
        "whyZh": "KNM 是必考科目（题干和选项都是荷语，但核心考你懂不懂荷兰租房、看病、税务与社会规范）——而且在荷包网站「A2 备考」里就可以免费刷 KNM 专项题！"
      }
    ]
  },
  "p27": {
    "medium": [
      {
        "kind": "listen",
        "nl": "U mag met een gewone fiets alleen buiten de spits met de trein mee.",
        "promptZh": "推着普通自行车准备进火车站时，工作人员拦下你说了这句，意思是？",
        "options": [
          "普通自行车只能在非高峰时段带上火车（工作日早晚高峰禁止携带）",
          "普通自行车任何时间都禁止带上火车",
          "高峰期带自行车上火车需要买双倍票"
        ],
        "answer": 0,
        "whyZh": "buiten de spits = 非高峰时段。记住：工作日 06:30–09:00 与 16:00–18:30 严禁带普通自行车上 NS 火车（7–8 月暑假除外），且需额外买 Fietskaart Dal 日票。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "NS 车票附加项",
        "signText": "Fietskaart Dal — €7,95 per dag (vouwfiets opgevouwen gratis)",
        "promptZh": "看到这条 NS 规则，如果你推的是一辆「折叠自行车（Vouwfiets）」，上火车怎么收费？",
        "options": [
          "同样每天必须买 €7.95 自行车票",
          "只有周末可以免费带",
          "只要上车前完全折叠收好，全天（含早晚高峰！）均可免费携带上车"
        ],
        "answer": 2,
        "whyZh": "荷兰跨城通勤族神装就是折叠车（Vouwfiets）！折叠后算普通行李，不仅省下每天近 €8 车票钱，早晚高峰也能畅通无阻带上火车！"
      },
      {
        "kind": "culture",
        "promptZh": "把自行车带上 NS 火车后，应该停放在哪一节车厢才不会被列车员赶走？",
        "options": [
          "随便哪节车厢的过道靠边立着就行",
          "必须停在车门外印有白色「自行车图标」的专用车厢区域，并摘下宽大车包避免堵住过道",
          "必须停在一等座车厢门口"
        ],
        "answer": 1,
        "whyZh": "NS 列车车身外面画着醒目的自行车符号，车厢内对应区域有折叠椅与绑带，高峰前后人多时千万别把车推到普通座位过道里。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Maak je niet druk hoor, het loopt allemaal wel los.",
        "promptZh": "项目临上线遇到小波折你急得团团转，荷兰搭档淡定拍拍你说这句，意思是？",
        "options": [
          "完了，整件事已经彻底散架失控了",
          "别太紧张，事情自然会慢慢理顺、没想象中那么严重的",
          "大家先各自散会回家别管了"
        ],
        "answer": 1,
        "whyZh": "het loopt wel los（直译“它会自己松开的”）= 船到桥头自然直、不会出大事的，是荷兰式松弛感（Nuchterheid）的经典台词！"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "铁路故障指引",
        "signText": "Storing op het spoor — vervangend busvervoer bij achteruitgang",
        "promptZh": "看到车站屏幕亮起黄牌提示「vervangend busvervoer bij achteruitgang」，你需要？",
        "options": [
          "走到车站后出口（Achteruitgang）乘坐 NS 免费安排的替代接驳大巴（别忘了先在站内刷卡！）",
          "留在原地站台等修复通车",
          "自费打车并保留发票"
        ],
        "answer": 0,
        "whyZh": "遇到铁路故障或施工停运（Werkzaamheden），跟随车站的黄色指示牌或穿荧光背心的 NS 引导员走去接驳大巴区，一般刷正常 OV 卡坐大巴无需额外付钱。"
      },
      {
        "kind": "culture",
        "promptZh": "深夜坐 NS 末班火车回外城，结果因为 NS 铁路自身突发故障停运，导致你彻底错过当天所有衔接列车、半夜被困在异地车站，NS 依法应该怎么安置乘客？",
        "options": [
          "只能自己在麦当劳坐到天亮",
          "只退还车票钱，不管你能不能回家",
          "向车站服务柱/工作人员或 NS 客服说明情况，若确系 NS 自身故障导致无法当晚返抵荷兰境内目的地，NS 需为你安排免费替代出租车"
        ],
        "answer": 2,
        "whyZh": "实用救命权益！注意必须先联系 NS 工作人员或客服获批调度（Vervoersgarantie），不要没沟通就自己盲目叫高价 Uber 事后报销。"
      }
    ]
  },
  "p28": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Je reiskosten worden tot dertig kilometer per dag vergoed.",
        "promptZh": "面试谈薪资福利时 HR 告诉你这句话，意思是？",
        "options": [
          "通勤交通费每天按最高 30 公里上限给你报销",
          "每天必须走够 30 公里才发交通补贴",
          "出差超过 30 公里才给报销火车票"
        ],
        "answer": 0,
        "whyZh": "reiskosten = 通勤交通费，vergoed worden = 被报销/补贴。很多荷兰公司要么按公里发补贴，要么直接配全额报销通勤的 NS Business Card！"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰工资单明细",
        "signText": "Reiskostenvergoeding (onbelast): €0,23 per km",
        "promptZh": "工资单上这一栏写着「onbelast €0,23 per km」，意味着这笔通勤补贴？",
        "options": [
          "需要按最高税率扣完一半个税再发",
          "全额免税发放到你手，而且骑自行车上班照样可以按公里领！",
          "只有开汽油车上班才能领，骑车坐公交不能领"
        ],
        "answer": 1,
        "whyZh": "荷兰政府鼓励绿色通勤！法定的每公里 €0.23 免税（onbelast）通勤津贴不分交通工具——就算你天天骑二手自行车上班，照样白拿免税补贴！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰公司居家办公（Thuiswerken），不少雇主会在工资单里发一笔免税的「Thuiswerkvergoeding（约 €2.35–€2.40/天）」，这笔钱用来补贴什么？",
        "options": [
          "周末加班的餐饮费",
          "给你买新电脑的设备分期款",
          "你在家上班多花的水电暖气、咖啡和卫生纸成本"
        ],
        "answer": 2,
        "whyZh": "荷兰非常人性化的居家办公免税津贴！通常同一天只能二选一：去公司那天领 Reiskosten，居家那天领 Thuiswerkvergoeding，在公司报销系统勾选出勤日历即可。"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Oeps, ik heb vandaag echt een gat in de dag geslapen!",
        "promptZh": "周日中午朋友揉着眼睛发语音笑说这句（字面“把一天睡出个洞”），意思是？",
        "options": [
          "我半夜失眠醒了好几次没睡着",
          "我今天一觉睡到大中午、睡懒觉睡过头了！",
          "我把被子踢了个洞"
        ],
        "answer": 1,
        "whyZh": "een gat in de dag slapen = 一觉睡到日上三竿！把上午直接“睡没了一大块”的画面感是不是超级形象？"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "荷兰家庭保险区分",
        "signText": "Inboedelverzekering vs. Opstalverzekering",
        "promptZh": "在荷兰租了一套公寓，想给自己屋里的笔记本电脑、电视、衣服和家具买火灾、漏水与入室盗窃险，应该买哪一种？",
        "options": [
          "Opstalverzekering（房屋建筑结构险）",
          "两种都必须租客自己全买",
          "Inboedelverzekering（室内动产/财物险）"
        ],
        "answer": 2,
        "whyZh": "妙记法：把房子倒过来摇一摇，所有会掉出来的东西（家具电脑衣服）归 Inboedel（租客/自住买）；掉不出来的墙体屋顶水管归 Opstal（房东或 VvE 买）！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰签全职工作合同，按法定最低标准（40 小时/周），员工每年至少享有几天带薪年假（Wettelijke vakantiedagen）？",
        "options": [
          "法定至少 20 天（每周工时的 4 倍），且多数荷兰企业实际会给到 25–30 天甚至更多！",
          "10 天",
          "5 天，工作满 5 年才涨到 15 天"
        ],
        "answer": 0,
        "whyZh": "荷兰工作生活平衡（Work-life balance）名不虚传：法定起步就是 20 天带薪年假，加上企业额外给的 Bovenwettelijke dagen 和 ADV，一年休满 25–32 天很常见！"
      }
    ]
  },
  "p29": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Met Dal Voordeel krijg je veertig procent korting in het weekend.",
        "promptZh": "刚来荷兰纠结办哪种 NS 火车卡时，朋友推荐了这句，意思是？",
        "options": [
          "每月只要 €40 就能全荷兰免费随便坐",
          "只有每周六上午打 4 折",
          "办 Dal Voordeel 卡周末全天和工作日非高峰坐火车都打 6 折（省 40%）"
        ],
        "answer": 2,
        "whyZh": "Dal Voordeel 月费仅约 €5.60（满 1 个月可随时停），工作日非高峰、周末全天及法定节假日一律 6 折——哪怕一个月只跨城玩一两趟就回本！"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "NS 结伴省钱秘籍",
        "signText": "Samenreiskorting — 40% korting als je met een abonnee meereist",
        "promptZh": "你自己没办 NS 订阅卡，但周末要和有 NS 订阅卡（含学生 OV 卡！）的朋友一起坐火车出游，怎么合法花 6 折车费？",
        "options": [
          "让朋友在 NS App 生成同行折扣码（Samenreiskode），你激活后在非高峰期同乘立享 6 折（最多带 3 人！）",
          "两张票都在售票机买全价，事后找客服退差价",
          "直接两个人刷同一张卡进站"
        ],
        "answer": 0,
        "whyZh": "在荷出门玩必薅羊毛！只要同行一人有 NS 订阅卡（哪怕 €5.6 的 Dal Voordeel 或学生卡），最多可带 3 位朋友在非高峰与周末一起 6 折坐火车！"
      },
      {
        "kind": "culture",
        "promptZh": "去荷兰国家博物馆（Rijksmuseum）或梵高博物馆（Van Gogh Museum）参观，如果你已经买了「Museumkaart（博物馆年卡）」，可以直接空手走到门口刷卡进去吗？",
        "options": [
          "可以，持年卡随时免预约直接走快速通道",
          "绝大多数热门顶流博物馆（如梵高、安妮之家、莫瑞泰斯）仍需提前上官网免费预约入馆时段（Tijdslot）！",
          "博物馆年卡不适用于梵高博物馆"
        ],
        "answer": 1,
        "whyZh": "尤其梵高博物馆和安妮之家常常提前 2–4 周售罄！持 Museumkaart 门票费 €0，但务必在官网选「Ik heb een Museumkaart」提前锁好 0 欧时间段票！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Doe maar rustig aan hoor, we hebben alle tijd van de wereld.",
        "promptZh": "你匆匆忙忙怕让对方久等，荷兰朋友笑着安抚说这句，意思是？",
        "options": [
          "今天改天再约吧，现在没时间了",
          "你得抓紧点，全世界都在等我们",
          "慢慢来别着急，我们有的是时间！"
        ],
        "answer": 2,
        "whyZh": "alle tijd van de wereld hebben = 有的是时间、完全不赶。配合前句 Doe maar rustig aan，瞬间缓解焦虑。"
      },
      {
        "kind": "sign",
        "signStyle": "sign",
        "badge": "年度宝藏周末",
        "signText": "Open Monumentendag — tweede weekend van september gratis toegang",
        "promptZh": "每年 9 月第二个周末，全荷兰各地数千座平时谢绝入内的百年市政厅、老风车、教堂塔楼和私人运河宅邸都会免费敞开大门，这是什么节日？",
        "options": [
          "欧洲博物馆之夜（Museumnacht）",
          "荷兰古迹开放日（Open Monumentendag）",
          "春季花车游行周末"
        ],
        "answer": 1,
        "whyZh": "在荷必冲年度文化彩蛋！每年 9 月第二个周末，代尔夫特、莱顿、哈勒姆、阿姆斯特丹无数绝美历史建筑全免费开放，提前在 openmonumentendag.nl 查地图能逛到爽！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰逛城时看到河边或郊外立着一座传统大风车，老风车匠有时会通过「风车叶片停止时的角度位置（Wiekenstand）」向路人传递暗号，下面哪种说法是真的？",
        "options": [
          "是真的！风车叶片停成不同偏转角度在荷兰传统中分别代表喜事（Vreugde）、哀悼（Rouw）或短暂休息！",
          "纯属旅游谣言，风车停在什么角度都是随机的",
          "叶片停成十字代表风车正在出售"
        ],
        "answer": 0,
        "whyZh": "超浪漫的荷兰冷知识（Molentaal 风车语言）！叶片刚好停在垂直/水平正十字（+）是“小憩”，稍稍偏右过顶是“哀悼（Rouw）”，停在到达最高点前一点点则是“报喜（Vreugde）”！"
      }
    ]
  },
  "p30": {
    "medium": [
      {
        "kind": "listen",
        "nl": "Als je per ongeluk iemands telefoon laat vallen, dekt je aansprakelijkheidsverzekering dat.",
        "promptZh": "刚到荷兰迎新会上学姐强烈建议买一种保险并举例说了这句，她介绍的是？",
        "options": [
          "个人第三方责任险（AVP）：不小心摔坏别人东西或撞伤他人时帮你赔付",
          "专门给自家手机买的碎屏延保",
          "医疗保险里的住院赔付"
        ],
        "answer": 0,
        "whyZh": "per ongeluk = 不小心，dekken = 保险承保覆盖，aansprakelijkheidsverzekering = 个人第三方责任险（简称 AVP）。"
      },
      {
        "kind": "sign",
        "signStyle": "label",
        "badge": "在荷必备神险",
        "signText": "AVP (Aansprakelijkheidsverzekering) — ca. €3–€5 p/mnd, dekking €1.250.000+",
        "promptZh": "荷兰老居民几乎人手一份、每月只要 €3–€5 却保额高达百万欧以上的「AVP 保险」，哪种情况它「不会」赔？",
        "options": [
          "你骑自行车不小心刮花路边停着的豪车漆面",
          "去朋友家做客打翻红酒毁了对方昂贵地毯",
          "你自己手滑把自己刚买的手机摔碎了"
        ],
        "answer": 2,
        "whyZh": "AVP 只赔你给「第三方（别人）」造成的意外财物或人身损失，不赔你自己的东西（也不能是故意破坏或开机动车事故）——每月几杯咖啡钱能防天价索赔，极度推荐！"
      },
      {
        "kind": "culture",
        "promptZh": "在荷兰租房期间，如果不小心把出租屋的陶瓷洗手池砸裂了或做饭烫坏了房东的厨房台面，应该第一时间查自己有没有买哪种险？",
        "options": [
          "基础医疗保险",
          "个人第三方责任险（AVP，并确认是否含 Opzicht 借用/承租物条款）",
          "旅游航空延误险"
        ],
        "answer": 1,
        "whyZh": "很多留学生退房时被房东扣几百上千欧维修费才知道，如果早买了每月 €4 的 AVP 保险（且覆盖租客常见意外损害），往往能省下大笔赔偿金！"
      }
    ],
    "hard": [
      {
        "kind": "listen",
        "nl": "Kom op, even door de zure appel heen bijten, dan ben je er!",
        "promptZh": "赶毕业论文或准备最后一场考试快崩溃时，荷兰朋友给你鼓劲说这句（字面“咬穿酸苹果”），意思是？",
        "options": [
          "先吃个酸苹果提神醒脑再写",
          "咬咬牙熬过最难的这一步，马上就大功告成了！",
          "如果太难吃不下就赶紧放弃吧"
        ],
        "answer": 1,
        "whyZh": "door de zure appel heen bijten = 咬牙硬扛过最苦最难的关头，说完再补一句 dan ben je er（然后就到位了），超有感染力！"
      },
      {
        "kind": "sign",
        "signStyle": "bonus",
        "badge": "秋冬街头限定",
        "signText": "Oliebollenkraam — vers gebakken met poedersuiker (t/m 31 dec)",
        "promptZh": "每年 10 月到 12 月 31 日，荷兰各大火车站广场都会冒出热气腾腾的「Oliebollenkraam」铁皮亭子，排长队买的传统跨年食物是？",
        "options": [
          "撒满糖霜、松软蓬松的荷兰传统油炸面团球（常夹葡萄干），跨年倒计时配香槟必吃",
          "炸土豆丝配生鲱鱼",
          "热红酒配烤栗子"
        ],
        "answer": 0,
        "whyZh": "在荷兰跨年没吃 Oliebollen（油炸面团球）和 Appelflappen（炸苹果派）就不算完整！12 月 31 日上午全荷兰面包房和 Oliebollen 摊门口都会排起百米长龙！"
      },
      {
        "kind": "culture",
        "promptZh": "每年 1 月 1 日元旦中午 12 点整，海牙席凡宁根海滩（Scheveningen）等全荷百余处水域都会聚集数万人头戴橙色毛线帽集体尖叫着冲进冰冷北海，这疯狂的新年传统叫什么？",
        "options": [
          "Elfstedenzwem（十一城冬泳）",
          "Koningsduik（国王跳水节）",
          "Nieuwjaarsduik（荷兰新年冬泳跳海，上岸后免费领一碗热滚滚的 Unox 豌豆浓汤！）"
        ],
        "answer": 2,
        "whyZh": "1960 年延续至今的硬核荷兰新年仪式 Nieuwjaarsduik！光是席凡宁根海滩就有上万人顶着 5°C 寒风戴橙帽冲进北海，上岸捧一碗热豌豆汤（Erwtensoep）开启元气新一年！"
      }
    ]
  }
};
