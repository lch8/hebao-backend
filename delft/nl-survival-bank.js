// 《在荷生存模拟器》核心数据与确定性剧本引擎（纯逻辑，零 DOM 依赖，前后端/单测通用）
import { amsterdamInput } from './city-events.js';
import { resolveSiteOrigin } from './site-config.js';

export const SURVIVAL_DAYS = 12;

export const SURVIVAL_STATS = [
  { key: 'money', label: '钱包', short: '钱包', icon: '€', color: '#C68A18' },
  { key: 'sanity', label: '心态', short: '心态', icon: '心', color: '#7C4DFF' },
  { key: 'dutch', label: '融入', short: '融入', icon: '荷', color: '#1C4B8F' },
  { key: 'energy', label: '体力', short: '体力', icon: '体', color: '#1F7A5A' },
];

export const SURVIVAL_ROLES = [
  {
    id: 'student',
    code: 's',
    badge: '🎓',
    name: '苦逼留学生',
    tag: '钱包薄 · 熬夜能扛',
    desc: '刚落地交完半年房租押金，全靠二手车和 AH 折扣活命。',
    stats: { money: 46, sanity: 54, dutch: 46, energy: 62 },
  },
  {
    id: 'worker',
    code: 'w',
    badge: '💼',
    name: '卷王打工人',
    tag: '钱包较厚 · 容易破防',
    desc: '工资刚发一半献给税务局，每天和 NS 晚点极限拉扯。',
    stats: { money: 64, sanity: 46, dutch: 50, energy: 46 },
  },
  {
    id: 'chill',
    code: 'c',
    badge: '🌷',
    name: '随缘躺平党',
    tag: '心态最稳 · 四维均衡',
    desc: '天塌下来先喝杯热可可，主打一个在荷兰松弛生活。',
    stats: { money: 52, sanity: 62, dutch: 52, energy: 50 },
  },
];

export const SURVIVAL_ENDINGS = {
  // 4 种数值归零阵亡结局
  broke: {
    id: 'broke',
    kind: 'fail',
    stamp: '在荷阵亡',
    title: '35% 贴纸守护神',
    epitaph: '钱包彻底见底！每天 19:50 准时蹲守 AH 黄色打折贴纸，靠 €0.89 速食面勉强续命。',
    hint: '钱包归零触发',
    tone: 'clay',
  },
  emo: {
    id: 'emo',
    kind: 'fail',
    stamp: '心态崩了',
    title: '连夜退房买机票',
    epitaph: '被下午 4 点天黑、8 级逆风与 €1.35 Tikkie 联手击穿防线，含泪打开航旅纵横搜直飞回国。',
    hint: '心态归零触发',
    tone: 'clay',
  },
  isolated: {
    id: 'isolated',
    kind: 'fail',
    stamp: '社恐退场',
    title: '在荷隐形人',
    epitaph: '降噪耳机焊死在头上、超市只走自助结账，半年没和荷兰人说过超过三句话。',
    hint: '融入归零触发',
    tone: 'clay',
  },
  burnout: {
    id: 'burnout',
    kind: 'fail',
    stamp: '体力告罄',
    title: 'Paracetamol 免疫体',
    epitaph: '顶着大风淋雨发烧 39°，听从家庭医生嘱咐吃光三盒扑热息痛，正式宣布原地躺平。',
    hint: '体力归零触发',
    tone: 'clay',
  },
  // 2 种数值拉满隐藏结局
  pure_dutch: {
    id: 'pure_dutch',
    kind: 'secret',
    stamp: '隐藏真结局',
    title: '纯血老荷兰',
    epitaph: '恭喜彻底同化！已掌握顶 8 级妖风单手骑车、逢人夸 Lekker，刚才甚至给亲妈发了 €0.85 的 Tikkie。',
    hint: '把「融入」拉满到 100 触发',
    tone: 'gold',
  },
  tax_audit: {
    id: 'tax_audit',
    kind: 'secret',
    stamp: '隐藏结局',
    title: '蓝色信封 VIP',
    epitaph: '攒钱太狠引起 Belastingdienst 神秘关注！今天门口信箱一口气塞进三封蓝色大信封。',
    hint: '把「钱包」拉满到 100 触发',
    tone: 'gold',
  },
  // 6 种活过 12 天通关结局
  all_rounder: {
    id: 'all_rounder',
    kind: 'win',
    stamp: '通关封神',
    title: '在荷六边形战士',
    epitaph: '钱包鼓、心态稳、荷语溜、扛得住妖风！全微信群都在打听你到底是怎么在荷兰活成模板的。',
    hint: '活过 12 天且四维均 >= 52',
    tone: 'gold',
  },
  tikkie_master: {
    id: 'tikkie_master',
    kind: 'win',
    stamp: '通关封神',
    title: 'Tikkie 精算大师',
    epitaph: 'Bonus 折扣、退瓶押金、账单 AA 玩得比本地人还溜，活过一轮竟然还攒出周末短途基金！',
    hint: '活过 12 天且「钱包」最突出',
    tone: 'gold',
  },
  gezellig_pro: {
    id: 'gezellig_pro',
    kind: 'win',
    stamp: '通关封神',
    title: 'Gezellig 社交天花板',
    epitaph: '从 Bakkie doen 到围坐一圈 Gefeliciteerd 游刃有余，荷兰邻居都以为你在这儿长了十年。',
    hint: '活过 12 天且「融入」最突出',
    tone: 'sage',
  },
  zen_survivor: {
    id: 'zen_survivor',
    kind: 'win',
    stamp: '通关封神',
    title: '佛系抗风禅师',
    epitaph: 'NS 停运你不慌，冰雹砸脸你微笑，已经在荷兰修成金刚不坏之松弛感。',
    hint: '活过 12 天且「心态」最突出',
    tone: 'blue',
  },
  iron_cyclist: {
    id: 'iron_cyclist',
    kind: 'win',
    stamp: '通关封神',
    title: '逆风铁腿战神',
    epitaph: '顶着 8 级侧风单程蹬车 12 公里面不改色，荷兰健身房一辈子赚不到你一分钱。',
    hint: '活过 12 天且「体力」最突出',
    tone: 'sage',
  },
  barely_alive: {
    id: 'barely_alive',
    kind: 'win',
    stamp: '险胜通关',
    title: '残血稳住王',
    epitaph: '一路在破防和吃土边缘反复横跳，但好歹跌跌撞撞撑过 12 天，已经在荷兰稳稳扎下根了！',
    hint: '带着任意残血指标活过 12 天',
    tone: 'blue',
  },
};

export const SURVIVAL_ENDING_LIST = Object.values(SURVIVAL_ENDINGS);

