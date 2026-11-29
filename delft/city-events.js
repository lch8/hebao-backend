// Editorial picks, checked against the linked official sources on 2026-11-11.
// All timestamps include Amsterdam's UTC offset. Update dates, prices and source
// together; the UI hides past starts rather than recycling old events.
export const CITY_EVENTS_CHECKED = '2026-11-11';
export const CITY_AGENDA_URL = 'https://www.indelft.nl/nl/uitagenda/uitagenda-delft';
export const cities = {
  delft: 'Delft',
  'den-haag': 'Den Haag',
  rotterdam: 'Rotterdam',
  amsterdam: 'Amsterdam',
  utrecht: 'Utrecht',
  eindhoven: 'Eindhoven',
};
export const SOUTH_HOLLAND_CITIES = ['delft', 'den-haag', 'rotterdam'];
export const cityLabels = {
  'zuid-holland': '南荷兰省（Delft·海牙·鹿特丹）',
  ...cities,
  all: '全部荷兰城市',
};

export const cityEvents = [
  {
    city: 'delft', id: 'mirror-2026-11-12', summary: '杂技、舞蹈与现场音乐', fee: '€34.50 · 学生 €32.50', category: '舞台', tone: 'clay',
    title: 'The Mirror · 当代杂技与舞蹈', originalTitle: 'Gravity & Other Myths',
    startsAt: '2026-11-12T20:15:00+01:00',
    place: 'Theater de Veste · Vesteplein 1', price: '普通票 €34.50 · 学生票 €32.50',
    description: '澳大利亚团队把高空杂技、舞蹈与现场音乐搬上舞台。想看一场视觉感强的演出，可以从这里开始。',
    sourceName: 'Theater de Veste',
    sourceUrl: 'https://www.theaterdeveste.nl/programma/the-mirror-13dy',
    checkedOn: CITY_EVENTS_CHECKED,
  },
  {
    city: 'delft', id: 'bonavox-2026-11-14', summary: 'U2 经典曲目的现场演出', fee: '€15', category: '音乐', tone: 'blue',
    title: 'Bonavox · U2 致敬现场', originalTitle: 'U2 Tribute by Bonavox',
    startsAt: '2026-11-14T21:00:00+01:00',
    place: 'Cultuurlab · Brabantse Turfmarkt 9', price: '€15',
    description: '在市中心听一晚熟悉的摇滚旋律。Bonavox 用 U2 的经典曲目，庆祝这支乐队成立 50 周年。',
    sourceName: 'Delft 官方活动日历',
    sourceUrl: 'https://www.indelft.nl/nl/uitagenda/uitagenda-delft/3553766753/u2-tribute-by-bonavox',
    checkedOn: CITY_EVENTS_CHECKED,
  },
  {
    city: 'delft', id: 'cello-2026-11-15', summary: 'Jurre Koopmans 独奏，含咖啡或茶', fee: '€23.50 · 学生 €15', category: '音乐', tone: 'sage',
    title: '周日早场 · 大提琴音乐会', originalTitle: 'Jurre Koopmans · Zondagochtendconcert',
    startsAt: '2026-11-15T11:30:00+01:00',
    place: 'Theater de Veste · Vesteplein 1', price: '普通票 €23.50 · 学生票 €15',
    description: '听 Cello Biënnale 比赛获奖者 Jurre Koopmans 演奏。适合给周日留一段安静的时间，票价含一杯咖啡或茶。',
    sourceName: 'Theater de Veste',
    sourceUrl: 'https://www.theaterdeveste.nl/programma/zondagochtendconcert-5ywd',
    checkedOn: CITY_EVENTS_CHECKED,
  },
  {
    city: 'delft', id: 'forest-2026-11-20', summary: '两小时森林导览，需预约', fee: '€15.50', category: '户外', tone: 'sage',
    title: '跟着护林员走进 Abtswoudse Bos', originalTitle: 'Met de boswachter door het Abtswoudse bos',
    startsAt: '2026-11-20T13:30:00+01:00', endsAt: '2026-11-20T15:30:00+01:00',
    place: 'Tanthofdreef 停车场 · Delft', price: '€15.50 · 需预约',
    description: '两小时森林导览，了解树木和生物多样性。路线会离开步道，请穿适合户外的衣物，并在报名页确认导览语言。',
    sourceName: 'Staatsbosbeheer',
    sourceUrl: 'https://www.staatsbosbeheer.nl/uit-in-de-natuur/met-de-boswachter-door-het-abtswoudse-bos',
    locationSourceUrl: 'https://www.indelft.nl/nl/uitagenda/uitagenda-delft/4069505649/met-de-boswachter-door-het-abtswoudse-bos',
    checkedOn: CITY_EVENTS_CHECKED,
  },
  {
    city: 'delft', id: 'lichtjesavond-2026-12-08', summary: '老城灯光、音乐与冬日集市', fee: '费用见官方安排', category: '节日', tone: 'gold',
    title: 'Lichtjesavond · Delft 灯光之夜', originalTitle: '29e Lichtjesavond Delft',
    startsAt: '2026-12-08T16:00:00+01:00', endsAt: '2026-12-08T22:00:00+01:00',
    place: 'Delft 老城 · Markt 及周边', price: '各项活动安排见官方页面',
    description: '沿着运河看灯光，逛冬日摊位，听街头演出。老城的圣诞树、音乐与灯光活动，会把这个周二变得特别。',
    sourceName: 'Delft 官方活动日历',
    sourceUrl: 'https://www.indelft.nl/nl/uitagenda/delft-verlicht/lichtjesavond',
    checkedOn: CITY_EVENTS_CHECKED,
  },
];

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function amsterdamInput(value) {
  const p = Object.fromEntries(partsFormatter.formatToParts(new Date(value)).map(p => [p.type, p.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

export function amsterdamInstant(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error('请选择有效日期和时间');
  const wall = Date.parse(value + 'Z');
  for (const hours of [2, 1]) {
    const candidate = new Date(wall - hours * 3600000);
    if (Number.isFinite(candidate.getTime()) && amsterdamInput(candidate) === value) return candidate;
  }
  throw new Error('这个荷兰当地时间不存在，请重新选择（夏令时切换）');
}

const dayNumber = iso => Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / 86400000;
function weekendStart(day) {
  const weekday = new Date(day * 86400000).getUTCDay();
  return day + (weekday === 0 ? -1 : 6 - weekday);
}

export function weekendLabel(now) {
  const saturday = weekendStart(dayNumber(amsterdamInput(now)));
  const start = new Date(saturday * 86400000), end = new Date((saturday + 1) * 86400000);
  const month = date => date.getUTCMonth() + 1;
  return `${month(start)} 月 ${start.getUTCDate()} 日–${month(start) === month(end) ? '' : month(end) + ' 月 '}${end.getUTCDate()} 日`;
}

export function matchesCityScope(eventCity = 'delft', scope = 'all') {
  const normalized = eventCity || 'delft';
  if (!scope || scope === 'all') return true;
  if (scope === 'zuid-holland') return SOUTH_HOLLAND_CITIES.includes(normalized);
  return normalized === scope;
}

export function upcomingCityEvents(events = cityEvents, period = 'all', now = new Date(), city = 'all') {
  const day = dayNumber(amsterdamInput(now)), saturday = weekendStart(day);
  return events.filter(event => {
    if (!matchesCityScope(event.city || 'delft', city)) return false;
    if (Date.parse(event.startsAt) <= now.getTime()) return false;
    const eventDay = dayNumber(amsterdamInput(event.startsAt));
    if (period === 'weekend') return eventDay >= saturday && eventDay <= saturday + 1;
    if (period === 'fortnight') return eventDay >= day && eventDay < day + 14;
    return true;
  }).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

const nearbyCities = {
  delft: ['den-haag', 'rotterdam'],
  'den-haag': ['delft', 'rotterdam'],
  rotterdam: ['delft', 'den-haag'],
  'zuid-holland': ['amsterdam', 'utrecht'],
  amsterdam: ['utrecht'],
  utrecht: ['amsterdam'],
};

export function discoveryFilters(params) {
  if (params.has('event')) return { city: 'all', period: 'all', source: 'community' };
  const city = params.get('city'), period = params.get('period');
  const source = params.get('source');
  const cityList = source === 'city' || (source !== 'community' &&
    (params.has('activity') || params.has('city') || params.has('period')));
  const resolvedSource = cityList ? 'city' : 'community';
  // Cold-start focus: default community invitations aggregate South Holland (Delft + Den Haag + Rotterdam)
  // so visitors don't land on a 0-invite single city, while curated city events still support exact city defaults.
  const defaultCity = resolvedSource === 'community' ? 'zuid-holland' : 'delft';
  const validScope = city === 'all' || city === 'zuid-holland' || Object.hasOwn(cities, city);
  const defaultPeriod = resolvedSource === 'community' ? 'fortnight' : 'weekend';
  return {
    city: validScope ? city : defaultCity,
    period: ['all', 'weekend', 'fortnight'].includes(period) ? period : defaultPeriod,
    source: resolvedSource,
  };
}

export function citySelection(events, period, now, city) {
  const inPeriod = upcomingCityEvents(events, period, now);
  const local = city === 'all' ? inPeriod : inPeriod.filter(event => matchesCityScope(event.city || 'delft', city));
  const nearby = local.length ? [] : inPeriod.filter(event => nearbyCities[city]?.includes(event.city));
  return { local, nearby, inPeriod };
}

export function cityEventDraft(event) {
  const activity = `${event.title} ${event.originalTitle || ''}`;
  let category = '其他';
  if (event.category === '运动' || /滑冰|滑雪|骑行|跑步|schaats/i.test(activity)) category = '运动';
  else if (event.category === '户外' && /散步|徒步|护林员|步行|wandeling|boswachter/i.test(activity)) category = '散步';
  return {
    city: event.city || 'delft',
    title: `一起去：${event.title}`.slice(0, 75),
    category,
    startsAt: amsterdamInput(event.startsAt), place: event.place,
    description: `${event.price}\n活动详情：${event.sourceUrl}`.slice(0, 450),
  };
}

// Add the city only when the venue does not already contain it.
export function eventPlace(event, includeCity = true) {
  const place = String(event.place || '').trim();
  if (event.mode === 'online' || event.city === 'online') {
    if (!place) return includeCity ? '全荷线上' : '线上';
    return /线上/.test(place) ? place : `${includeCity ? '全荷线上' : '线上'} · ${place}`;
  }
  const city = cities[event.city || 'delft'] || '';
  return includeCity && city && !place.toLocaleLowerCase().includes(city.toLocaleLowerCase()) ? `${city} · ${place}` : place;
}

export const HELP_CATEGORIES = ['拼车顺风', '宠物互助', '借物工具', '拼单搭手'];
export const BUDDY_CATEGORIES = ['荷语学习', '游戏开黑', '自习求职', '桌游', '运动', '咖啡', '约饭', '散步', '结伴出游', '其他'];

export function isHelpEvent(event) {
  return Boolean(event && (event.kind === 'help' || HELP_CATEGORIES.includes(event.category)));
}

export function eventScheduleText(event, formatDate) {
  if (event?.scheduleType === 'flexible') {
    const prefix = isHelpEvent(event) ? '时间灵活' : '灵活约伴';
    return event.scheduleNote ? `${prefix} · ${event.scheduleNote}` : `${prefix} · 时间可商量`;
  }
  return typeof formatDate === 'function' ? formatDate(event.startsAt) : String(event?.startsAt || '');
}

export function filterCommunityBuddies(events = [], { mode = 'all', direction = '', period = 'fortnight', city = 'zuid-holland', category = '', now = new Date() } = {}) {
  const day = dayNumber(amsterdamInput(now)), saturday = weekendStart(day);
  const filtered = events.filter(event => {
    if (Date.parse(event.startsAt) <= now.getTime()) return false;
    const isOnline = event.mode === 'online' || event.city === 'online';
    const isHelp = isHelpEvent(event);

    if (mode === 'buddy' && isHelp) return false;
    if (mode === 'help' && !isHelp) return false;
    if (mode === 'online' && !isOnline) return false;
    if (mode === 'offline' && (isOnline || !matchesCityScope(event.city || 'delft', city))) return false;
    if (mode === 'all' || mode === 'buddy' || mode === 'help') {
      if (city === 'online') {
        if (!isOnline) return false;
      } else if (!isOnline && !matchesCityScope(event.city || 'delft', city)) {
        return false;
      }
    }
    if (direction && isHelp && (event.direction === 'offer' ? 'offer' : 'ask') !== direction) return false;
    if (category && event.category !== category) return false;

    const isFlex = event.scheduleType === 'flexible';
    if (period === 'flexible') return isFlex;
    if (period === 'fixed') return !isFlex;
    if (isFlex) {
      if (period === 'weekend') return /周末|周六|周日|随时/i.test(event.scheduleNote || '');
      return true;
    }
    const eventDay = dayNumber(amsterdamInput(event.startsAt));
    if (period === 'weekend') return eventDay >= saturday && eventDay <= saturday + 1;
    if (period === 'fortnight') return eventDay >= day && eventDay < day + 14;
    return true;
  });
  return filtered.sort((a, b) => {
    const aFlex = a.scheduleType === 'flexible' ? 1 : 0;
    const bFlex = b.scheduleType === 'flexible' ? 1 : 0;
    if (aFlex !== bFlex) return aFlex - bFlex;
    return Date.parse(a.startsAt) - Date.parse(b.startsAt);
  });
}

export function eventPosterNote(event) {
  return String(event.description || '').split('\n').filter(line => !/^一起参加 |^活动详情：/.test(line.trim())).join(' ').replace(/https?:\/\/\S+/g, '').trim();
}
