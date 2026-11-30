// 《运河骗子酒馆》服务端权威联机引擎（Edge + Node 通用，零作弊隐藏手牌 + 乐观锁并发 + 荷兰黑甘草6杯轮盘 + AI陪练）
import { sql, ensureSchema } from './_delft-db.js';
import {
  TAVERN_MAX_PLAYERS, TAVERN_MIN_PLAYERS, TAVERN_HAND_SIZE, TAVERN_MAX_PLAY,
  TAVERN_CHAMBERS, TAVERN_CARDS, TAVERN_TARGETS, TAVERN_TAUNTS, SAFE_DRINKS,
  BOT_ROSTER, PLAYER_AVATARS, sanitizeRoomCode, sanitizePlayerName,
} from '../delft/tavern-rules.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ROOM_TTL_MS = 12 * 3600 * 1000;
const REVEAL_HOLD_MS = 2800;
const ROUND_END_HOLD_MS = 2700;
const BOT_THINK_MS = 1250;

function randomInt(max) {
  if (max <= 1) return 0;
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let v;
  do {
    globalThis.crypto.getRandomValues(buf);
    v = buf[0];
  } while (v >= limit);
  return v % max;
}

function randomHex(bytes = 4) {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return [...buf].map(b => b.toString(16).padStart(2, '0')).join('');
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i++) code += ROOM_CODE_CHARS[randomInt(ROOM_CODE_CHARS.length)];
  return code;
}

function buildFreshDeck() {
  const deck = [];
  for (const spec of Object.values(TAVERN_CARDS)) {
    for (let i = 0; i < spec.count; i++) deck.push(spec.id);
  }
  return shuffle(deck);
}

function pushLog(room, text) {
  room.log = [...(room.log || []).slice(-9), { text, at: Date.now() }];
}

function alivePlayers(room) {
  return room.players.filter(p => p.alive);
}

function aliveWithCards(room) {
  return room.players.filter(p => p.alive && p.hand.length > 0);
}

function nextAlivePlayerIdx(room, fromIdx, requireCards = true) {
  const n = room.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIdx + step) % n;
    const p = room.players[idx];
    if (p && p.alive && (!requireCards || p.hand.length > 0)) return idx;
  }
  return -1;
}

export function mustCallLiar(room) {
  if (room.phase !== 'playing' || !room.lastPlay) return false;
  const active = room.players[room.turnIdx];
  if (!active || !active.alive) return false;
  // If no OTHER alive player still holds cards, playing is pointless; current player MUST call LIAR on lastPlay
  const othersWithCards = room.players.filter(p => p.alive && p.id !== active.id && p.hand.length > 0);
  return othersWithCards.length === 0;
}

function scheduleBotIfNeeded(room, now) {
  room.botActAt = 0;
  if (room.phase === 'playing') {
    const cur = room.players[room.turnIdx];
    if (cur?.isBot && cur.alive) room.botActAt = now + BOT_THINK_MS;
  } else if (room.phase === 'penalty' && room.penalty && !room.penalty.drank) {
    const loser = room.players.find(p => p.id === room.penalty.playerId);
    if (loser?.isBot) room.botActAt = now + BOT_THINK_MS + 250;
  }
}

function startNewRound(room, starterId = '', now = Date.now()) {
  const alive = alivePlayers(room);
  if (alive.length <= 1) {
    finishGame(room, alive[0]?.id || '', now);
    return;
  }
  room.round = (room.round || 0) + 1;
  room.phase = 'playing';
  room.targetCard = TAVERN_TARGETS[randomInt(TAVERN_TARGETS.length)];
  room.tableCount = 0;
  room.lastPlay = null;
  room.reveal = null;
  room.penalty = null;
  room.autoAdvanceAt = 0;

  const deck = buildFreshDeck();
  for (const p of room.players) {
    p.hand = p.alive ? deck.splice(0, TAVERN_HAND_SIZE) : [];
  }

  let startIdx = starterId ? room.players.findIndex(p => p.id === starterId && p.alive) : -1;
  if (startIdx < 0) startIdx = room.players.findIndex(p => p.alive);
  room.turnIdx = startIdx;

  const targetName = TAVERN_CARDS[room.targetCard].name;
  pushLog(room, `第 ${room.round} 轮开始！本轮目标牌：${targetName}（王冠可当万能牌）`);
  scheduleBotIfNeeded(room, now);
}