// 48 张高共鸣在荷真实事件卡（约 80% 爆笑生活修罗场 + 20% 荷语生活彩蛋）
export const SURVIVAL_CARDS = [
  // === 🌧️ 荷兰天气 (7) ===
  {
    id: 'wx_headwind', cat: 'weather', badge: '🌧️ 荷兰天气', tone: 'blue',
    prompt: '早上出门骑车，迎面刮来 8 级横风配细雨，雨伞刚撑开 3 秒就被吹翻成一朵喇叭花。',
    left: {
      label: '扔掉伞，低头顶风硬蹬',
      delta: { money: 8, sanity: -12, dutch: 12, energy: -18 },
      outcome: '全身湿透但省下车费，路过荷兰老大爷朝你竖起大拇指：真像本地人！',
    },
    right: {
      label: '果断打车，保命要紧',
      delta: { money: -18, sanity: 14, dutch: -6, energy: 10 },
      outcome: '车里暖气吹得像天堂，就是下车看了一眼 €24 账单心头一紧。',
    },
  },
  {
    id: 'wx_buienradar', cat: 'weather', badge: '🌧️ Buienradar', tone: 'blue',
    prompt: '天气软件信誓旦旦说「未来两小时无雨」，你刚骑到离家 5 公里的运河边，天上开始下冰雹。',
    left: {
      label: '钻进咖啡馆点杯热拿铁躲雨',
      delta: { money: -12, sanity: 14, dutch: 6, energy: 8 },
      outcome: '€4.8 的热拿铁救了命，窗外冰雹砸得哐哐响，你拍了条朋友圈收获 18 个赞。',
    },
    right: {
      label: '相信荷兰天气 5 分钟就停',
      delta: { money: 4, sanity: -14, dutch: 8, energy: -16 },
      outcome: '确实 5 分钟后停了——但你头发里已经能抖出半杯碎冰。',
    },
  },
  {
    id: 'wx_dark4pm', cat: 'weather', badge: '🌧️ 冬日模式', tone: 'plum',
    prompt: '下午 16:15 抬头一看窗外彻底漆黑，你的大脑开始疯狂怀疑现在是不是已经半夜十一点了。',
    left: {
      label: '狂炫维 D 片 + 开满氛围灯',
      delta: { money: -10, sanity: 14, dutch: 8, energy: 4 },
      outcome: '小灯串亮起瞬间有了 Gezellig 的感觉，情绪成功稳住。',
    },
    right: {
      label: '拉上窗帘提前钻被窝刷手机',
      delta: { money: 6, sanity: -16, dutch: -8, energy: 10 },
      outcome: '刷到凌晨两点彻底睡不着，第二天早起感觉灵魂出窍。',
    },
  },
  {
    id: 'wx_heater', cat: 'weather', badge: '🏠 能源账单', tone: 'gold',
    prompt: '室温跌到 15°C，盯着墙上的暖气旋钮，你突然想起去年冬天邻居那张 €380 的燃气补缴单。',
    left: {
      label: '直接拧到 21°C，冷死了谁爱省谁省',
      delta: { money: -20, sanity: 16, dutch: -6, energy: 14 },
      outcome: '屋里暖得像三亚，决定下个月账单来了再由未来的自己承担。',
    },
    right: {
      label: '套三层摇粒绒 + 抱热水袋硬抗',
      delta: { money: 14, sanity: -10, dutch: 10, energy: -12 },
      outcome: '穿成一只企鹅敲键盘，荷兰房东看了直夸你环保意识极强。',
    },
  },
  {
    id: 'wx_sun', cat: 'weather', badge: '☀️ 罕见大晴天', tone: 'gold',
    prompt: '连续阴雨两周后今天突然放晴出太阳！下午 2 点，荷兰同事和同学已经开始陆续翘班去草坪晒太阳。',
    left: {
      label: '合上电脑！立刻冲去运河边晒太阳',
      delta: { money: -8, sanity: 18, dutch: 14, energy: 8 },
      outcome: '你终于悟了荷兰人为什么见太阳就发疯——晒完 20 分钟整个人复活了！',
    },
    right: {
      label: '忍住诱惑，在工位把活卷完',
      delta: { money: 12, sanity: -14, dutch: -10, energy: -10 },
      outcome: '等你 18:00 干完出门，天又阴了，还刮起了熟悉的妖风。',
    },
  },
  {
    id: 'wx_poncho', cat: 'weather', badge: '🌧️ 骑行装备', tone: 'blue',
    prompt: '室友强烈安利你买一件 €45 的荷兰专业防水骑行雨衣，说能拯救未来三年的冬天。',
    left: {
      label: '咬牙拿下，装备党永不吃亏',
      delta: { money: -16, sanity: 10, dutch: 12, energy: 14 },
      outcome: '穿上瞬间变身海港雨衣战神，连裤脚都不湿了！',
    },
    right: {
      label: '太贵了，Action €2 一次性雨衣凑合',
      delta: { money: 8, sanity: -10, dutch: 4, energy: -14 },
      outcome: '骑到半路雨衣鼓成一颗巨型塑料气球，风阻直接翻倍。',
    },
  },
  {
    id: 'wx_spring_snow', cat: 'weather', badge: '🌧️ 魔幻气候', tone: 'blue',
    prompt: '明明昨天还能穿卫衣吃冰淇淋，今天早上一推窗外面居然飘起了大雪。',
    left: {
      label: '翻出箱底羽绒服认真叠穿',
      delta: { money: 0, sanity: 6, dutch: 8, energy: 10 },
      outcome: '在荷兰永远不要把羽绒服收进真空袋，哪怕已经是四月。',
    },
    right: {
      label: '为了穿搭好看硬穿风衣出门',
      delta: { money: 0, sanity: 8, dutch: -4, energy: -18 },
      outcome: '照片拍得很欧风，晚上回家连打七个喷嚏。',
    },
  },

  // === 🚲 交通修罗场 (7) ===
  {
    id: 'tr_ns_leaves', cat: 'traffic', badge: '🚆 NS 广播', tone: 'gold',
    prompt: '赶着去海牙/阿姆办事，站台突然响起熟悉的叮咚声：「因铁轨上有落叶与信号故障，本趟列车取消」。',
    left: {
      label: '淡定等下一班 + 顺手领延误退票',
      delta: { money: 10, sanity: -10, dutch: 12, energy: -8 },
      outcome: '迟到 40 分钟但成功薅到 NS 延误赔偿，甚至已经开始习惯这种节奏。',
    },
    right: {
      label: '拼车/打车狂奔过去绝不迟到',
      delta: { money: -20, sanity: 10, dutch: 4, energy: 6 },
      outcome: '准时踩点推开门，对方云淡风轻地说：「哦你到了？没事其实晚点来也行。」',
    },
  },
  {
    id: 'tr_ov_forgot', cat: 'traffic', badge: '🚆 OV 刷卡提醒', tone: 'clay',
    prompt: '刚走出电车/火车站 500 米，突然一身冷汗——刚才好像忘了刷 OV 卡出站，直接预扣 €20！',
    left: {
      label: '立刻折返跑回站台补刷',
      delta: { money: 12, sanity: -6, dutch: 6, energy: -16 },
      outcome: '气喘吁吁跑回去保住了 €16 血汗钱，顺便完成今日有氧指标。',
    },
    right: {
      label: '懒得跑了，回去填 Uitcheckgemist 申诉',
      delta: { money: -8, sanity: -10, dutch: 10, energy: 6 },
      outcome: '填完一长串荷兰语申诉表，系统提示 5 个工作日内退回差价。',
    },
  },
  {
    id: 'tr_bike_light', cat: 'traffic', badge: '🚲 夜间骑行', tone: 'blue',
    prompt: '天黑骑车回家，突然发现前后车灯都没电了，前面路口隐约站着两位穿反光背心的荷兰警察。',
    left: {
      label: '立刻下车推行，假装路过散步',
      delta: { money: 10, sanity: -6, dutch: 12, energy: -14 },
      outcome: '推着走了一公里保住 €70 罚款，警察还礼貌对你点了点头。',
    },
    right: {
      label: '赌一把拐进小巷加速冲过去',
      delta: { money: -22, sanity: -12, dutch: -6, energy: 4 },
      outcome: '小巷口还有第三位警察在蹲守！喜提 €70 罚款附赠 €9 行政费。',
    },
  },
  {
    id: 'tr_silent_car', cat: 'traffic', badge: '🚆 静音车厢', tone: 'clay',
    prompt: '火车上正和朋友兴高采烈聊八卦，突然发现头顶玻璃赫然印着大大的「STILTE（静音车厢）」，周围四双眼睛正死死盯着你。',
    left: {
      label: '秒切耳语鞠躬道歉，立刻换车厢',
      delta: { money: 0, sanity: -8, dutch: 14, energy: -6 },
      outcome: '社死 10 秒但成功化解杀气，荷兰人对静音车厢的执念比准点率高十倍。',
    },
    right: {
      label: '装没看见，把音量压低继续讲完',
      delta: { money: 0, sanity: -14, dutch: -18, energy: 4 },
      outcome: '对面大叔直接指着玻璃说了句极其清晰的「Dit is een stiltecoupé!」，全场空气凝固。',
    },
  },
  {
    id: 'tr_bike_towed', cat: 'traffic', badge: '🚲 车站停放', tone: 'clay',
    prompt: '赶火车把自行车顺手锁在了车站白线外，晚上回来发现原地空空如也——被市政拖车清走了！',
    left: {
      label: '坐公交去郊区车场交 €25 赎回',
      delta: { money: -14, sanity: -10, dutch: 10, energy: -12 },
      outcome: '在一千辆长得一模一样的黑车里找到爱车，顺便学会了新词 Fietsdepot。',
    },
    right: {
      label: '不要了！去二手群花 €45 再买一辆',
      delta: { money: -20, sanity: 8, dutch: 4, energy: 6 },
      outcome: '喜提新座驾，结果骑出 200 米发现刹车是倒蹬脚刹，差点飞进运河。',
    },
  },
  {
    id: 'tr_tram_track', cat: 'traffic', badge: '🚲 城市骑行', tone: 'sage',
    prompt: '雨后路面湿滑，骑车横穿有轨电车轨道时前轮一滑，眼看车轮就要卡进铁轨缝里！',
    left: {
      label: '急打大角度垂直跨过去',
      delta: { money: 0, sanity: 8, dutch: 12, energy: -8 },
      outcome: '教科书级躲避！在荷兰学骑车第一课：永远不要斜着切进电车轨道。',
    },
    right: {
      label: '猛捏前刹原地硬停',
      delta: { money: -8, sanity: -12, dutch: 4, energy: -16 },
      outcome: '人和车一起在马路上来了个优雅劈叉，热心路人把你拉起来问「Gaat het?」',
    },
  },
  {
    id: 'tr_ns_dal', cat: 'traffic', badge: '🚆 通勤省钱', tone: 'gold',
    prompt: '算了一笔通勤账，纠结要不要开 €5.95/月的 NS Dal Voordeel（非高峰 6 折卡）。',
    left: {
      label: '立刻开通！避开早高峰 9 点后再出门',
      delta: { money: 16, sanity: 8, dutch: 10, energy: 4 },
      outcome: '周末去阿姆和鹿特丹直接省出一顿火锅钱，从此养成卡点 09:01 进站的绝技。',
    },
    right: {
      label: '懒得研究套餐，每次直接刷银行卡',
      delta: { money: -16, sanity: 6, dutch: -6, energy: 6 },
      outcome: '月底一看银行流水，光火车票就刷掉了 €140，痛定思痛。',
    },
  },

  // === 🩺 家庭医生 (6) ===
  {
    id: 'med_para', cat: 'health', badge: '🩺 Huisarts', tone: 'sage',
    prompt: '发烧 38.8° 嗓子像吞刀片，好不容易约上家庭医生，医生听完症状微笑着吐出那个魔咒：Paracetamol。',
    left: {
      label: '微笑点头回家吞片 + 猛喝热水',
      delta: { money: 8, sanity: -10, dutch: 14, energy: -12 },
      outcome: '医生欣慰地夸你很懂荷兰医疗体系，顺手送了你一句真诚的「Beterschap!」。',
    },
    right: {
      label: '认真列清单坚持要求查血常规',
      delta: { money: -12, sanity: -6, dutch: 6, energy: 16 },
      outcome: '靠极度详细的症状描述成功说服医生开了检查单，心里踏实了一大截！',
    },
  },
  {
    id: 'med_wait2w', cat: 'health', badge: '🩺 诊所前台', tone: 'sage',
    prompt: '脚踝扭伤肿成馒头，打电话给诊所挂号，助理小姐姐温柔告知：「最早的号排在 11 天后周四上午哦」。',
    left: {
      label: '淡定接受，自己去 Etos 买冰袋护踝',
      delta: { money: -10, sanity: -8, dutch: 10, energy: -10 },
      outcome: '果然等到第 11 天去复诊时，脚踝已经靠自愈能力好得差不多了。',
    },
    right: {
      label: '强调剧痛走不动，争取当天急诊加号',
      delta: { money: -6, sanity: 6, dutch: 8, energy: 14 },
      outcome: '用最诚恳的语气拿下当天下午加号，学会了在荷兰看病千万别说“还行”。',
    },
  },
  {
    id: 'med_eigen', cat: 'health', badge: '🩺 医保账单', tone: 'clay',
    prompt: '做完一次小检查三个月后，医保 App 突然弹出一条冷冰冰的账单：扣除年度自付额 Eigen risico €185。',
    left: {
      label: '含泪一次性付清，破财消灾',
      delta: { money: -18, sanity: -10, dutch: 10, energy: 6 },
      outcome: '终于切身理解了什么叫“荷兰基础医保先自己掏 €385 才开始报销”。',
    },
    right: {
      label: '申请 6 期免息分期慢慢还',
      delta: { money: -8, sanity: 6, dutch: 12, energy: 0 },
      outcome: '月供压力瞬间变小，还能顺手查清自己有没有资格领医疗补贴 Zorgtoeslag！',
    },
  },
  {
    id: 'med_dentist', cat: 'health', badge: '🦷 荷兰牙医', tone: 'clay',
    prompt: '牙齿隐隐作痛，一查自己买的基础医保居然不含牙科，在荷兰补颗牙起步就要 €150+。',
    left: {
      label: '长痛不如短痛，立刻约本地牙医',
      delta: { money: -20, sanity: 10, dutch: 8, energy: 14 },
      outcome: '账单让人肉痛，但半小时无痛修好牙后觉得这钱花得值！',
    },
    right: {
      label: '先买消炎漱口水，赌回国前不发作',
      delta: { money: 10, sanity: -12, dutch: 0, energy: -16 },
      outcome: '接下来三天连最爱的炸鸡和华夫饼都不敢用力咬。',
    },
  },
  {
    id: 'med_phone_triage', cat: 'health', badge: '📞 电话分诊', tone: 'sage',
    prompt: '早上 08:01 准点抢打诊所电话，先听 3 分钟荷语语音导航：「按 1 紧急情况，按 2 续药，按 3 预约……」。',
    left: {
      label: '死磕听完荷语菜单按对键',
      delta: { money: 0, sanity: -6, dutch: 16, energy: -6 },
      outcome: '不仅成功接通，感觉自己 DUO A2 听力瞬间进化了两个档次！',
    },
    right: {
      label: '放弃电话，直接上诊所官网 App 留言',
      delta: { money: 0, sanity: 10, dutch: 8, energy: 6 },
      outcome: '发完消息两小时后助理回电约好时间，社恐人士大胜利！',
    },
  },
  {
    id: 'med_vitd', cat: 'health', badge: '🩺 冬季续命', tone: 'gold',
    prompt: '连续三周没见过太阳，整天困得像考拉，老荷友语重心长地问你：「你今天吃维 D 了吗？」',
    left: {
      label: '立刻去 Kruidvat 囤 1+1 维 D 和鱼油',
      delta: { money: -10, sanity: 12, dutch: 10, energy: 14 },
      outcome: '趁着 1+1 gratis 囤了两罐，心理作用加真有效，精气神立刻回来一半。',
    },
    right: {
      label: '靠一天三杯美式硬撑',
      delta: { money: -12, sanity: -8, dutch: 4, energy: -14 },
      outcome: '下午四点心率 120 但眼皮依然打架，晚上成功失眠。',
    },
  },

  // === 🛒 超市吃喝 (7) ===
  {
    id: 'shop_zegels', cat: 'shop', badge: '🛒 AH 收银台', tone: 'blue',
    prompt: '超市结账刚扫完最后一件菜，收银员突然以 2 倍速灵魂发问：「Spaar je zegels?」后面已经排了五个荷兰人。',
    nlPhrase: { nl: 'Spaar je zegels?', zh: '攒超市印花吗？', tip: '微笑回一句「Nee hoor, dank je!」直接丝滑过关。' },
    left: {
      label: '微笑秒回「Nee hoor, dank je!」',
      delta: { money: 6, sanity: 10, dutch: 16, energy: 4 },
      outcome: '收银员秒懂微笑放行！这句救命回话你用得比本地人还自然。',
    },
    right: {
      label: '愣住一秒胡乱点头「Ja!」',
      delta: { money: -10, sanity: -8, dutch: 4, energy: 0 },
      outcome: '莫名其妙花钱买了一堆买锅电子印花，到现在都不知道怎么兑换。',
    },
  },
  {
    id: 'shop_2e', cat: 'shop', badge: '🛒 超市数学题', tone: 'gold',
    prompt: '看见货架贴着大红签「2e halve prijs」，正准备冲过去拿两盒，突然想起这不是买一送一而是第二件半价（75 折）。',
    nlPhrase: { nl: '2e halve prijs', zh: '第二件半价（合计 75 折）', tip: '只有写「1+1 gratis」才是真正的买一送一。' },
    left: {
      label: '冷静只买刚需，绝不被促销牵着走',
      delta: { money: 14, sanity: 8, dutch: 10, energy: 0 },
      outcome: '成功避开消费主义陷阱，省下的钱留着买真 1+1 gratis！',
    },
    right: {
      label: '算了都拿了，顺手再来一盒 Stroopwafel',
      delta: { money: -14, sanity: 14, dutch: 6, energy: 8 },
      outcome: '刚拆封五分钟干掉四片焦糖华夫饼，快乐是真快乐。',
    },
  },
  {
    id: 'shop_statiegeld', cat: 'shop', badge: '🛒 退瓶机器', tone: 'sage',
    prompt: '攒了半个月一大袋易拉罐来退押金（Statiegeld），结果有三个罐子被压扁了，机器反复吐出来拒绝识别。',
    left: {
      label: '当场徒手把易拉罐捏回圆柱形',
      delta: { money: 10, sanity: -6, dutch: 12, energy: -8 },
      outcome: '一番精湛手工修复后竟然全扫进去了！喜提 €2.85 抵扣小票！',
    },
    right: {
      label: '懒得纠结，直接扔旁边回收桶走人',
      delta: { money: -6, sanity: 10, dutch: -4, energy: 6 },
      outcome: '花 €0.45 买了份体面和好心情，下次绝不把空罐子压扁了。',
    },
  },
  {
    id: 'shop_6pm', cat: 'shop', badge: '🛒 关门速度', tone: 'clay',
    prompt: '周五下班 17:55 满怀期待冲向市中心商场买双新鞋，刚走到门口看见店员已经微笑着拉下了卷帘门。',
    left: {
      label: '接受现实，顺路去吃一份现炸 Kibbeling',
      delta: { money: -10, sanity: 16, dutch: 12, energy: 8 },
      outcome: '刚出锅的炸鳕鱼蘸蒜泥酱香迷糊了，瞬间原谅荷兰商场六点关门！',
    },
    right: {
      label: '气不过，回家打开网购狂刷两小时',
      delta: { money: -16, sanity: -8, dutch: 0, energy: -6 },
      outcome: '下单三件衣服，下周还得再和 PostNL 快递小哥玩捉迷藏。',
    },
  },
  {
    id: 'shop_sandwich', cat: 'shop', badge: '🥪 午餐修罗场', tone: 'gold',
    prompt: '中午办公室大家准时掏出两片冷面包夹一块芝士配冰牛奶，你看着自己空空的胃陷入沉思。',
    left: {
      label: '入乡随俗啃一天冷三明治省钱',
      delta: { money: 14, sanity: -14, dutch: 14, energy: -8 },
      outcome: '荷兰同事投来赞许目光，但你的中国胃在下午三点发出绝望抗议。',
    },
    right: {
      label: '绝不妥协！去亚超买材料炖锅热汤面',
      delta: { money: -12, sanity: 18, dutch: -4, energy: 14 },
      outcome: '一口热汤下肚灵魂归位，连带着下午干活效率翻倍！',
    },
  },
  {
    id: 'shop_35off', cat: 'shop', badge: '🛒 晚间扫货', tone: 'sage',
    prompt: '晚上 19:55 逛超市，正好撞见店员开始给牛排、三文鱼和熟食贴「35% Korting」黄色神贴！',
    left: {
      label: '眼疾手快抢下两盒，今晚加餐！',
      delta: { money: 14, sanity: 14, dutch: 10, energy: 10 },
      outcome: '€4 拿下原价 €7 的大三文鱼，感觉自己像在华尔街精准抄底！',
    },
    right: {
      label: '家里冰箱已经塞满，理性克制走开',
      delta: { money: 8, sanity: -6, dutch: 4, energy: 0 },
      outcome: '走过收银台还是回头望了三眼那盒打折牛排。',
    },
  },
  {
    id: 'shop_hotpot', cat: 'shop', badge: '🍲 思乡时刻', tone: 'clay',
    prompt: '冷雨夜突然极度想吃正宗火锅，算了算去中餐馆人均 €38，自己去东方行买底料大概 €16 但要洗一小时锅。',
    left: {
      label: '约两个朋友在家攒顿 DIY 火锅',
      delta: { money: -12, sanity: 20, dutch: 6, energy: -8 },
      outcome: '满屋子牛油香把荷兰的湿冷彻底驱散，虽然洗锅洗到十一点但超幸福！',
    },
    right: {
      label: '管它呢，直接下馆子犒劳自己',
      delta: { money: -22, sanity: 18, dutch: 0, energy: 10 },
      outcome: '吃得满头大汗爽到飞起，就是刷卡那一下有点手抖。',
    },
  },

  // === 💸 Tikkie 与社交 (7) ===
  {
    id: 'soc_tikkie135', cat: 'social', badge: '💸 Tikkie 通知', tone: 'plum',
    prompt: '同事请你吃了一根烤肠和半杯可乐，你刚回到家 3 分钟，手机叮咚一声收到对方发来的 €1.35 Tikkie。',
    left: {
      label: '秒付并礼貌回一句「Thanks! Was lekker」',
      delta: { money: -6, sanity: -10, dutch: 18, energy: 0 },
      outcome: '在荷兰 AA 到小数点后两位不是抠门而是边界感——你已领悟精髓！',
    },
    right: {
      label: '礼尚往来，反手给他发 €0.50 茶叶费',
      delta: { money: 4, sanity: 16, dutch: -14, energy: 0 },
      outcome: '对方居然真在 10 秒内把 €0.50 付了，还夸你非常透明高效……',
    },
  },
  {
    id: 'soc_birthday', cat: 'social', badge: '🎂 荷兰生日会', tone: 'gold',
    prompt: '第一次受邀去荷兰朋友家过生日，推开门发现二十号人沿客厅墙根围坐成一整圈，手里各端一小碟蛋糕。',
    nlPhrase: { nl: 'Gefeliciteerd!', zh: '恭喜！（生日必说）', tip: '荷兰生日要连寿星的爸妈、兄弟姐妹、甚至狗都挨个恭喜一遍。' },
    left: {
      label: '鼓起勇气顺时针和全圈人握手说 Gefeliciteerd',
      delta: { money: -6, sanity: -8, dutch: 20, energy: -10 },
      outcome: '连寿星二舅妈都被你恭喜到了，全场夸你太懂荷兰礼仪！',
    },
    right: {
      label: '只在门口祝寿星快乐，然后找角落干饭',
      delta: { money: -6, sanity: 12, dutch: -12, energy: 6 },
      outcome: '保住了宝贵的社交电量，就是全程和角落那盆绿植相依为命。',
    },
  },
  {
    id: 'soc_calendar', cat: 'social', badge: '📅 荷兰式约饭', tone: 'blue',
    prompt: '你兴冲冲问荷兰朋友「这周末有空一起喝咖啡吗？」，对方掏出日历认真翻了半天：「下个月 19 号周四 15:30 怎么样？」',
    left: {
      label: '掏出 Google Calendar 认真锁死那个时段',
      delta: { money: 0, sanity: -8, dutch: 16, energy: 4 },
      outcome: '从此你也有了提前三周排日程的习惯，成了真正的在荷日程管理大师。',
    },
    right: {
      label: '算了，转头在荷包发个「今晚喝一杯」搭子局',
      delta: { money: -8, sanity: 18, dutch: 8, energy: 4 },
      outcome: '半小时凑齐两位同城荷友，今晚直接快乐吃上炸鸡喝上酒！',
    },
  },
  {
    id: 'soc_direct', cat: 'social', badge: '💬 荷兰式直球', tone: 'clay',
    prompt: '展示刚做完的方案，荷兰同事毫无铺垫来了一句：「我觉得你第二页逻辑完全不通，重做比较好。」',
    left: {
      label: '深呼吸明白对方只对事不对人，当场讨论改法',
      delta: { money: 8, sanity: -8, dutch: 18, energy: -6 },
      outcome: '讨论完对方立刻笑眯眯夸你「Goed gedaan!」，直球文化通关！',
    },
    right: {
      label: '表面微笑，内心反复复盘委屈一整晚',
      delta: { money: 0, sanity: -18, dutch: -6, energy: -8 },
      outcome: '其实人家下班五分钟就忘了，只有你一个人内耗到凌晨。',
    },
  },
  {
    id: 'soc_borrel', cat: 'social', badge: '🍺 周五 VrijMiBo', tone: 'gold',
    prompt: '周五下午 16:30 单位/学院开始免费啤酒加炸肉丸（Bitterballen），大家端着酒杯聊得热火朝天。',
    left: {
      label: '端杯饮料留下来聊半小时，顺便炫几颗肉丸',
      delta: { money: 6, sanity: 10, dutch: 16, energy: -8 },
      outcome: '小心！第一口咬下去差点被滚烫内馅烫到舌头，但成功混熟了两位新朋友。',
    },
    right: {
      label: '拿一颗肉丸秒闪，17:00 准点回家躺平',
      delta: { money: 0, sanity: 12, dutch: -10, energy: 14 },
      outcome: '五点半已经在家换上睡衣，快乐是自己的！',
    },
  },
  {
    id: 'soc_help_move', cat: 'social', badge: '🤝 邻里互助', tone: 'sage',
    prompt: '同城微信群里有人急借一把电钻装 IKEA 书架，承诺请喝一杯奶茶，正好你柜子里躺着一把吃灰的电钻。',
    left: {
      label: '顺路借给对方，顺便搭把手',
      delta: { money: 4, sanity: 16, dutch: 12, energy: -8 },
      outcome: '收获一杯热乎奶茶 + 一个靠谱同城好友，下个月你出国旅游他主动帮你喂猫！',
    },
    right: {
      label: '周末只想宅着，装作没看见群消息',
      delta: { money: 0, sanity: 4, dutch: -8, energy: 10 },
      outcome: '舒舒服服睡了个午觉，就是稍微有点错过交新朋友的机会。',
    },
  },
  {
    id: 'soc_xmas', cat: 'social', badge: '🎄 圣诞假期', tone: 'gold',
    prompt: '12 月快到了，你计划圣诞放假出门玩一周，但家里的猫和满阳台绿植还没找到人照看。',
    left: {
      label: '提前和同城荷友约好「假期互换照看」',
      delta: { money: 14, sanity: 14, dutch: 12, energy: -6 },
      outcome: '零花费解决猫主子吃饭问题，顺便约好了回来一起逛圣诞市集！',
    },
    right: {
      label: '花 €22/天请专业宠物上门寄养',
      delta: { money: -20, sanity: 14, dutch: 4, energy: 8 },
      outcome: '每天收到高清吸猫返图非常安心，就是旅游预算瞬间缩水一大截。',
    },
  },

  // === 🏠 租房与市政 (7) ===
  {
    id: 'home_trash', cat: 'housing', badge: '🗑️ 垃圾分类', tone: 'clay',
    prompt: '拎着两袋垃圾走到楼下地埋桶，发现桶满了塞不进去，旁边地上已经有人放了三个纸箱。',
    left: {
      label: '老实拎回家放阳台，绝不乱扔',
      delta: { money: 10, sanity: -10, dutch: 14, energy: -8 },
      outcome: '第二天听说放纸箱那位因为快递单没撕被市政精准开了 €105 罚单，惊出一身冷汗！',
    },
    right: {
      label: '法不责众，顺手也放在桶旁边',
      delta: { money: -24, sanity: -12, dutch: -12, energy: 6 },
      outcome: '两周后市政寄来一张 €105 罚单——执法人员翻袋子找到了你的旧快递标签！',
    },
  },
  {
    id: 'home_blue_env', cat: 'housing', badge: '✉️ 蓝色信封', tone: 'blue',
    prompt: '回家打开信箱，一眼瞥见那封令全荷兰居民心跳骤停的 Belastingdienst 蓝色大信封！',
    left: {
      label: '手抖着立刻拆开，逐句查字典核对',
      delta: { money: 18, sanity: -6, dutch: 16, energy: -8 },
      outcome: '虚惊一场！！居然是退税通知单——政府给你退回 €260，今晚直接加餐！',
    },
    right: {
      label: '先塞进抽屉假装没看见，周末再说',
      delta: { money: -14, sanity: -14, dutch: -10, energy: 4 },
      outcome: '拖到截止日期后才拆，结果错过补材料期限多交了一笔滞纳金。',
    },
  },
  {
    id: 'home_viewing', cat: 'housing', badge: '🏠 抢房面试', tone: 'plum',
    prompt: '去参加一间 12㎡ 房间的 Hospiteeravond（室友选秀），现场挤了 25 位候选人，大家轮流自我介绍比谁最爱打扫卫生。',
    left: {
      label: '自带小零食，聊美食聊桌游真诚输出',
      delta: { money: -8, sanity: -6, dutch: 16, energy: -12 },
      outcome: '靠真诚和厨艺杀出重围，第二天收到房东消息：房间归你了！',
    },
    right: {
      label: '太窒息了！放弃合租加预算找 Studio',
      delta: { money: -22, sanity: 18, dutch: -4, energy: 10 },
      outcome: '终于拥有独立卫浴和清净生活，但每月房租占掉了大半收入。',
    },
  },
  {
    id: 'home_watertax', cat: 'housing', badge: '🏠 市政账单', tone: 'clay',
    prompt: '刚觉得这个月预算稳了，信箱里突然飞来两张年度市政垃圾税 + 水利税（Waterschapsbelasting），合计 €320。',
    left: {
      label: '查清低收入减免政策（Kwijtschelding）去申请',
      delta: { money: 16, sanity: -8, dutch: 18, energy: -10 },
      outcome: '折腾完 DigiD 和银行流水，居然成功获批减免！这波血赚！',
    },
    right: {
      label: '设成自动分期扣款，眼不见心不烦',
      delta: { money: -16, sanity: 8, dutch: 6, energy: 6 },
      outcome: '每个月默默扣掉一点，换来了清静和不用研究荷兰语官僚表格的自由。',
    },
  },
  {
    id: 'home_ikea', cat: 'housing', badge: '🛋️ 搬家日常', tone: 'sage',
    prompt: '刚从二手群捡漏一张完美书桌，距离你家 3 公里，但你只有一辆普通二八大杠自行车。',
    left: {
      label: '拉上朋友用 Cargo Bike 爆改拉货',
      delta: { money: 14, sanity: 10, dutch: 14, energy: -16 },
      outcome: '路人纷纷投来敬佩目光：恭喜解锁荷兰最高阶搬家成就！',
    },
    right: {
      label: '花 €35 叫辆小货车上门拉走',
      delta: { money: -16, sanity: 12, dutch: 4, energy: 12 },
      outcome: '15 分钟稳稳送进房间，腰和自行车后架双双保住。',
    },
  },
  {
    id: 'home_postnl', cat: 'housing', badge: '📦 PostNL 快递', tone: 'gold',
    prompt: '请假在家苦等了一整天包裹，手机突然叮咚一响：「We hebben je gemist（你不在家），已送去 2 公里外快递点」。',
    left: {
      label: '气鼓鼓骑车去自提点扛回来',
      delta: { money: 0, sanity: -12, dutch: 8, energy: -12 },
      outcome: '扛着大箱子单手骑车回家，从此对 PostNL 的“敲门速度”彻底死心。',
    },
    right: {
      label: '顺路等明天去超市时一起取，佛系对待',
      delta: { money: 4, sanity: 12, dutch: 10, energy: 6 },
      outcome: '少生一肚子气，第二天顺路轻松取回包裹，心境又升华了一层。',
    },
  },
  {
    id: 'home_market', cat: 'housing', badge: '🌷 周末市集', tone: 'gold',
    prompt: '周六早上老城广场摆起露天 Markt，€3 一大捆郁金香、€2 现烤热华夫饼，阳光刚好洒在运河上。',
    left: {
      label: '花 €12 抱一束鲜花加刚炸好的 Kibbeling',
      delta: { money: -10, sanity: 20, dutch: 12, energy: 10 },
      outcome: '插在窗台的那一瞬间突然觉得：荷兰其实也没那么糟糕嘛！',
    },
    right: {
      label: '只买最便宜的 €2 蔬菜袋，省钱第一',
      delta: { money: 14, sanity: 4, dutch: 8, energy: 4 },
      outcome: '拎回三大袋土豆胡萝卜够吃一周，主打一个务实过日子。',
    },
  },

  // === 🗣️ 荷语突袭彩蛋 (7) ===
  {
    id: 'nl_bakkie', cat: 'dutch', badge: '🗣️ 荷语突袭', tone: 'blue',
    prompt: '荷兰同事走到你工位旁笑眯眯问了一句：「Zullen we straks even een bakkie doen?」',
    nlPhrase: { nl: 'Een bakkie doen', zh: '喝杯咖啡聊两句', tip: 'bakkie = bakje koffie，荷兰职场最常用的拉近关系神器。' },
    left: {
      label: '秒懂！「Leuk! 喝杯咖啡去」',
      delta: { money: 0, sanity: 12, dutch: 18, energy: 6 },
      outcome: '15 分钟咖啡闲聊直接打听到了项目关键内幕，同事直夸你荷语进步飞快！',
    },
    right: {
      label: '听成烤蛋糕，认真回答「我今天没带烤箱」',
      delta: { money: 0, sanity: 6, dutch: -12, energy: 0 },
      outcome: '同事笑到拍桌，顺手科普了一遍 bakkie 就是喝咖啡，气氛意外地还挺欢乐。',
    },
  },
  {
    id: 'nl_kapsalon', cat: 'dutch', badge: '🗣️ 荷语假朋友', tone: 'gold',
    prompt: '鹿特丹朋友神秘兮兮说半夜带你去吃一家顶级「Kapsalon」，你查了词典发现这词意思是……理发店？！',
    nlPhrase: { nl: 'Kapsalon', zh: '理发店 / 荷兰罪恶夜宵盖饭', tip: '底层薯条+烤肉+融化奶酪+蒜酱沙拉，起源于鹿特丹一家理发店老板的点单！' },
    left: {
      label: '勇敢尝试！挖一大勺融化奶酪配烤肉薯条',
      delta: { money: -10, sanity: 18, dutch: 16, energy: -8 },
      outcome: '1800 大卡直接灌顶！虽然罪恶感爆棚，但真香定律永不缺席！',
    },
    right: {
      label: '热量太恐怖，乖乖点一份轻食沙拉',
      delta: { money: -12, sanity: -6, dutch: -6, energy: 12 },
      outcome: '吃着草看对面大快朵颐，体脂率赢了，灵魂输了。',
    },
  },
  {
    id: 'nl_lekker', cat: 'dutch', badge: '🗣️ 荷语突袭', tone: 'sage',
    prompt: '你在楼道里满头大汗搬完一台二手小冰箱，荷兰邻居路过冲你竖起大拇指喊了一句：「Lekker bezig!」',
    nlPhrase: { nl: 'Lekker bezig!', zh: '干得漂亮 / 状态不错！', tip: '荷兰万金油夸奖词，随口回「Dank je, jij ook!」最地道。' },
    left: {
      label: '笑着接梗：「Dank je wel! 顺便一起喝杯茶？」',
      delta: { money: 0, sanity: 14, dutch: 18, energy: -4 },
      outcome: '和邻居瞬间破冰，对方还主动借了你一把六角扳手！',
    },
    right: {
      label: '疑惑：冰箱又不能吃，他为啥说很好吃？',
      delta: { money: 0, sanity: -4, dutch: -8, energy: -4 },
      outcome: '回去一查才知道 lekker 在荷兰不仅指好吃，天气好、效率高、睡觉香全都能 lekker！',
    },
  },
  {
    id: 'nl_normaal', cat: 'dutch', badge: '🗣️ 荷兰哲学', tone: 'plum',
    prompt: '聚会上大家聊到买豪车炫富，荷兰朋友摊手说出那句终极国训：「Doe maar normaal, dan doe je al gek genoeg.」',
    nlPhrase: { nl: 'Doe maar normaal', zh: '平平常常就好（别太张扬）', tip: '荷兰核心文化密码：崇尚低调务实，首相都骑自行车上班。' },
    left: {
      label: '深表认同，晒出自己骑了三年的 €60 二手战车',
      delta: { money: 8, sanity: 10, dutch: 18, energy: 0 },
      outcome: '全场举杯称赞你已经彻底参透荷兰文化的底层代码！',
    },
    right: {
      label: '礼貌微笑，内心默默计划周末去买件好看的新外套',
      delta: { money: -14, sanity: 14, dutch: -4, energy: 4 },
      outcome: '尊重本地文化，但也绝不委屈自己的审美！',
    },
  },
  {
    id: 'nl_gezellig', cat: 'dutch', badge: '🗣️ 荷语突袭', tone: 'gold',
    prompt: '阴雨周末朋友邀你去运河边小酒馆点蜡烛桌游，临走前问你今晚感觉怎么样，全荷兰最加分的一个词是？',
    nlPhrase: { nl: 'Super gezellig!', zh: '太温馨惬意 / 氛围拉满了！', tip: '荷兰人最爱听的最高评价，涵盖温馨、热闹、投缘一切美好氛围。' },
    left: {
      label: '真诚夸一句「Het was super gezellig!」',
      delta: { money: -8, sanity: 16, dutch: 18, energy: -4 },
      outcome: '主人眼睛瞬间发光，当场敲定下个月圣诞局还叫你！',
    },
    right: {
      label: '憋出一句英文「Very efficient party」',
      delta: { money: -8, sanity: 4, dutch: -14, energy: 4 },
      outcome: '全场静默两秒然后爆笑，大家都以为你在讲高阶冷笑话。',
    },
  },
  {
    id: 'nl_fijnedag', cat: 'dutch', badge: '🗣️ 日常口语', tone: 'blue',
    prompt: '面包店老板递给你刚烤好的热羊角包，顺口送上一句「Alstublieft, fijne dag nog!」。',
    nlPhrase: { nl: 'Fijne dag nog!', zh: '祝你今天愉快！', tip: '万能回应「Insgelijks!」（你也是！）一秒变老荷兰。' },
    left: {
      label: '自信甩出高级词：「Dank je, insgelijks!」',
      delta: { money: -4, sanity: 14, dutch: 18, energy: 8 },
      outcome: '老板惊喜地多塞了你一小块试吃奶酪，一整天心情明媚！',
    },
    right: {
      label: '紧张嘴瓢回了一句「Ja, lekker!」',
      delta: { money: -4, sanity: 2, dutch: -6, energy: 6 },
      outcome: '虽然答非所问但反正羊角包确实 lekker，老板依然笑得很慈祥。',
    },
  },
  {
    id: 'nl_hoor', cat: 'dutch', badge: '🗣️ 语气词玄学', tone: 'sage',
    prompt: '帮荷兰同学修好电脑后你说「不用谢」，对方热情回了一句「Dank je wel hoor!」，你心里一惊：加个 hoor 是不是在催我？',
    nlPhrase: { nl: 'Dank je wel hoor!', zh: '真的太谢谢你啦！', tip: '句尾的 hoor 不是凶人，反而像中文里的“呀/啦”，专门用来软化语气！' },
    left: {
      label: '秒懂这是在软化语气，顺手回「Geen probleem hoor!」',
      delta: { money: 0, sanity: 10, dutch: 18, energy: 0 },
      outcome: '连语气助词都能对答如流，距离免考直出永居又近一步！',
    },
    right: {
      label: '心里犯嘀咕，偷偷查了半小时 Reddit 才放心',
      delta: { money: 0, sanity: -8, dutch: 6, energy: -6 },
      outcome: '查完恍然大悟，白白内耗半小时但总算彻底记住这个高频词了。',
    },
  },
];

