// 《运河骗子酒馆》共享规则常量与房间链接工具（前后端通用，零 DOM 依赖）
import { resolveSiteOrigin } from './site-config.js';

export const TAVERN_MAX_PLAYERS = 4;
export const TAVERN_MIN_PLAYERS = 2;
export const TAVERN_HAND_SIZE = 5;
export const TAVERN_MAX_PLAY = 3;
export const TAVERN_CHAMBERS = 6;

export const TAVERN_CARDS = {
  tulip: {
    id: 'tulip',
    name: '郁金香',
    short: '郁金香',
    en: 'TULIP',
    count: 6,
    color: '#C25637',
    bg: '#FFF4F0',
    border: '#E9B9A9',
  },
  bike: {
    id: 'bike',
    name: '自行车',
    short: '自行车',
    en: 'FIETS',
    count: 6,
    color: '#1C4B8F',
    bg: '#EFF5FE',
    border: '#B8CEF0',
  },
  cheese: {
    id: 'cheese',
    name: '奶酪',
    short: '奶酪',
    en: 'KAAS',
    count: 6,
    color: '#B87D14',
    bg: '#FFF8E6',
    border: '#E9D195',
  },
  crown: {
    id: 'crown',
    name: '国王王冠',
    short: '王冠',
    en: 'WILD',
    count: 2,
    wild: true,
    color: '#7C4DFF',
    bg: '#F4F0FF',
    border: '#CBB9FA',
  },
};

export const TAVERN_TARGETS = ['tulip', 'bike', 'cheese'];

export const TAVERN_TAUNTS = [
  { id: 'bluff', text: '你绝对在吹牛！' },
  { id: 'lekker', text: '这波很 Lekker' },
  { id: 'drop', text: '信你我就喝黑甘草' },
  { id: 'ns', text: '快出啊 NS 都发车了' },
  { id: 'calm', text: '稳如老狗' },
  { id: 'heart', text: '心跳停了！' },
];

export const SAFE_DRINKS = [
  '热可可（加奶油）',
  '冰镇苹果汁',
  '运河薄荷茶',
  '无糖苏打水',
  '温热全脂牛奶',
];

export const BOT_ROSTER = [
  { name: 'AI·运河老千', avatar: '🎩' },
  { name: 'AI·阿姆酒保', avatar: '🍺' },
  { name: 'AI·奶酪狐狸', avatar: '🦊' },
];

export const PLAYER_AVATARS = ['🌷', '🚲', '🧀', '🦁', '⛵', '🎩', '🦊', '🍻'];

export const RANDOM_ALIASES = [
  '运河牌圣', '郁金香侠', '阿姆赌神', '单车老千',
  '奶酪猎手', '代村狠人', '风车牌王', '鹿城酒客',
];

export function sanitizeRoomCode(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function sanitizePlayerName(name) {
  return String(name || '').replace(/[\r\n<>]/g, '').trim().slice(0, 12);
}

export function tavernRoomLink(code, origin) {
  const base = origin || resolveSiteOrigin();
  const url = new URL('/play', base);
  const clean = sanitizeRoomCode(code);
  if (clean) url.searchParams.set('room', clean);
  return url.href;
}

export function tavernInviteCopy({ code, hostName = '好友', playerCount = 1, maxPlayers = TAVERN_MAX_PLAYERS, origin } = {}) {
  const clean = sanitizeRoomCode(code);
  const url = tavernRoomLink(clean, origin);
  const who = sanitizePlayerName(hostName) || '我';
  const need = Math.max(1, maxPlayers - playerCount);
  return [
    `🃏 【运河骗子酒馆】${who} 开了一桌实时吹牛牌（${playerCount}/${maxPlayers} 人，还差 ${need} 人）！`,
    `🌷郁金香 / 🚲自行车 / 🧀奶酪 / 👑万能王冠 — 谁吹牛谁喝黑甘草盲盒！`,
    `🔑 房间号：${clean} · 点链接 3 秒进房开打 👉 ${url}`,
  ].join('\n');
}

export function tavernResultCopy({ code, winnerName = '', round = 1, players = [], origin } = {}) {
  const clean = sanitizeRoomCode(code);
  const url = tavernRoomLink(clean, origin);
  const winner = sanitizePlayerName(winnerName) || '本桌赌神';
  const line = players
    .map(p => `${p.name}${p.alive ? '👑' : '🤢'}`)
    .join(' · ');
  return [
    `👑 【运河骗子酒馆战报】${winner} 活到最后，成为本桌运河赌神（激战 ${round} 轮）！`,
    line ? `牌桌战况：${line}` : '',
    `不服来战！点链接进房原班人马开下一局 👉 ${url}`,
  ].filter(Boolean).join('\n');
}