function finishGame(room, winnerId, now) {
  room.phase = 'finished';
  room.winnerId = winnerId || '';
  room.botActAt = 0;
  room.autoAdvanceAt = 0;
  const winner = room.players.find(p => p.id === winnerId);
  if (winner) {
    winner.wins = (winner.wins || 0) + 1;
    pushLog(room, `👑 ${winner.name} 活到最后，成为本桌运河赌神！`);
  }
  room.updatedAt = new Date(now).toISOString();
}

function applyPlayCards(room, player, indices, now) {
  if (room.phase !== 'playing') throw new Error('当前不在出牌阶段');
  if (room.players[room.turnIdx]?.id !== player.id) throw new Error('还没轮到你出牌');
  if (mustCallLiar(room)) throw new Error('对手已出完手牌，本步必须掀桌质疑！');
  if (!Array.isArray(indices) || indices.length < 1 || indices.length > TAVERN_MAX_PLAY) {
    throw new Error(`每次需出 1–${TAVERN_MAX_PLAY} 张牌`);
  }
  const unique = [...new Set(indices.map(Number))];
  if (unique.length !== indices.length || unique.some(i => !Number.isInteger(i) || i < 0 || i >= player.hand.length)) {
    throw new Error('选牌无效，请重新选择');
  }

  // If a previous play wasn't challenged and actually contained a bluff, credit their bluff stat!
  if (room.lastPlay) {
    const wasPreviousBluff = room.lastPlay.cards.some(c => c !== room.targetCard && c !== 'crown');
    if (wasPreviousBluff) {
      const prevPlayer = room.players.find(p => p.id === room.lastPlay.playerId);
      if (prevPlayer) prevPlayer.stats.bluffs = (prevPlayer.stats.bluffs || 0) + 1;
    }
  }

  const sortedDesc = [...unique].sort((a, b) => b - a);
  const played = [];
  for (const idx of sortedDesc) {
    played.push(player.hand.splice(idx, 1)[0]);
  }
  played.reverse();

  room.lastPlay = {
    playerId: player.id,
    playerName: player.name,
    count: played.length,
    cards: played,
    playedAt: now,
  };
  room.tableCount += played.length;
  const targetName = TAVERN_CARDS[room.targetCard].name;
  pushLog(room, `${player.name} 暗扣出了 ${played.length} 张「${targetName}」`);

  // Advance turn to next alive player who still holds cards (if none, current player's next alive player must challenge)
  let nextIdx = nextAlivePlayerIdx(room, room.turnIdx, true);
  if (nextIdx < 0 || room.players[nextIdx].id === player.id) {
    // Edge case: everyone else already has 0 cards; force next alive player to judge or auto-reveal
    nextIdx = nextAlivePlayerIdx(room, room.turnIdx, false);
  }
  room.turnIdx = nextIdx;
  scheduleBotIfNeeded(room, now);
}

function applyCallLiar(room, challenger, now) {
  if (room.phase !== 'playing') throw new Error('当前不能质疑');
  if (room.players[room.turnIdx]?.id !== challenger.id) throw new Error('还没轮到你的回合');
  if (!room.lastPlay) throw new Error('桌上还没有人出牌');

  const accused = room.players.find(p => p.id === room.lastPlay.playerId);
  const cards = room.lastPlay.cards || [];
  const wasLiar = cards.some(c => c !== room.targetCard && c !== 'crown');
  const loser = wasLiar ? accused : challenger;

  if (wasLiar) {
    challenger.stats.caught = (challenger.stats.caught || 0) + 1;
    pushLog(room, `🚨 ${challenger.name} 掀桌抓包成功！${accused.name} 确实在吹牛！`);
  } else {
    pushLog(room, `💥 冤枉好人！${accused.name} 出的全是真牌，${challenger.name} 必须喝一杯！`);
  }

  room.reveal = {
    challengerId: challenger.id,
    challengerName: challenger.name,
    accusedId: accused.id,
    accusedName: accused.name,
    cards,
    targetCard: room.targetCard,
    wasLiar,
    loserId: loser.id,
    loserName: loser.name,
    revealedAt: now,
  };
  room.phase = 'reveal';
  room.botActAt = 0;
  room.autoAdvanceAt = now + REVEAL_HOLD_MS;
}