// === 确定性 PRNG（全端同一天 / 同一随机种子完全一致）===
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str || 'nl')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function amsterdamTodayKey(now = new Date()) {
  return amsterdamInput(now).slice(0, 10);
}

export function dailySeedForDay(dayStr) {
  return `d${String(dayStr || '').replace(/-/g, '')}`;
}

export function parseSeedMeta(seed, now = new Date()) {
  const clean = String(seed || '').trim();
  const m = clean.match(/^d(\d{4})(\d{2})(\d{2})$/);
  if (m) {
    const day = `${m[1]}-${m[2]}-${m[3]}`;
    const today = amsterdamTodayKey(now);
    return {
      seed: clean,
      mode: 'daily',
      day,
      isToday: day === today,
      label: day === today ? `今日剧本 ${Number(m[2])}/${Number(m[3])}` : `${Number(m[2])}/${Number(m[3])} 剧本`,
    };
  }
  const safe = /^r[a-z0-9]{4,8}$/.test(clean) ? clean : '';
  if (safe) {
    return { seed: safe, mode: 'random', day: amsterdamTodayKey(now), isToday: false, label: `随机剧本 #${safe.slice(1).toUpperCase()}` };
  }
  const today = amsterdamTodayKey(now);
  return {
    seed: dailySeedForDay(today),
    mode: 'daily',
    day: today,
    isToday: true,
    label: `今日剧本 ${Number(today.slice(5, 7))}/${Number(today.slice(8, 10))}`,
  };
}

export function randomSurvivalSeed() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let s = 'r';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function getRoleByIdOrCode(val) {
  return SURVIVAL_ROLES.find(r => r.id === val || r.code === val) || SURVIVAL_ROLES[0];
}

// 抽出一局 12 张确定性卡组：保证约 2–3 张荷语彩蛋 + 9–10 张爆笑生活卡，且不连续出现同分类
export function buildSurvivalDeck(seed, count = SURVIVAL_DAYS) {
  const rng = mulberry32(hashSeed(`hebao-nl-survival:${seed}`));
  const dutchPool = seededShuffle(SURVIVAL_CARDS.filter(c => c.cat === 'dutch' || c.nlPhrase), rng);
  const lifePool = seededShuffle(SURVIVAL_CARDS.filter(c => c.cat !== 'dutch' && !c.nlPhrase), rng);

  const dutchTarget = Math.min(3, Math.max(2, Math.round(count * 0.22)));
  const picked = [
    ...dutchPool.slice(0, dutchTarget),
    ...lifePool.slice(0, count - dutchTarget),
  ];
  const shuffled = seededShuffle(picked, rng);

  // 按剩余数量最多的非相邻分类贪心交错排列，保证任意种子均不连续出现同分类
  const buckets = new Map();
  for (const card of shuffled) {
    if (!buckets.has(card.cat)) buckets.set(card.cat, []);
    buckets.get(card.cat).push(card);
  }
  const ordered = [];
  while (ordered.length < shuffled.length) {
    const prevCat = ordered[ordered.length - 1]?.cat;
    const candidates = [...buckets.entries()]
      .filter(([, arr]) => arr.length > 0)
      .sort((a, b) => b[1].length - a[1].length);
    const pick = candidates.find(([cat]) => cat !== prevCat) || candidates[0];
    ordered.push(pick[1].shift());
  }
  return ordered;
}