function promoteRevealToPenalty(room, now) {
  if (room.phase !== 'reveal' || !room.reveal) return false;
  const loser = room.players.find(p => p.id === room.reveal.loserId);
  if (!loser) return false;
  room.phase = 'penalty';
  room.autoAdvanceAt = 0;
  room.penalty = {
    playerId: loser.id,
    playerName: loser.name,
    chambers: TAVERN_CHAMBERS,
    pulledBefore: loser.pulled,
    drank: false,
    hitDrop: false,
    drinkName: '',
    resolvedAt: 0,
  };
  scheduleBotIfNeeded(room, now);
  return true;
}

function applyDrinkPenalty(room, now) {
  if (room.phase === 'reveal') promoteRevealToPenalty(room, now);
  if (room.phase !== 'penalty' || !room.penalty || room.penalty.drank) {
    throw new Error('当前不在喝盲盒惩罚阶段');
  }
  const loser = room.players.find(p => p.id === room.penalty.playerId);
  if (!loser) throw new Error('找不到惩罚玩家');

  const hitDrop = loser.pulled >= loser.bullet;
  loser.pulled = Math.min(TAVERN_CHAMBERS, loser.pulled + 1);
  room.penalty.drank = true;
  room.penalty.hitDrop = hitDrop;
  room.penalty.resolvedAt = now;

  if (hitDrop) {
    loser.alive = false;
    room.penalty.drinkName = '超咸黑甘草糖水 (Drop)';
    pushLog(room, `🤢 ${loser.name} 喝中超咸黑甘草糖水（第 ${loser.pulled}/6 杯），当场出局！`);
    const remaining = alivePlayers(room);
    if (remaining.length <= 1) {
      finishGame(room, remaining[0]?.id || '', now);
      return;
    }
  } else {
    loser.stats.survived = (loser.stats.survived || 0) + 1;
    const drink = SAFE_DRINKS[randomInt(SAFE_DRINKS.length)];
    room.penalty.drinkName = drink;
    pushLog(room, `😮‍💨 呼！${loser.name} 抽到「${drink}」躲过一劫（已喝 ${loser.pulled}/6 杯）`);
  }

  room.phase = 'round_end';
  room.botActAt = 0;
  room.autoAdvanceAt = now + ROUND_END_HOLD_MS;
}

function executeBotStep(room, now) {
  if (room.phase === 'playing') {
    const bot = room.players[room.turnIdx];
    if (!bot?.isBot || !bot.alive) return false;

    if (mustCallLiar(room)) {
      applyCallLiar(room, bot, now);
      return true;
    }

    // Smart probability-based call decision (zero cheating — only sees own hand + public count)
    if (room.lastPlay) {
      const myTruthCount = bot.hand.filter(c => c === room.targetCard || c === 'crown').length;
      const claimed = room.lastPlay.count;
      let callProb = claimed === 3 ? 0.56 : claimed === 2 ? 0.30 : 0.16;
      if (myTruthCount + claimed >= 6) callProb += 0.32;
      else if (myTruthCount >= 3 && claimed >= 2) callProb += 0.18;
      if (room.tableCount >= 6) callProb += 0.12;
      if (Math.random() < Math.min(0.88, callProb)) {
        bot.emote = { id: 'bluff', text: '你绝对在吹牛！', at: now };
        applyCallLiar(room, bot, now);
        return true;
      }
    }

    // Play 1-2 cards (honest when holding matching cards most of the time, bold bluff otherwise)
    const truthIdx = [];
    const bluffIdx = [];
    bot.hand.forEach((c, i) => {
      if (c === room.targetCard || c === 'crown') truthIdx.push(i);
      else bluffIdx.push(i);
    });

    let chosen = [];
    if (truthIdx.length > 0 && Math.random() < 0.72) {
      const n = truthIdx.length >= 2 && Math.random() < 0.42 ? 2 : 1;
      chosen = truthIdx.slice(0, n);
    } else if (bluffIdx.length > 0) {
      const n = bluffIdx.length >= 2 && Math.random() < 0.32 ? 2 : 1;
      chosen = bluffIdx.slice(0, n);
    } else {
      chosen = [0];
    }

    if (Math.random() < 0.25) {
      const botTaunts = [
        { id: 'calm', text: '稳如老狗' },
        { id: 'lekker', text: '这波很 Lekker' },
        { id: 'drop', text: '信你我就喝黑甘草' },
      ];
      const pick = botTaunts[randomInt(botTaunts.length)];
      bot.emote = { ...pick, at: now };
    }
    applyPlayCards(room, bot, chosen, now);
    return true;
  }

  if (room.phase === 'penalty' && room.penalty && !room.penalty.drank) {
    const loser = room.players.find(p => p.id === room.penalty.playerId);
    if (!loser?.isBot) return false;
    applyDrinkPenalty(room, now);
    return true;
  }
  return false;
}