export function clampStat(val) {
  return Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
}

export function applySurvivalChoice(stats, delta = {}) {
  const next = {
    money: clampStat(stats.money + (delta.money || 0)),
    sanity: clampStat(stats.sanity + (delta.sanity || 0)),
    dutch: clampStat(stats.dutch + (delta.dutch || 0)),
    energy: clampStat(stats.energy + (delta.energy || 0)),
  };
  return next;
}

// 检查盘中是否触发提前阵亡或隐藏爆表结局
export function checkMidRunEnding(stats) {
  if (stats.money <= 0) return SURVIVAL_ENDINGS.broke;
  if (stats.sanity <= 0) return SURVIVAL_ENDINGS.emo;
  if (stats.dutch <= 0) return SURVIVAL_ENDINGS.isolated;
  if (stats.energy <= 0) return SURVIVAL_ENDINGS.burnout;
  if (stats.dutch >= 100) return SURVIVAL_ENDINGS.pure_dutch;
  if (stats.money >= 100) return SURVIVAL_ENDINGS.tax_audit;
  return null;
}

// 活过 12 天后按四维表现判定最终通关结局
export function resolveVictoryEnding(stats) {
  const vals = [stats.money, stats.sanity, stats.dutch, stats.energy];
  if (vals.every(v => v >= 52)) return SURVIVAL_ENDINGS.all_rounder;
  if (vals.some(v => v <= 22)) return SURVIVAL_ENDINGS.barely_alive;
  const ranked = [
    { key: 'money', val: stats.money, ending: SURVIVAL_ENDINGS.tikkie_master },
    { key: 'dutch', val: stats.dutch, ending: SURVIVAL_ENDINGS.gezellig_pro },
    { key: 'sanity', val: stats.sanity, ending: SURVIVAL_ENDINGS.zen_survivor },
    { key: 'energy', val: stats.energy, ending: SURVIVAL_ENDINGS.iron_cyclist },
  ].sort((a, b) => b.val - a.val);
  if (ranked[0].val >= 62) return ranked[0].ending;
  return SURVIVAL_ENDINGS.barely_alive;
}