function advanceTimersAndBots(room, now) {
  let changed = false;
  if (room.phase === 'reveal' && room.autoAdvanceAt && now >= room.autoAdvanceAt) {
    if (promoteRevealToPenalty(room, now)) changed = true;
  }
  if (room.phase === 'round_end' && room.autoAdvanceAt && now >= room.autoAdvanceAt) {
    const nextStarter = room.penalty?.hitDrop
      ? ''
      : (room.penalty?.playerId || '');
    startNewRound(room, nextStarter, now);
    changed = true;
  }
  if (room.botActAt && now >= room.botActAt) {
    if (executeBotStep(room, now)) changed = true;
  }
  return changed;
}

export function projectRoomForPlayer(room, viewerId, version = 1) {
  const now = Date.now();
  const me = room.players.find(p => p.id === viewerId) || null;
  const activePlayer = room.players[room.turnIdx] || null;
  const isMyTurn = Boolean(room.phase === 'playing' && activePlayer && activePlayer.id === viewerId);
  const forceLiar = isMyTurn && mustCallLiar(room);

  return {
    code: room.code,
    version,
    hostId: room.hostId,
    phase: room.phase,
    round: room.round,
    targetCard: room.targetCard,
    turnIdx: room.turnIdx,
    activePlayerId: activePlayer?.id || '',
    tableCount: room.tableCount,
    isHost: Boolean(viewerId && room.hostId === viewerId),
    isSeated: Boolean(me),
    isMyTurn,
    canCallLiar: Boolean(isMyTurn && room.lastPlay),
    canPlayCards: Boolean(isMyTurn && !forceLiar && me && me.hand.length > 0),
    mustCallLiar: forceLiar,
    myHand: me ? [...me.hand] : [],
    lastPlay: room.lastPlay ? {
      playerId: room.lastPlay.playerId,
      playerName: room.lastPlay.playerName,
      count: room.lastPlay.count,
      // Strictly hidden during playing; only visible after LIAR reveal!
      cards: room.phase === 'playing' ? undefined : room.lastPlay.cards,
    } : null,
    reveal: room.reveal || null,
    penalty: room.penalty || null,
    winnerId: room.winnerId || '',
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isBot: Boolean(p.isBot),
      isHost: p.id === room.hostId,
      isMe: p.id === viewerId,
      alive: Boolean(p.alive),
      handCount: (p.hand || []).length,
      pulled: Number(p.pulled || 0),
      chambers: TAVERN_CHAMBERS,
      wins: Number(p.wins || 0),
      stats: p.stats || { bluffs: 0, caught: 0, survived: 0 },
      emote: p.emote && now - p.emote.at < 5500 ? p.emote : null,
    })),
    log: (room.log || []).slice(-6),
  };
}

async function loadRoomRow(code) {
  await ensureSchema();
  const clean = sanitizeRoomCode(code);
  if (!clean) return null;
  const row = (await sql('SELECT code, version, state_json, updated_at FROM tavern_rooms WHERE code = ?', [clean])).rows[0];
  if (!row) return null;
  return {
    code: row.code,
    version: Number(row.version || 1),
    room: JSON.parse(row.state_json),
  };
}