export function isSuccessEnding(endingOrId) {
  const e = typeof endingOrId === 'string' ? SURVIVAL_ENDINGS[endingOrId] : endingOrId;
  return Boolean(e && (e.kind === 'win' || e.kind === 'secret'));
}

export function sanitizeChallengerName(name) {
  return String(name || '').replace(/[\r\n<>]/g, '').trim().slice(0, 12);
}

// 紧凑短链接（微信二维码低密度秒扫 + 动态 OG 卡片）
export function buildSurvivalChallengeUrl({ seed, name = '', days = 0, endingId = '', role = 'student', origin } = {}) {
  const base = origin || resolveSiteOrigin();
  const url = new URL('/play', base);
  if (seed) url.searchParams.set('sim', seed);
  const cleanName = sanitizeChallengerName(name);
  if (cleanName) url.searchParams.set('vs', cleanName);
  if (days > 0) url.searchParams.set('vd', String(Math.min(SURVIVAL_DAYS, Math.max(1, Math.round(days)))));
  if (endingId && SURVIVAL_ENDINGS[endingId]) url.searchParams.set('ve', endingId);
  const r = getRoleByIdOrCode(role);
  if (r?.code) url.searchParams.set('vr', r.code);
  return url.href;
}

export function parseSurvivalChallenge(searchParams, now = new Date()) {
  const params = searchParams instanceof URLSearchParams ? searchParams : new URLSearchParams(searchParams || '');
  const rawSim = params.get('sim');
  const rawVs = sanitizeChallengerName(params.get('vs'));
  const rawVd = Number(params.get('vd'));
  const rawVe = params.get('ve') || '';
  const rawVr = params.get('vr') || '';
  const meta = parseSeedMeta(rawSim, now);
  const ending = SURVIVAL_ENDINGS[rawVe] || null;
  const hasChallenger = Boolean(ending && Number.isFinite(rawVd) && rawVd >= 1);
  return {
    ...meta,
    hasExplicitSim: Boolean(rawSim),
    challenger: hasChallenger ? {
      name: rawVs || '好友',
      days: Math.min(SURVIVAL_DAYS, Math.max(1, Math.round(rawVd))),
      ending,
      role: getRoleByIdOrCode(rawVr),
    } : null,
  };
}