async function saveRoomAtomic(code, expectedVersion, room) {
  const nowIso = new Date().toISOString();
  room.updatedAt = nowIso;
  const res = await sql(
    'UPDATE tavern_rooms SET state_json = ?, version = version + 1, updated_at = ? WHERE code = ? AND version = ?',
    [JSON.stringify(room), nowIso, code, expectedVersion]
  );
  if (res.affected > 0) return expectedVersion + 1;
  return 0;
}

async function mutateRoom(code, mutator) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const loaded = await loadRoomRow(code);
    if (!loaded) {
      const err = new Error('房间不存在或已过期');
      err.status = 404;
      throw err;
    }
    const now = Date.now();
    advanceTimersAndBots(loaded.room, now);
    const result = mutator(loaded.room, now);
    if (result === 'DELETED') {
      await sql('DELETE FROM tavern_rooms WHERE code = ?', [loaded.code]);
      return { deleted: true };
    }
    const nextVersion = await saveRoomAtomic(loaded.code, loaded.version, loaded.room);
    if (nextVersion > 0) return { room: loaded.room, version: nextVersion };
  }
  const err = new Error('牌桌正在同步其他玩家操作，请再点一次');
  err.status = 409;
  throw err;
}

function cleanPid(pid) {
  const s = String(pid || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (!s) throw new Error('缺少玩家标识');
  return s;
}

export async function handleTavernAction(action, { method, query, body }) {
  await ensureSchema();

  if (action === 'tavernRoom' && method === 'GET') {
    const code = sanitizeRoomCode(query.code);
    const pid = String(query.pid || '').trim();
    const clientV = Number(query.v || 0);
    const loaded = await loadRoomRow(code);
    if (!loaded) return { status: 404, data: { error: '房间不存在或已过期' } };

    let version = loaded.version;
    const now = Date.now();
    if (advanceTimersAndBots(loaded.room, now)) {
      const savedV = await saveRoomAtomic(loaded.code, loaded.version, loaded.room);
      if (savedV > 0) version = savedV;
      else {
        const fresh = await loadRoomRow(code);
        if (fresh) { loaded.room = fresh.room; version = fresh.version; }
      }
    }
    if (clientV && clientV === version) {
      return { status: 200, data: { unchanged: true, version } };
    }
    return { status: 200, data: { room: projectRoomForPlayer(loaded.room, pid, version) } };
  }

  if (method !== 'POST') return { status: 405, data: { error: '请使用 POST 请求' } };

  if (action === 'tavernCreate') {
    const pid = cleanPid(body.pid);
    const name = sanitizePlayerName(body.name) || '运河房主';
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    // Opportunistically purge rooms idle for > 12h
    const cutoff = new Date(now - ROOM_TTL_MS).toISOString();
    sql('DELETE FROM tavern_rooms WHERE updated_at < ?', [cutoff]).catch(() => {});

    let code = '';
    for (let i = 0; i < 8; i++) {
      const candidate = generateRoomCode();
      const exists = (await sql('SELECT code FROM tavern_rooms WHERE code = ?', [candidate])).rows[0];
      if (!exists) { code = candidate; break; }
    }
    if (!code) throw new Error('房间号分配繁忙，请重试');

    const room = {
      code,
      hostId: pid,
      phase: 'lobby',
      round: 0,
      targetCard: 'tulip',
      turnIdx: 0,
      tableCount: 0,
      lastPlay: null,
      reveal: null,
      penalty: null,
      winnerId: '',
      botActAt: 0,
      autoAdvanceAt: 0,
      players: [{
        id: pid,
        name,
        avatar: PLAYER_AVATARS[0],
        isBot: false,
        alive: true,
        hand: [],
        pulled: 0,
        bullet: randomInt(TAVERN_CHAMBERS),
        wins: 0,
        stats: { bluffs: 0, caught: 0, survived: 0 },
        emote: null,
        lastSeen: now,
      }],
      log: [{ text: `${name} 打开了运河骗子酒馆（房间号 ${code}）`, at: now }],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await sql(
      'INSERT INTO tavern_rooms (code, version, state_json, updated_at) VALUES (?, 1, ?, ?)',
      [code, JSON.stringify(room), nowIso]
    );
    return { status: 200, data: { room: projectRoomForPlayer(room, pid, 1) } };
  }

  const code = sanitizeRoomCode(body.code);
  const pid = cleanPid(body.pid);

  if (action === 'tavernJoin') {
    const name = sanitizePlayerName(body.name) || '酒馆来客';
    const res = await mutateRoom(code, (room, now) => {
      const existing = room.players.find(p => p.id === pid);
      if (existing) {
        if (room.phase === 'lobby' && body.name) existing.name = name;
        existing.lastSeen = now;
        return;
      }
      if (room.phase !== 'lobby' && room.phase !== 'finished') {
        // Allow mid-game visitor to spectate rather than hard-failing
        return;
      }
      if (room.players.length >= TAVERN_MAX_PLAYERS) {
        throw new Error(`房间已满（最多 ${TAVERN_MAX_PLAYERS} 人）`);
      }
      const usedAvatars = new Set(room.players.map(p => p.avatar));
      const avatar = PLAYER_AVATARS.find(a => !usedAvatars.has(a)) || PLAYER_AVATARS[room.players.length % PLAYER_AVATARS.length];
      room.players.push({
        id: pid,
        name,
        avatar,
        isBot: false,
        alive: room.phase === 'lobby',
        hand: [],
        pulled: 0,
        bullet: randomInt(TAVERN_CHAMBERS),
        wins: 0,
        stats: { bluffs: 0, caught: 0, survived: 0 },
        emote: null,
        lastSeen: now,
      });
      pushLog(room, `${name} 推门入座！`);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernAddBot') {
    const res = await mutateRoom(code, (room, now) => {
      if (room.hostId !== pid) throw new Error('只有房主可以添加 AI 陪练');
      if (room.phase !== 'lobby') throw new Error('开局后不能添加 AI');
      if (room.players.length >= TAVERN_MAX_PLAYERS) throw new Error(`已满 ${TAVERN_MAX_PLAYERS} 人`);
      const usedNames = new Set(room.players.map(p => p.name));
      const spec = BOT_ROSTER.find(b => !usedNames.has(b.name)) || { name: `AI·牌友${room.players.length}`, avatar: '🤖' };
      const botId = `bot_${randomHex(4)}`;
      room.players.push({
        id: botId,
        name: spec.name,
        avatar: spec.avatar,
        isBot: true,
        alive: true,
        hand: [],
        pulled: 0,
        bullet: randomInt(TAVERN_CHAMBERS),
        wins: 0,
        stats: { bluffs: 0, caught: 0, survived: 0 },
        emote: null,
        lastSeen: now,
      });
      pushLog(room, `${spec.name} 坐上牌桌准备吹牛！`);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernRemoveBot') {
    const botId = String(body.botId || '');
    const res = await mutateRoom(code, room => {
      if (room.hostId !== pid) throw new Error('只有房主可以移除 AI');
      if (room.phase !== 'lobby') throw new Error('游戏已开始');
      const idx = room.players.findIndex(p => p.id === botId && p.isBot);
      if (idx < 0) throw new Error('未找到该 AI');
      const [removed] = room.players.splice(idx, 1);
      pushLog(room, `${removed.name} 离开了牌桌`);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernStart') {
    const res = await mutateRoom(code, (room, now) => {
      if (room.hostId !== pid) throw new Error('等待房主点击开始');
      if (room.phase !== 'lobby') throw new Error('游戏已经开始了');
      if (room.players.length < TAVERN_MIN_PLAYERS) throw new Error(`至少需要 ${TAVERN_MIN_PLAYERS} 人才能开局（可邀请好友或加个 AI）`);
      for (const p of room.players) {
        p.alive = true;
        p.pulled = 0;
        p.bullet = randomInt(TAVERN_CHAMBERS);
        p.stats = { bluffs: 0, caught: 0, survived: 0 };
        p.emote = null;
      }
      room.round = 0;
      room.winnerId = '';
      startNewRound(room, room.players[randomInt(room.players.length)].id, now);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernPlay') {
    const res = await mutateRoom(code, (room, now) => {
      const player = room.players.find(p => p.id === pid);
      if (!player) throw new Error('你不在牌桌上');
      applyPlayCards(room, player, body.indices, now);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernCallLiar') {
    const res = await mutateRoom(code, (room, now) => {
      const player = room.players.find(p => p.id === pid);
      if (!player) throw new Error('你不在牌桌上');
      applyCallLiar(room, player, now);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernDrink') {
    const res = await mutateRoom(code, (room, now) => {
      if (room.phase === 'reveal') promoteRevealToPenalty(room, now);
      if (room.phase !== 'penalty' || !room.penalty) throw new Error('当前无需抽盲盒');
      const isLoser = room.penalty.playerId === pid;
      const isHost = room.hostId === pid;
      if (!isLoser && !isHost) throw new Error('等待受罚玩家抽盲盒');
      applyDrinkPenalty(room, now);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernNext') {
    const res = await mutateRoom(code, (room, now) => {
      if (room.phase === 'reveal') {
        promoteRevealToPenalty(room, now);
      } else if (room.phase === 'round_end') {
        const nextStarter = room.penalty?.hitDrop ? '' : (room.penalty?.playerId || '');
        startNewRound(room, nextStarter, now);
      }
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernEmote') {
    const emote = TAVERN_TAUNTS.find(t => t.id === body.emoteId);
    if (!emote) return { status: 400, data: { error: '无效表情弹幕' } };
    const res = await mutateRoom(code, (room, now) => {
      const player = room.players.find(p => p.id === pid);
      if (!player) throw new Error('入座后才能发表情');
      if (player.emote && now - player.emote.at < 1500) return;
      player.emote = { id: emote.id, text: emote.text, at: now };
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernRematch') {
    const res = await mutateRoom(code, (room, now) => {
      if (room.phase !== 'finished') throw new Error('本局尚未结束');
      if (!room.players.some(p => p.id === pid)) throw new Error('请先加入房间');
      for (const p of room.players) {
        p.alive = true;
        p.pulled = 0;
        p.bullet = randomInt(TAVERN_CHAMBERS);
        p.stats = { bluffs: 0, caught: 0, survived: 0 };
        p.emote = null;
      }
      room.round = 0;
      room.winnerId = '';
      pushLog(room, '🔄 原班人马再来一局！');
      startNewRound(room, room.players[randomInt(room.players.length)].id, now);
    });
    return { status: 200, data: { room: projectRoomForPlayer(res.room, pid, res.version) } };
  }

  if (action === 'tavernLeave') {
    const res = await mutateRoom(code, (room, now) => {
      const idx = room.players.findIndex(p => p.id === pid);
      if (idx < 0) return;
      const [left] = room.players.splice(idx, 1);
      const humansLeft = room.players.filter(p => !p.isBot);
      if (humansLeft.length === 0) return 'DELETED';
      if (room.hostId === pid) room.hostId = humansLeft[0].id;
      pushLog(room, `${left.name} 离开了酒馆`);
      if (room.phase !== 'lobby' && room.phase !== 'finished') {
        const alive = alivePlayers(room);
        if (alive.length <= 1) finishGame(room, alive[0]?.id || '', now);
        else startNewRound(room, alive[0].id, now);
      }
    });
    return { status: 200, data: { ok: true, deleted: Boolean(res.deleted) } };
  }

  return { status: 400, data: { error: '未知酒馆指令' } };
}

export async function queryTavernRoomSummary(code) {
  try {
    const loaded = await loadRoomRow(code);
    if (!loaded) return null;
    const room = loaded.room;
    const host = room.players.find(p => p.id === room.hostId) || room.players[0];
    const winner = room.winnerId ? room.players.find(p => p.id === room.winnerId) : null;
    return {
      code: room.code,
      phase: room.phase,
      round: room.round,
      hostName: host?.name || '好友',
      winnerName: winner?.name || '',
      playerCount: room.players.length,
      maxPlayers: TAVERN_MAX_PLAYERS,
    };
  } catch {
    return null;
  }
}