export function compareSurvivalRuns(mine, challenger) {
  if (!challenger) return null;
  const myWin = isSuccessEnding(mine.ending);
  const theirWin = isSuccessEnding(challenger.ending);
  const myRank = mine.ending.kind === 'secret' ? 3 : myWin ? 2 : 1;
  const theirRank = challenger.ending.kind === 'secret' ? 3 : theirWin ? 2 : 1;
  const cname = challenger.name || '好友';

  if (myRank !== theirRank) {
    if (myRank > theirRank) {
      return {
        outcome: 'win',
        headline: `反杀成功！你赢了${cname}`,
        subline: mine.ending.kind === 'secret'
          ? `你触发隐藏结局【${mine.ending.title}】，直接碾压${cname}（${challenger.days}天·${challenger.ending.title}）`
          : `你稳稳通关【${mine.ending.title}】，${cname}在第 ${challenger.days} 天阵亡`,
      };
    }
    return {
      outcome: 'lose',
      headline: `惜败给${cname}，再活一局反杀！`,
      subline: `${cname}拿下了【${challenger.ending.title}】，你在第 ${mine.days} 天触发【${mine.ending.title}】`,
    };
  }
  if (mine.days > challenger.days) {
    return {
      outcome: 'win',
      headline: `赢了${cname} ${mine.days - challenger.days} 天！`,
      subline: `你撑到第 ${mine.days} 天，${cname}在第 ${challenger.days} 天就撑不住了`,
    };
  }
  if (mine.days < challenger.days) {
    return {
      outcome: 'lose',
      headline: `比${cname}少活了 ${challenger.days - mine.days} 天`,
      subline: `${cname}活到第 ${challenger.days} 天（${challenger.ending.title}），换个身份再来一局！`,
    };
  }
  return {
    outcome: 'tie',
    headline: myWin ? `和${cname}双双通关！` : `和${cname}同在第 ${mine.days} 天阵亡！`,
    subline: myWin
      ? `都是狠人！你解锁【${mine.ending.title}】，${cname}解锁【${challenger.ending.title}】`
      : `难兄难弟：你栽在【${mine.ending.title}】，${cname}栽在【${challenger.ending.title}】`,
  };
}

export function buildSurvivalShareCopy({ seed, name = '', days, ending, role, lastCard, vsComparison, origin, now = new Date() }) {
  const meta = parseSeedMeta(seed, now);
  const url = buildSurvivalChallengeUrl({ seed: meta.seed, name, days, endingId: ending.id, role: role.id, origin });
  const who = sanitizeChallengerName(name) || '我';
  const status = ending.kind === 'secret'
    ? `触发隐藏结局【${ending.title}】`
    : ending.kind === 'win'
      ? `活过全部 ${SURVIVAL_DAYS} 天通关，获封【${ending.title}】`
      : `撑到第 ${days}/${SURVIVAL_DAYS} 天阵亡，死因：【${ending.title}】`;
  const pkLine = vsComparison ? `⚔️ ${vsComparison.headline}\n` : '';
  const straw = lastCard?.prompt ? `💥 关键事件：${lastCard.prompt.slice(0, 38)}${lastCard.prompt.length > 38 ? '…' : ''}\n` : '';
  return `🇳🇱 《在荷生存模拟器 · ${meta.label}》\n${who}用「${role.badge}${role.name}」${status}！\n${pkLine}${straw}60 秒同剧本 PK，看你在荷兰能活几天 👉 ${url}`;
}
