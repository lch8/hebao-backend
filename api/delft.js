import { sql, ensureSchema, json, clipped, authId, isAdminUser, isUserBanned, cleanupOldTempRows } from './_delft-db.js';
import { sendTransactionalEmail, notifyEventAttendees } from './_notify.js';
import { isCosUrl, isDbImageUrl, deleteDbImagesFor } from './_image-store.js';
import { loadDailyNewsEditions, generateDailyNews, ensureTodayDailyNews } from './_daily-news.js';
import { getNlStatus } from './_nl-status.js';
import { handleTavernAction } from './_tavern.js';
import { loadPolicyPulseSummary, savePolicyPulse, toggleCivicReminder } from './_policy-pulse.js';
export const config = { runtime: 'edge' };

const statuses = new Set(['available', 'reserved', 'sold']);
const helpCategories = new Set(['拼车顺风', '宠物互助', '借物工具', '拼单搭手']);
const categories = new Set(['荷语学习', '自习求职', '游戏开黑', '桌游', '运动', '咖啡', '约饭', '散步', '结伴出游', '拼车顺风', '宠物互助', '借物工具', '拼单搭手', '其他']);
const eventModes = new Set(['offline', 'online']);
const scheduleTypes = new Set(['fixed', 'flexible']);
const validBuddyTags = new Set(['新手友好', 'AA制', '免费', '女生友好', '荷语A2', '长期搭子', '带麦开黑', '安静自律', '急需', '押金可商量', '长期互助', '顺路带物']);
const itemCategories = new Set(['家具', '自行车', '数码', '生活用品', '书籍', '其他']);
const validCities = new Set(['delft', 'den-haag', 'rotterdam', 'amsterdam', 'utrecht', 'eindhoven']);
const cityLabels = {
  online: '全荷线上',
  delft: 'Delft', 'den-haag': 'Den Haag', rotterdam: 'Rotterdam',
  amsterdam: 'Amsterdam', utrecht: 'Utrecht', eindhoven: 'Eindhoven'
};
const funnelEvents = new Set([
  'page_view', 'auth_request', 'auth_success', 'poster_generate', 'study_poster',
  'listing_publish', 'event_create', 'event_rsvp', 'inquiry_send', 'a2_practice', 'a2_ai_grade',
  'dutch_roleplay', 'news_read', 'daily_pulse', 'activity_poster', 'tavern_create', 'tavern_start', 'tavern_poster',
  'policy_open', 'policy_submit', 'policy_poster', 'vote_reminder', 'voices_view',
  'guide_open', 'guide_copy'
]);
const reportTargets = new Set(['listing', 'event', 'message', 'comment']);
const reportReasons = new Set(['疑似诈骗或定金诱导', '虚假或违禁商品', '骚扰或不当言论', '活动信息失实', '其他问题']);
const feedbackCategories = new Set(['问题反馈', '功能建议', '体验吐槽', '其他']);
const engagementTypes = new Set(['news', 'city_event', 'listing', 'event', 'a2_q', 'exam_month', 'pulse', 'guide']);
const commentTypes = new Set(['news', 'city_event', 'event_q', 'listing_q', 'a2_note', 'pulse', 'guide']);
const commentTypeForEngagement = {
  news: 'news',
  city_event: 'city_event',
  listing: 'listing_q',
  event: 'event_q',
  a2_q: 'a2_note',
  pulse: 'pulse',
  guide: 'guide',
};
const reactionRules = {
  news: new Set(['like']),
  comment: new Set(['like']),
  city_event: new Set(['want']),
  listing: new Set(['want']),
  event: new Set(['interest']),
  exam_month: new Set(['plan']),
  pulse: new Set(['learned']),
  guide: new Set(['helpful']),
};
const quizStatTypes = new Set(['news_quiz', 'a2_q', 'pulse_q', 'pulse_score']);
const profileCities = new Set(['', 'delft', 'den-haag', 'rotterdam', 'amsterdam', 'utrecht', 'eindhoven', 'leiden', 'groningen', 'other']);
const profileCityLabels = { ...cityLabels, leiden: 'Leiden', groningen: 'Groningen', other: '荷兰其他' };

class InputError extends Error {}

const cleanClientId = value => {
  const s = String(value || '').trim();
  return /^[a-zA-Z0-9_-]{8,64}$/.test(s) ? s : '';
};
const resolveActorKey = (user, clientId) => {
  if (user) return `u:${user}`;
  const cid = cleanClientId(clientId);
  return cid ? `g:${cid}` : '';
};
const cleanTargetId = value => {
  const s = clipped(value, 80);
  return s && !/[\s,]/.test(s) ? s : '';
};
const displayNameForUser = (row, userId) => {
  const nick = clipped(row?.nickname, 24);
  if (nick) return nick;
  const email = String(row?.verified_email || '').trim().toLowerCase();
  const at = email.indexOf('@');
  if (at > 0) {
    const local = email.slice(0, at);
    return local.length <= 3 ? `${local[0]}**` : `${local.slice(0, 2)}**${local.slice(-1)}`;
  }
  return `荷友 #${String(userId || '').slice(0, 4)}`;
};

async function computeQuizStats(quizType, ids) {
  const out = {};
  if (!ids.length) return out;
  const placeholders = ids.map(() => '?').join(',');
  const rows = (await sql(
    `SELECT item_id, is_correct, choice, COUNT(*) AS n
     FROM delft_quiz_stats
     WHERE quiz_type=? AND item_id IN (${placeholders})
     GROUP BY item_id, is_correct, choice`,
    [quizType, ...ids]
  )).rows;
  const byItem = new Map();
  for (const r of rows) {
    const id = String(r.item_id);
    if (!byItem.has(id)) byItem.set(id, { total: 0, correct: 0, wrongChoices: new Map() });
    const rec = byItem.get(id);
    const n = Number(r.n || 0);
    rec.total += n;
    if (Number(r.is_correct)) rec.correct += n;
    else if (Number(r.choice) >= 0) {
      rec.wrongChoices.set(Number(r.choice), (rec.wrongChoices.get(Number(r.choice)) || 0) + n);
    }
  }
  for (const [id, rec] of byItem.entries()) {
    let topWrongChoice = -1, topWrongCount = 0;
    for (const [choice, cnt] of rec.wrongChoices.entries()) {
      if (cnt > topWrongCount) { topWrongChoice = choice; topWrongCount = cnt; }
    }
    out[id] = {
      total: rec.total,
      correctPct: rec.total ? Math.round((rec.correct / rec.total) * 100) : 0,
      topWrongChoice,
      topWrongPct: rec.total && topWrongCount ? Math.round((topWrongCount / rec.total) * 100) : 0,
    };
  }
  return out;
}

// Photos may live on Tencent COS or in the database fallback (/api/delft-image?id=<uuid>).
const safeUrl = value => isDbImageUrl(value) ? String(value) : isCosUrl(value) ? new URL(value).href : '';
const normalizePhotos = (primary, list) => {
  const seen = new Set();
  const raw = [primary, ...(Array.isArray(list) ? list : [])];
  const out = [];
  for (const entry of raw) {
    const clean = safeUrl(entry);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 4) break;
    }
  }
  return out;
};

async function ipQuotaKey(request, prefix) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.JWT_SECRET || 'hebao';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${prefix}:${day}:${ip}:${secret}`));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function checkPublicQuota(request, prefix, limit) {
  const key = await ipQuotaKey(request, prefix);
  await sql('CREATE TABLE IF NOT EXISTS delft_public_quota (id TEXT PRIMARY KEY, hits INTEGER NOT NULL)');
  const res = await sql(
    'INSERT INTO delft_public_quota(id,hits) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits',
    [key, limit]
  );
  return res.rows.length > 0;
}

const amsterdamTimeLabel = iso => {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Europe/Amsterdam', month: 'long', day: 'numeric',
      weekday: 'short', hour: '2-digit', minute: '2-digit'
    }).format(new Date(iso));
  } catch { return String(iso || ''); }
};

const eventScheduleLabel = ev => ev.schedule_type === 'flexible'
  ? `${ev.kind === 'help' ? '时间灵活' : '灵活约伴'} · ${ev.schedule_note || '时间可商量'}`
  : `${amsterdamTimeLabel(ev.starts_at)}（荷兰时间）`;

const eventLocationLabel = ev => ev.mode === 'online' || ev.city === 'online'
  ? `全荷线上 · ${ev.place}`
  : `${cityLabels[ev.city] || ev.city || 'Delft'} · ${ev.place}`;

const normalizeBuddyTags = raw => {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const tag of raw) {
    const clean = clipped(tag, 20);
    if (validBuddyTags.has(clean) && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 3) break;
    }
  }
  return out;
};

const parseBuddyTags = raw => {
  try { return normalizeBuddyTags(JSON.parse(raw || '[]')); }
  catch { return []; }
};

const parseItems = (source) => {
  if (!Array.isArray(source) || !source.length || source.length > 12) throw new InputError('请提供 1–12 件商品');
  const ids = new Set();
  return source.map((i) => {
    if (!i || typeof i !== 'object' || Array.isArray(i)) throw new InputError('商品信息格式有误');
    const name = clipped(i.name, 70), price = i.price === '' || i.price == null ? null : Number(i.price);
    if (!name || (price !== null && (!['string', 'number'].includes(typeof i.price) || !Number.isFinite(price) || price < 0 || price > 10000))) {
      throw new InputError('请检查商品名称和价格');
    }
    if (i.category && !itemCategories.has(i.category)) throw new InputError('请选择有效的商品分类');
    const id = /^[\w-]{5,60}$/.test(i.id || '') ? i.id : crypto.randomUUID();
    if (ids.has(id)) throw new InputError('商品编号重复，请重新添加商品');
    ids.add(id);
    const photos = normalizePhotos(i.photo, i.photos);
    const photo = photos[0] || '';
    return {
      id, name, category: i.category || '其他',
      price, condition: clipped(i.condition, 140), photo, photos,
      status: statuses.has(i.status) ? i.status : 'available'
    };
  });
};

const listingView = row => ({
  id: row.id,
  city: validCities.has(row.city) ? row.city : 'delft',
  seller: row.seller_name,
  sellerDealCount: Number(row.seller_deal_count || 0),
  title: row.title,
  pickup: row.pickup,
  note: row.note,
  items: JSON.parse(row.items_json).map(item => {
    const photos = Array.isArray(item.photos) && item.photos.length
      ? item.photos.filter(Boolean).slice(0, 4)
      : (item.photo ? [item.photo] : []);
    return { ...item, photo: photos[0] || '', photos, category: item.category || '其他' };
  }),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  stale: Date.now() - new Date(row.updated_at).getTime() > 14 * 86400000
});

const eventView = row => {
  const joined = Boolean(Number(row.mine || 0));
  const hostIsMe = Boolean(Number(row.host_is_me || 0));
  const canSeePrivate = joined || hostIsMe;
  const mode = row.mode === 'online' || row.city === 'online' ? 'online' : 'offline';
  const scheduleType = row.schedule_type === 'flexible' ? 'flexible' : 'fixed';
  const kind = row.kind === 'help' || helpCategories.has(row.category) ? 'help' : 'buddy';
  const direction = kind === 'help' ? (row.direction === 'offer' ? 'offer' : 'ask') : '';
  const reward = kind === 'help' ? (row.reward || '') : '';
  return {
    city: mode === 'online' ? 'online' : (row.city || 'delft'),
    mode,
    kind,
    direction,
    reward,
    scheduleType,
    scheduleNote: row.schedule_note || '',
    tags: parseBuddyTags(row.tags_json),
    id: row.id,
    host: row.host_name,
    title: row.title,
    category: row.category,
    startsAt: row.starts_at,
    place: row.place,
    description: row.description,
    capacity: Number(row.capacity),
    count: Number(row.rsvp_count || 0) + 1,
    joined,
    hostIsMe,
    cancelled: Boolean(Number(row.cancelled || 0)),
    cancelReason: row.cancel_reason || '',
    hasContactHint: Boolean(row.contact_hint),
    ...(canSeePrivate ? { contactHint: row.contact_hint || '' } : {}),
    messageCount: Number(row.msg_count || 0),
  };
};

const nextUpdate = row => new Date(Math.max(Date.now(), new Date(row.updated_at).getTime() + 1)).toISOString();

const listingFields = body => {
  const seller = clipped(body.seller, 35), title = clipped(body.title, 100), pickup = clipped(body.pickup, 85);
  const city = body.city ? String(body.city).trim() : 'delft';
  if (!validCities.has(city)) throw new InputError('请选择有效的所在城市');
  if (!seller || !title || !pickup) throw new InputError('请填写昵称、清仓标题和自取区域');
  return { city, seller, title, pickup, note: clipped(body.note, 350), items: parseItems(body.items) };
};

export default async function handler(request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');

    if (request.method === 'GET' && action === 'nlStatus') {
      const city = clipped(url.searchParams.get('city'), 24);
      const payload = await getNlStatus(city);
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300, s-maxage=1200, stale-while-revalidate=3600',
        },
      });
    }

    await ensureSchema();

    if (action && action.startsWith('tavern')) {
      const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
      const query = Object.fromEntries(url.searchParams.entries());
      try {
        const res = await handleTavernAction(action, { method: request.method, query, body });
        return json(res.data, res.status);
      } catch (err) {
        return json({ error: err?.message || '操作失败，请重试' }, err?.status || 400);
      }
    }

    const user = await authId(request);

    if (request.method === 'GET') {
      if (action === 'listing') {
        const id = clipped(url.searchParams.get('id'), 60);
        const row = (await sql(
          'SELECT l.*, COALESCE(u.deal_count,0) AS seller_deal_count FROM delft_listings l LEFT JOIN users u ON u.id=l.owner_id WHERE l.id=?',
          [id]
        )).rows[0];
        return row ? json({ listing: listingView(row) }) : json({ error: '商品页面不存在或已经删除' }, 404);
      }
      if (action === 'listings') {
        const term = clipped(url.searchParams.get('q'), 80);
        const category = clipped(url.searchParams.get('category'), 20);
        const city = clipped(url.searchParams.get('city'), 24);
        if (category && !itemCategories.has(category)) return json({ error: '未知商品分类' }, 400);
        if (city && city !== 'all' && city !== 'zuid-holland' && !validCities.has(city)) {
          return json({ error: '未知城市筛选' }, 400);
        }
        const cityFilter = !city || city === 'all' ? '' : city;
        // Match the search and category against the same available item, before LIMIT.
        const result = await sql(`SELECT l.*, COALESCE(u.deal_count,0) AS seller_deal_count FROM delft_listings l
          LEFT JOIN users u ON u.id=l.owner_id
          WHERE l.updated_at>=?
          AND (?='' OR (?='zuid-holland' AND COALESCE(l.city,'delft') IN ('delft','den-haag','rotterdam')) OR COALESCE(l.city,'delft')=?)
          AND EXISTS (SELECT 1 FROM json_each(l.items_json) item
            WHERE COALESCE(json_extract(item.value,'$.status'),'available')='available'
            AND (?='' OR COALESCE(json_extract(item.value,'$.category'),'其他')=?)
            AND (?='' OR instr(lower(l.title||' '||l.pickup||' '||COALESCE(json_extract(item.value,'$.name'),'')||' '||COALESCE(json_extract(item.value,'$.condition'),'')),lower(?))>0))
          ORDER BY l.updated_at DESC,l.id LIMIT 100`,
          [new Date(Date.now() - 14 * 86400000).toISOString(), cityFilter, cityFilter, cityFilter, category, category, term, term]
        );
        return json({ listings: result.rows.map(listingView) });
      }
      if (action === 'events') {
        const result = await sql(`SELECT e.*,
          (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id) AS rsvp_count,
          (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id AND r.user_id=?) AS mine,
          (SELECT COUNT(*) FROM delft_event_messages em WHERE em.event_id=e.id) AS msg_count,
          CASE WHEN e.host_id=? THEN 1 ELSE 0 END AS host_is_me
          FROM delft_events e WHERE e.cancelled=0 AND e.starts_at > ? ORDER BY e.starts_at LIMIT 60`,
          [user || '', user || '', new Date().toISOString()]
        );
        return json({ events: result.rows.map(eventView) });
      }
      if (action === 'dailyNews') {
        await ensureTodayDailyNews();
        const editions = await loadDailyNewsEditions(7);
        return json({ editions });
      }
      if (action === 'event') {
        const id = clipped(url.searchParams.get('id'), 60);
        const row = (await sql(`SELECT e.*,
          (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id) AS rsvp_count,
          (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id AND r.user_id=?) AS mine,
          (SELECT COUNT(*) FROM delft_event_messages em WHERE em.event_id=e.id) AS msg_count,
          CASE WHEN e.host_id=? THEN 1 ELSE 0 END AS host_is_me
          FROM delft_events e WHERE e.id=?`, [user || '', user || '', id])).rows[0];
        return row ? json({ event: eventView(row) }) : json({ error: '邀约不存在或已删除' }, 404);
      }
      if (action === 'engagement') {
        const type = String(url.searchParams.get('type') || '').trim();
        if (!engagementTypes.has(type)) return json({ error: '无效互动类型' }, 400);
        const rawIds = String(url.searchParams.get('ids') || '').split(',').map(cleanTargetId).filter(Boolean);
        const ids = [...new Set(rawIds)].slice(0, 60);
        if (!ids.length) return json({ counts: {} });
        const actorKey = resolveActorKey(user, url.searchParams.get('clientId'));
        const placeholders = ids.map(() => '?').join(',');
        const cType = commentTypeForEngagement[type] || '';
        const [reactRows, mineRows, commentRows] = await Promise.all([
          sql(
            `SELECT target_id, kind, COUNT(*) AS n FROM delft_reactions
             WHERE target_type=? AND target_id IN (${placeholders})
             GROUP BY target_id, kind`,
            [type, ...ids]
          ),
          actorKey
            ? sql(
                `SELECT target_id, kind FROM delft_reactions
                 WHERE target_type=? AND actor_key=? AND target_id IN (${placeholders})`,
                [type, actorKey, ...ids]
              )
            : Promise.resolve({ rows: [] }),
          cType
            ? sql(
                `SELECT target_id, COUNT(*) AS n FROM delft_comments
                 WHERE target_type=? AND deleted=0 AND target_id IN (${placeholders})
                 GROUP BY target_id`,
                [cType, ...ids]
              )
            : Promise.resolve({ rows: [] }),
        ]);
        const counts = {};
        for (const id of ids) counts[id] = { reactions: {}, mine: [], comments: 0 };
        for (const r of reactRows.rows) {
          const entry = counts[String(r.target_id)];
          if (entry) entry.reactions[String(r.kind)] = Number(r.n || 0);
        }
        for (const r of mineRows.rows) {
          const entry = counts[String(r.target_id)];
          if (entry && !entry.mine.includes(String(r.kind))) entry.mine.push(String(r.kind));
        }
        for (const r of commentRows.rows) {
          const entry = counts[String(r.target_id)];
          if (entry) entry.comments = Number(r.n || 0);
        }
        return json({ counts });
      }
      if (action === 'comments') {
        const type = String(url.searchParams.get('type') || '').trim();
        const targetId = cleanTargetId(url.searchParams.get('targetId'));
        if (!commentTypes.has(type) || !targetId) return json({ error: '无效评论参数' }, 400);
        const actorKey = resolveActorKey(user, url.searchParams.get('clientId'));
        const [rowsRes, ownerRes, adminFlag] = await Promise.all([
          sql(
            `SELECT c.id, c.user_id, c.author_name, c.author_city, c.reply_to_name, c.content, c.created_at,
              (SELECT COUNT(*) FROM delft_reactions r WHERE r.target_type='comment' AND r.target_id=c.id AND r.kind='like') AS likes,
              ${actorKey ? `(SELECT COUNT(*) FROM delft_reactions r WHERE r.target_type='comment' AND r.target_id=c.id AND r.kind='like' AND r.actor_key=?)` : '0'} AS liked
             FROM delft_comments c
             WHERE c.target_type=? AND c.target_id=? AND c.deleted=0
             ORDER BY ${(type === 'a2_note' || type === 'guide') ? 'likes DESC, c.created_at DESC' : (type === 'event_q' || type === 'listing_q') ? 'c.created_at ASC' : 'c.created_at DESC'}
             LIMIT 80`,
            actorKey ? [actorKey, type, targetId] : [type, targetId]
          ),
          type === 'event_q'
            ? sql('SELECT host_id AS owner_id FROM delft_events WHERE id=?', [targetId])
            : type === 'listing_q'
              ? sql('SELECT owner_id FROM delft_listings WHERE id=?', [targetId])
              : Promise.resolve({ rows: [] }),
          user ? isAdminUser(user) : Promise.resolve(false),
        ]);
        const ownerId = ownerRes.rows[0]?.owner_id || '';
        const comments = rowsRes.rows.map(c => ({
          id: c.id,
          authorName: c.author_name,
          authorCity: c.author_city ? (profileCityLabels[c.author_city] || c.author_city) : '',
          isHost: Boolean(ownerId && c.user_id === ownerId),
          replyToName: c.reply_to_name || '',
          content: c.content,
          createdAt: c.created_at,
          likes: Number(c.likes || 0),
          liked: Boolean(Number(c.liked || 0)),
          canDelete: Boolean(user && (c.user_id === user || adminFlag)),
        }));
        return json({ comments });
      }
      if (action === 'quizStats') {
        const quizType = String(url.searchParams.get('type') || '').trim();
        if (!quizStatTypes.has(quizType)) return json({ error: '无效统计类型' }, 400);
        const ids = [...new Set(String(url.searchParams.get('ids') || '').split(',').map(cleanTargetId).filter(Boolean))].slice(0, 60);
        const stats = await computeQuizStats(quizType, ids);
        return json({ stats });
      }
      if (action === 'pulseStats') {
        const dayKey = cleanTargetId(url.searchParams.get('day'));
        if (!dayKey) return json({ error: '缺少日期参数' }, 400);
        const qIds = [...new Set(String(url.searchParams.get('qIds') || '').split(',').map(cleanTargetId).filter(Boolean))].slice(0, 12);
        const [scoreRows, questionStats] = await Promise.all([
          sql('SELECT choice, COUNT(*) AS n FROM delft_quiz_stats WHERE quiz_type=? AND item_id=? GROUP BY choice', ['pulse_score', dayKey]),
          qIds.length ? computeQuizStats('pulse_q', qIds) : Promise.resolve({}),
        ]);
        const scoreDist = [0, 0, 0, 0];
        let totalPlayers = 0;
        for (const r of scoreRows.rows) {
          const s = Number(r.choice);
          const n = Number(r.n || 0);
          if (Number.isInteger(s) && s >= 0 && s <= 3) {
            scoreDist[s] += n;
            totalPlayers += n;
          }
        }
        return json({ day: dayKey, totalPlayers, scoreDist, questionStats });
      }
      if (action === 'policyPulse') {
        const topic = clipped(url.searchParams.get('topic'), 32) || 'nl-2027';
        const actorKey = resolveActorKey(user, url.searchParams.get('clientId'));
        const summary = await loadPolicyPulseSummary({ topic, actorKey, userId: user || '' });
        return json(summary);
      }

      if (!user) return json({ error: '请先登录' }, 401);

      if (action === 'unread') {
        const row = (await sql('SELECT COUNT(*) AS n FROM delft_messages WHERE receiver_id=? AND read_at IS NULL', [user])).rows[0];
        return json({ unreadCount: Number(row?.n || 0) });
      }
      if (action === 'mine') {
        const recentCutoff = new Date(Date.now() - 14 * 86400000).toISOString();
        const [listings, events, myEvents, unreadRow, adminFlag, profileRes, interactRes] = await Promise.all([
          sql('SELECT * FROM delft_listings WHERE owner_id=? ORDER BY created_at DESC LIMIT 100', [user]),
          sql('SELECT id FROM delft_events WHERE host_id=? AND cancelled=0 ORDER BY starts_at DESC LIMIT 50', [user]),
          sql(`SELECT e.*,
            (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id) AS rsvp_count,
            (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id AND r.user_id=?) AS mine,
            (SELECT COUNT(*) FROM delft_event_messages em WHERE em.event_id=e.id) AS msg_count,
            CASE WHEN e.host_id=? THEN 1 ELSE 0 END AS host_is_me
            FROM delft_events e
            WHERE (e.host_id=? OR EXISTS (SELECT 1 FROM delft_rsvps r WHERE r.event_id=e.id AND r.user_id=?))
              AND e.starts_at > ?
            ORDER BY e.starts_at DESC LIMIT 50`, [user, user, user, user, recentCutoff]),
          sql('SELECT COUNT(*) AS n FROM delft_messages WHERE receiver_id=? AND read_at IS NULL', [user]),
          isAdminUser(user),
          sql('SELECT nickname, home_city, deal_count FROM users WHERE id=?', [user]),
          sql(`SELECT c.id, c.target_type, c.target_id, c.author_name, c.author_city, c.content, c.created_at, c.reply_to_user_id,
              l.title AS listing_title, e.title AS event_title
            FROM delft_comments c
            LEFT JOIN delft_listings l ON c.target_type='listing_q' AND l.id=c.target_id
            LEFT JOIN delft_events e ON c.target_type='event_q' AND e.id=c.target_id
            WHERE c.deleted=0 AND c.user_id != ?
              AND (
                c.reply_to_user_id = ?
                OR (c.target_type='listing_q' AND l.owner_id = ?)
                OR (c.target_type='event_q' AND e.host_id = ?)
              )
            ORDER BY c.created_at DESC LIMIT 25`, [user, user, user, user]),
        ]);
        const pRow = profileRes.rows[0] || {};
        return json({
          profile: {
            nickname: pRow.nickname || '',
            homeCity: pRow.home_city || '',
            homeCityLabel: pRow.home_city ? (profileCityLabels[pRow.home_city] || pRow.home_city) : '',
            dealCount: Number(pRow.deal_count || 0),
          },
          listings: listings.rows.map(listingView),
          hostedEventIds: events.rows.map(e => e.id),
          myEvents: myEvents.rows.map(eventView),
          interactions: interactRes.rows.map(r => ({
            id: r.id,
            targetType: r.target_type,
            targetId: r.target_id,
            targetTitle: r.listing_title || r.event_title || '',
            isReply: r.reply_to_user_id === user,
            authorName: r.author_name,
            authorCity: r.author_city ? (profileCityLabels[r.author_city] || r.author_city) : '',
            content: r.content,
            createdAt: r.created_at,
          })),
          unreadCount: Number(unreadRow.rows[0]?.n || 0),
          isAdmin: adminFlag,
        });
      }
      if (action === 'adminOverview') {
        if (!(await isAdminUser(user))) return json({ error: '仅管理员可访问后台' }, 403);
        const nowIso = new Date().toISOString();
        const today = nowIso.slice(0, 10);
        const sinceDay = new Date(Date.now() - 13 * 86400000).toISOString().slice(0, 10);
        const activeCutoff = new Date(Date.now() - 14 * 86400000).toISOString();
        const [
          usersCount, listingsCount, eventsCount, openReportsCount, newsCount,
          metricsRows, sourceRows, reportRows, feedbackRows, recentListings, recentEvents, bannedRows
        ] = await Promise.all([
          sql('SELECT COUNT(*) AS n FROM users'),
          sql('SELECT COUNT(*) AS n FROM delft_listings WHERE updated_at>=?', [activeCutoff]),
          sql('SELECT COUNT(*) AS n FROM delft_events WHERE cancelled=0 AND starts_at>?', [nowIso]),
          sql("SELECT COUNT(*) AS n FROM delft_reports WHERE COALESCE(status,'open')='open'"),
          sql('SELECT COUNT(*) AS n, MAX(day) AS latest FROM delft_daily_news'),
          sql('SELECT day, event, hits FROM delft_metrics WHERE day>=? ORDER BY day DESC', [sinceDay]),
          sql('SELECT day, source, event, hits FROM delft_sources WHERE day>=? ORDER BY day DESC', [sinceDay]),
          sql(`SELECT r.id, r.reporter_id, r.target_type, r.target_id, r.reason, r.detail, r.created_at, COALESCE(r.status,'open') AS status,
            l.title AS listing_title, l.owner_id AS listing_owner,
            e.title AS event_title, e.host_id AS event_owner,
            c.content AS comment_content, c.user_id AS comment_owner
            FROM delft_reports r
            LEFT JOIN delft_listings l ON r.target_type='listing' AND l.id=r.target_id
            LEFT JOIN delft_events e ON r.target_type='event' AND e.id=r.target_id
            LEFT JOIN delft_comments c ON r.target_type='comment' AND c.id=r.target_id
            ORDER BY CASE WHEN COALESCE(r.status,'open')='open' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 30`),
          sql('SELECT id, user_id, contact, category, content, page, created_at FROM delft_feedback ORDER BY created_at DESC LIMIT 30'),
          sql('SELECT id, owner_id, seller_name, title, city, updated_at, items_json FROM delft_listings ORDER BY updated_at DESC LIMIT 15'),
          sql('SELECT id, host_id, host_name, title, city, starts_at, cancelled FROM delft_events WHERE cancelled=0 AND starts_at>? ORDER BY starts_at ASC LIMIT 15', [nowIso]),
          sql('SELECT user_id, email, reason, created_at FROM delft_banned_users ORDER BY created_at DESC LIMIT 20'),
        ]);
        let aiHitsToday = 0;
        try {
          const aiRow = (await sql('SELECT hits FROM delft_ai_quota WHERE id=?', [`${today}:global`])).rows[0];
          aiHitsToday = Number(aiRow?.hits || 0);
        } catch {}
        return json({
          totals: {
            users: Number(usersCount.rows[0]?.n || 0),
            activeListings: Number(listingsCount.rows[0]?.n || 0),
            upcomingEvents: Number(eventsCount.rows[0]?.n || 0),
            openReports: Number(openReportsCount.rows[0]?.n || 0),
            newsEditions: Number(newsCount.rows[0]?.n || 0),
            latestNewsDay: newsCount.rows[0]?.latest || null,
            aiHitsToday,
          },
          metrics: metricsRows.rows.map(r => ({ day: r.day, event: r.event, hits: Number(r.hits || 0) })),
          sources: sourceRows.rows.map(r => ({ day: r.day, source: r.source, event: r.event, hits: Number(r.hits || 0) })),
          reports: reportRows.rows.map(r => ({
            id: r.id,
            targetType: r.target_type,
            targetId: r.target_id,
            reason: r.reason,
            detail: r.detail,
            status: r.status || 'open',
            createdAt: r.created_at,
            targetTitle: r.listing_title || r.event_title || (r.comment_content ? `评论：${String(r.comment_content).slice(0, 60)}` : ''),
            targetOwnerId: r.listing_owner || r.event_owner || r.comment_owner || '',
          })),
          feedback: feedbackRows.rows.map(f => ({
            id: f.id,
            category: f.category,
            content: f.content,
            contact: f.contact,
            page: f.page,
            createdAt: f.created_at,
          })),
          recentListings: recentListings.rows.map(l => {
            let avail = 0;
            try { avail = JSON.parse(l.items_json || '[]').filter(i => i.status === 'available').length; } catch {}
            return { id: l.id, ownerId: l.owner_id, seller: l.seller_name, title: l.title, city: l.city || 'delft', updatedAt: l.updated_at, availableCount: avail };
          }),
          recentEvents: recentEvents.rows.map(e => ({
            id: e.id, hostId: e.host_id, host: e.host_name, title: e.title, city: e.city || 'delft', startsAt: e.starts_at,
          })),
          bannedUsers: bannedRows.rows.map(b => ({
            userId: b.user_id, email: b.email, reason: b.reason, createdAt: b.created_at,
          })),
        });
      }
      if (action === 'attendees') {
        const id = clipped(url.searchParams.get('id'), 60);
        const host = (await sql('SELECT host_id FROM delft_events WHERE id=?', [id])).rows[0];
        if (!host) return json({ error: '活动不存在' }, 404);
        if (host.host_id !== user) return json({ error: '仅组织者可查看报名者' }, 403);
        const r = await sql('SELECT nickname,created_at FROM delft_rsvps WHERE event_id=? ORDER BY created_at', [id]);
        return json({ attendees: r.rows.map(x => ({ nickname: x.nickname, createdAt: x.created_at })) });
      }
      if (action === 'eventMessages') {
        const eventId = clipped(url.searchParams.get('eventId'), 60);
        const ev = (await sql(
          `SELECT e.id, e.host_id, e.contact_hint, e.cancelled, e.cancel_reason,
            (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id AND r.user_id=?) AS mine
           FROM delft_events e WHERE e.id=?`, [user, eventId]
        )).rows[0];
        if (!ev) return json({ error: '邀约不存在' }, 404);
        const isHost = ev.host_id === user;
        if (!isHost && !Number(ev.mine)) return json({ error: '仅已报名成员和组织者可查看活动沟通' }, 403);
        const [msgs, rsvps] = await Promise.all([
          sql(
            'SELECT id, user_id, nickname, is_host, content, created_at FROM delft_event_messages WHERE event_id=? ORDER BY created_at ASC LIMIT 120',
            [eventId]
          ),
          isHost
            ? sql('SELECT nickname, created_at FROM delft_rsvps WHERE event_id=? ORDER BY created_at', [eventId])
            : Promise.resolve({ rows: [] }),
        ]);
        return json({
          contactHint: ev.contact_hint || '',
          cancelled: Boolean(Number(ev.cancelled || 0)),
          cancelReason: ev.cancel_reason || '',
          ...(isHost ? { attendees: rsvps.rows.map(x => ({ nickname: x.nickname, createdAt: x.created_at })) } : {}),
          messages: msgs.rows.map(m => ({
            id: m.id,
            nickname: m.nickname,
            isHost: Boolean(Number(m.is_host)),
            fromMe: m.user_id === user,
            content: m.content,
            createdAt: m.created_at,
          })),
        });
      }
      if (action === 'messages') {
        const maskBuyer = (otherId, email) => {
          const clean = String(email || '').trim().toLowerCase();
          const at = clean.indexOf('@');
          if (at > 0 && at < clean.length - 1) {
            const local = clean.slice(0, at);
            const domain = clean.slice(at + 1);
            const prefix = local.length <= 2 ? `${local[0]}*` : `${local.slice(0, 2)}***`;
            return `买家 ${prefix}@${domain}`;
          }
          return `买家 #${String(otherId || '').slice(0, 4)}`;
        };
        const [results, dealsRes] = await Promise.all([
          sql(`SELECT m.id, m.listing_id, m.sender_id, m.receiver_id, m.content, m.created_at, m.read_at,
            l.title AS listing_title, l.owner_id, l.seller_name, u.verified_email AS other_email
            FROM delft_messages m
            JOIN delft_listings l ON l.id=m.listing_id
            LEFT JOIN users u ON u.id=(CASE WHEN m.sender_id=? THEN m.receiver_id ELSE m.sender_id END)
            WHERE m.sender_id=? OR m.receiver_id=? ORDER BY m.created_at DESC LIMIT 100`, [user, user, user]),
          sql("SELECT target_id FROM delft_reactions WHERE target_type='listing_deal' AND kind='confirm' AND actor_key=?", [`u:${user}`]),
        ]);
        const confirmedListings = new Set(dealsRes.rows.map(r => String(r.target_id)));
        const messages = results.rows.map(m => {
          const otherId = m.sender_id === user ? m.receiver_id : m.sender_id;
          const otherLabel = otherId === m.owner_id
            ? `卖家 ${m.seller_name || ''}`.trim()
            : maskBuyer(otherId, m.other_email);
          return {
            id: m.id,
            listingId: m.listing_id,
            listingTitle: m.listing_title,
            ownerIsMe: m.owner_id === user,
            dealConfirmed: confirmedListings.has(String(m.listing_id)),
            fromMe: m.sender_id === user,
            otherId,
            otherLabel,
            content: m.content,
            createdAt: m.created_at,
            unread: m.receiver_id === user && !m.read_at,
          };
        });
        return json({
          messages,
          unreadCount: messages.filter(m => m.unread).length,
        });
      }
      if (action === 'studyProgress') {
        const row = (await sql('SELECT study_json, prep_json, updated_at FROM delft_study_progress WHERE user_id=?', [user])).rows[0];
        if (!row) return json({ progress: null });
        let study = null, prep = null;
        try { study = JSON.parse(row.study_json); } catch {}
        try { prep = JSON.parse(row.prep_json); } catch {}
        return json({ progress: { study, prep, updatedAt: row.updated_at } });
      }
      if (action === 'cloudDraft') {
        const row = (await sql('SELECT draft_json, updated_at FROM delft_cloud_drafts WHERE user_id=?', [user])).rows[0];
        if (!row) return json({ draft: null });
        try { return json({ draft: JSON.parse(row.draft_json), updatedAt: row.updated_at }); }
        catch { return json({ draft: null }); }
      }
      if (action === 'exportMyData') {
        const [profile, listings, hostedEvents, rsvps, messages, eventMessages, study, comments, reactions, policyPulse, civicReminders] = await Promise.all([
          sql('SELECT id, verified_email, nickname, home_city, deal_count FROM users WHERE id=?', [user]),
          sql('SELECT * FROM delft_listings WHERE owner_id=? ORDER BY created_at DESC', [user]),
          sql('SELECT * FROM delft_events WHERE host_id=? ORDER BY created_at DESC', [user]),
          sql('SELECT * FROM delft_rsvps WHERE user_id=? ORDER BY created_at DESC', [user]),
          sql('SELECT * FROM delft_messages WHERE sender_id=? OR receiver_id=? ORDER BY created_at DESC', [user, user]),
          sql('SELECT * FROM delft_event_messages WHERE user_id=? ORDER BY created_at DESC', [user]),
          sql('SELECT study_json, prep_json, updated_at FROM delft_study_progress WHERE user_id=?', [user]),
          sql('SELECT id, target_type, target_id, reply_to_name, content, created_at FROM delft_comments WHERE user_id=? AND deleted=0 ORDER BY created_at DESC', [user]),
          sql('SELECT target_type, target_id, kind, created_at FROM delft_reactions WHERE user_id=? ORDER BY created_at DESC', [user]),
          sql('SELECT topic_id, city, status, ruling, income_band, stay_plan, top_priority, voice_note, updated_at FROM delft_policy_pulse WHERE actor_key=? ORDER BY updated_at DESC', [`u:${user}`]),
          sql('SELECT topic_id, city, status, created_at FROM delft_civic_reminders WHERE user_id=? ORDER BY created_at DESC', [user]),
        ]);
        return json({
          exportedAt: new Date().toISOString(),
          account: profile.rows[0] || { id: user },
          listings: listings.rows.map(listingView),
          hostedEvents: hostedEvents.rows,
          rsvps: rsvps.rows,
          messages: messages.rows,
          eventMessages: eventMessages.rows,
          comments: comments.rows,
          reactions: reactions.rows,
          studyProgress: study.rows[0] || null,
          policyPulse: policyPulse.rows,
          civicReminders: civicReminders.rows,
        });
      }
      return json({ error: '未知请求' }, 404);
    }

    if (request.method !== 'POST') return json({ error: '不支持的方法' }, 405);

    // Public POST endpoints (rate-limited, accessible before sign-in)
    if (action === 'track' || action === 'submitFeedback' || action === 'reportContent' || action === 'toggleReaction' || action === 'recordQuizStat' || action === 'submitPolicyPulse') {
      let publicBody;
      try { publicBody = await request.json(); } catch { return json({ error: '请求内容不是有效 JSON' }, 400); }
      if (!publicBody || typeof publicBody !== 'object' || Array.isArray(publicBody)) {
        return json({ error: '请求内容格式有误' }, 400);
      }
      const nowIso = new Date().toISOString();
      if (action === 'submitPolicyPulse') {
        const actorKey = resolveActorKey(user, publicBody.clientId);
        if (!actorKey) return json({ error: '缺少匿名访客标识，请刷新重试' }, 400);
        if (!(await checkPublicQuota(request, 'policy_pulse', 30))) {
          return json({ error: '提交过于频繁，请稍后再试' }, 429);
        }
        const cid = cleanClientId(publicBody.clientId);
        const guestActorKey = cid ? `g:${cid}` : '';
        try {
          const summary = await savePolicyPulse({
            topic: clipped(publicBody.topic, 32) || 'nl-2027',
            actorKey,
            guestActorKey,
            userId: user || '',
            body: publicBody,
          });
          return json({ ok: true, ...summary });
        } catch (err) {
          return json({ error: err?.message || '提交失败，请检查所选选项' }, 400);
        }
      }
      if (action === 'toggleReaction') {
        const targetType = String(publicBody.targetType || '').trim();
        const targetId = cleanTargetId(publicBody.targetId);
        const kind = String(publicBody.kind || '').trim();
        const allowed = reactionRules[targetType];
        if (!allowed || !allowed.has(kind) || !targetId) {
          return json({ error: '无效的互动目标或类型' }, 400);
        }
        const actorKey = resolveActorKey(user, publicBody.clientId);
        if (!actorKey) return json({ error: '缺少访客标识，请刷新重试' }, 400);
        if (!(await checkPublicQuota(request, 'react', 240))) {
          return json({ error: '操作过于频繁，请稍后再试' }, 429);
        }
        const forceOn = publicBody.force === true;
        const forceOff = publicBody.force === false;
        const existed = (await sql(
          'SELECT 1 FROM delft_reactions WHERE target_type=? AND target_id=? AND kind=? AND actor_key=?',
          [targetType, targetId, kind, actorKey]
        )).rows.length > 0;
        let active = existed;
        if (existed && !forceOn) {
          await sql(
            'DELETE FROM delft_reactions WHERE target_type=? AND target_id=? AND kind=? AND actor_key=?',
            [targetType, targetId, kind, actorKey]
          );
          active = false;
        } else if (!existed && !forceOff) {
          await sql(
            'INSERT OR IGNORE INTO delft_reactions(target_type,target_id,kind,actor_key,user_id,created_at) VALUES(?,?,?,?,?,?)',
            [targetType, targetId, kind, actorKey, user || '', nowIso]
          );
          active = true;
        }
        const row = (await sql(
          'SELECT COUNT(*) AS n FROM delft_reactions WHERE target_type=? AND target_id=? AND kind=?',
          [targetType, targetId, kind]
        )).rows[0];
        return json({ ok: true, active, count: Number(row?.n || 0) });
      }
      if (action === 'recordQuizStat') {
        const quizType = String(publicBody.quizType || '').trim();
        const itemId = cleanTargetId(publicBody.itemId);
        const isCorrect = publicBody.isCorrect ? 1 : 0;
        const rawChoice = Number(publicBody.choice);
        const choice = Number.isInteger(rawChoice) && rawChoice >= 0 && rawChoice <= 10 ? rawChoice : -1;
        if (!quizStatTypes.has(quizType) || !itemId) return json({ error: '无效答题参数' }, 400);
        const actorKey = resolveActorKey(user, publicBody.clientId);
        if (!actorKey) return json({ error: '缺少访客标识' }, 400);
        if (!(await checkPublicQuota(request, 'quiz_stat', 300))) {
          const stats = await computeQuizStats(quizType, [itemId]);
          return json({ ok: true, stat: stats[itemId] || null });
        }
        await sql(
          `INSERT INTO delft_quiz_stats(quiz_type,item_id,actor_key,is_correct,choice,updated_at)
           VALUES(?,?,?,?,?,?)
           ON CONFLICT(quiz_type,item_id,actor_key) DO UPDATE SET is_correct=excluded.is_correct, choice=excluded.choice, updated_at=excluded.updated_at`,
          [quizType, itemId, actorKey, isCorrect, choice, nowIso]
        );
        const stats = await computeQuizStats(quizType, [itemId]);
        return json({ ok: true, stat: stats[itemId] || null });
      }
      if (action === 'track') {
        const ev = String(publicBody.event || '').trim();
        if (!funnelEvents.has(ev)) return json({ error: '未知统计事件' }, 400);
        if (!(await checkPublicQuota(request, 'track', 300))) return json({ ok: true });
        const day = nowIso.slice(0, 10);
        const rawSource = String(publicBody.source || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
        await sql(
          'INSERT INTO delft_metrics(day,event,hits) VALUES(?,?,1) ON CONFLICT(day,event) DO UPDATE SET hits=hits+1',
          [day, ev]
        );
        if (rawSource) {
          await sql(
            'INSERT INTO delft_sources(day,source,event,hits) VALUES(?,?,?,1) ON CONFLICT(day,source,event) DO UPDATE SET hits=hits+1',
            [day, rawSource, ev]
          );
        }
        return json({ ok: true });
      }
      if (action === 'submitFeedback') {
        const content = clipped(publicBody.content, 800);
        const category = feedbackCategories.has(publicBody.category) ? publicBody.category : '问题反馈';
        const contact = clipped(publicBody.contact, 100);
        const page = clipped(publicBody.page, 120);
        if (!content || content.length < 2) return json({ error: '请填写具体的反馈或建议内容' }, 400);
        if (!(await checkPublicQuota(request, 'feedback', 10))) {
          return json({ error: '今日提交反馈次数已达上限，感谢你的支持' }, 429);
        }
        await sql(
          'INSERT INTO delft_feedback(id,user_id,contact,category,content,page,created_at) VALUES(?,?,?,?,?,?,?)',
          [crypto.randomUUID(), user || 'guest', contact, category, content, page, nowIso]
        );
        if (process.env.ADMIN_NOTIFY_EMAIL) {
          await sendTransactionalEmail({
            toEmail: process.env.ADMIN_NOTIFY_EMAIL,
            subject: `【荷包反馈】${category}`,
            heading: `收到新的用户${category}`,
            lines: [content, contact ? `联系方式：${contact}` : '', page ? `所在页面：${page}` : ''],
            ctaLabel: '进入站长后台查看',
            ctaPath: '/mine?view=admin',
          });
        }
        return json({ ok: true });
      }
      if (action === 'reportContent') {
        const targetType = String(publicBody.targetType || '').trim();
        const targetId = clipped(publicBody.targetId, 80);
        const reason = reportReasons.has(publicBody.reason) ? publicBody.reason : '其他问题';
        const detail = clipped(publicBody.detail, 500);
        if (!reportTargets.has(targetType) || !targetId) {
          return json({ error: '请选择有效的举报对象和原因' }, 400);
        }
        if (!(await checkPublicQuota(request, 'report', 15))) {
          return json({ error: '今日举报提交次数过多，请稍后再试' }, 429);
        }
        await sql(
          'INSERT INTO delft_reports(id,reporter_id,target_type,target_id,reason,detail,created_at,status) VALUES(?,?,?,?,?,?,?,?)',
          [crypto.randomUUID(), user || 'guest', targetType, targetId, reason, detail, nowIso, 'open']
        );
        if (process.env.ADMIN_NOTIFY_EMAIL) {
          await sendTransactionalEmail({
            toEmail: process.env.ADMIN_NOTIFY_EMAIL,
            subject: `【荷包举报】${targetType} · ${reason}`,
            heading: '收到新的社区举报',
            lines: [`对象类型：${targetType}`, `对象 ID：${targetId}`, `原因：${reason}`, detail ? `补充说明：${detail}` : ''],
            ctaLabel: '前往站长后台处理',
            ctaPath: '/mine?view=admin',
          });
        }
        return json({ ok: true });
      }
    }

    if (!user) return json({ error: '发布、报名和私信需要先邮箱登录' }, 401);
    if (action !== 'deleteAccount' && await isUserBanned(user)) {
      return json({ error: '该账号因违反社区规则已被限制操作' }, 403);
    }

    let body;
    try { body = await request.json(); } catch { return json({ error: '请求内容不是有效 JSON' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: '请求内容格式有误' }, 400);
    const now = new Date().toISOString();
    if (Math.random() < 0.05) cleanupOldTempRows().catch(() => {});

    if (action === 'adminModerate') {
      if (!(await isAdminUser(user))) return json({ error: '仅管理员可执行审核操作' }, 403);
      const op = String(body.op || '').trim();
      if (op === 'deleteListing') {
        const id = clipped(body.listingId, 60);
        if (!id) return json({ error: '缺少 listingId' }, 400);
        const photos = (await sql('SELECT items_json FROM delft_listings WHERE id=?', [id])).rows.map(r => r.items_json);
        await sql('DELETE FROM delft_messages WHERE listing_id=?', [id]);
        await sql('DELETE FROM delft_listings WHERE id=?', [id]);
        await sql("UPDATE delft_reports SET status='resolved' WHERE target_type='listing' AND target_id=?", [id]);
        await deleteDbImagesFor(photos).catch(error => console.error('admin delete listing images', error));
        return json({ ok: true });
      }
      if (op === 'cancelEvent') {
        const id = clipped(body.eventId, 60);
        const reason = clipped(body.reason, 200) || '管理员已下架此活动';
        const existing = (await sql('SELECT id, title, starts_at, place, cancelled FROM delft_events WHERE id=?', [id])).rows[0];
        if (!existing) return json({ error: '活动不存在' }, 404);
        if (!Number(existing.cancelled)) {
          await sql('UPDATE delft_events SET cancelled=1, cancel_reason=?, updated_at=? WHERE id=?', [reason, now, id]);
          await notifyEventAttendees(id, () => ({
            subject: `【活动取消】「${existing.title}」已取消`,
            heading: `活动「${existing.title}」已被管理员取消`,
            lines: [`说明：${reason}`, `原定时间：${amsterdamTimeLabel(existing.starts_at)}`],
            ctaLabel: '查看其他同城活动',
            ctaPath: '/events',
          }));
        }
        await sql("UPDATE delft_reports SET status='resolved' WHERE target_type='event' AND target_id=?", [id]);
        return json({ ok: true });
      }
      if (op === 'resolveReport') {
        const reportId = clipped(body.reportId, 60);
        if (!reportId) return json({ error: '缺少 reportId' }, 400);
        await sql("UPDATE delft_reports SET status='resolved' WHERE id=?", [reportId]);
        return json({ ok: true });
      }
      if (op === 'deleteComment') {
        const commentId = clipped(body.commentId, 80);
        if (!commentId) return json({ error: '缺少 commentId' }, 400);
        await sql('UPDATE delft_comments SET deleted=1 WHERE id=?', [commentId]);
        await sql("UPDATE delft_reports SET status='resolved' WHERE target_type='comment' AND target_id=?", [commentId]);
        return json({ ok: true });
      }
      if (op === 'banUser') {
        const targetUserId = clipped(body.userId, 90);
        const reason = clipped(body.reason, 200) || '违反社区安全规则';
        if (!targetUserId || targetUserId === user) return json({ error: '无效的目标账号' }, 400);
        const uRow = (await sql('SELECT verified_email FROM users WHERE id=?', [targetUserId])).rows[0];
        const email = String(uRow?.verified_email || '').trim().toLowerCase();
        await sql(
          'INSERT INTO delft_banned_users(user_id,email,reason,created_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email, reason=excluded.reason',
          [targetUserId, email, reason, now]
        );
        await sql('UPDATE delft_comments SET deleted=1 WHERE user_id=?', [targetUserId]);
        const ownedPhotos = (await sql('SELECT items_json FROM delft_listings WHERE owner_id=?', [targetUserId])).rows.map(r => r.items_json);
        await sql('DELETE FROM delft_messages WHERE listing_id IN (SELECT id FROM delft_listings WHERE owner_id=?)', [targetUserId]);
        await sql('DELETE FROM delft_listings WHERE owner_id=?', [targetUserId]);
        await deleteDbImagesFor(ownedPhotos).catch(() => {});
        const activeHosted = (await sql('SELECT id, title, starts_at FROM delft_events WHERE host_id=? AND cancelled=0 AND starts_at>?', [targetUserId, now])).rows;
        for (const ev of activeHosted) {
          await sql('UPDATE delft_events SET cancelled=1, cancel_reason=?, updated_at=? WHERE id=?', ['发起人账号违规已被限制', now, ev.id]);
          await notifyEventAttendees(ev.id, () => ({
            subject: `【活动取消】「${ev.title}」已取消`,
            heading: `活动「${ev.title}」已取消`,
            lines: [`原因：发起人账号因违规已被限制`, `原定时间：${amsterdamTimeLabel(ev.starts_at)}`],
            ctaLabel: '查看其他活动',
            ctaPath: '/events',
          }));
        }
        return json({ ok: true });
      }
      if (op === 'unbanUser') {
        const targetUserId = clipped(body.userId, 90);
        if (!targetUserId) return json({ error: '缺少 userId' }, 400);
        await sql('DELETE FROM delft_banned_users WHERE user_id=?', [targetUserId]);
        return json({ ok: true });
      }
      if (op === 'refreshDailyNews') {
        try {
          const res = await generateDailyNews({ force: Boolean(body.force) });
          return json({ ok: true, day: res.day, count: res.count, skipped: Boolean(res.skipped) });
        } catch (err) {
          return json({ error: err?.message || '今日简报刷新失败，请稍后重试' }, 502);
        }
      }
      return json({ error: '未知审核操作' }, 400);
    }

    if (action === 'createListing') {
      if (!(await checkPublicQuota(request, 'create_listing', 15))) {
        return json({ error: '今日发布闲置次数过多，请明天再试' }, 429);
      }
      const { city, seller, title, pickup, note, items } = listingFields(body);
      const active = await sql('SELECT COUNT(*) AS n FROM delft_listings WHERE owner_id=? AND updated_at>?', [user, new Date(Date.now() - 30 * 86400000).toISOString()]);
      if (Number(active.rows[0]?.n) >= 30) return json({ error: '最近发布数量过多' }, 429);
      const id = crypto.randomUUID();
      await sql(`INSERT INTO delft_listings
        (id,owner_id,seller_name,title,pickup,note,items_json,created_at,updated_at,city)
        VALUES(?,?,?,?,?,?,?,?,?,?)`, [id, user, seller, title, pickup, note, JSON.stringify(items), now, now, city]);
      return json({ ok: true, id, updatedAt: now });
    }
    if (action === 'updateListing' || action === 'refreshListing') {
      const id = clipped(body.listingId, 60);
      const row = (await sql('SELECT * FROM delft_listings WHERE id=?', [id])).rows[0];
      if (!row) return json({ error: '清仓页不存在' }, 404);
      if (row.owner_id !== user) return json({ error: '无权修改其他人的清仓页' }, 403);
      const updatedAt = nextUpdate(row);
      let result;
      if (action === 'updateListing') {
        if (!body.expectedUpdatedAt || body.expectedUpdatedAt !== row.updated_at) {
          return json({ error: '清仓页已在其他窗口更新，请重新打开编辑后再保存' }, 409);
        }
        const { city, seller, title, pickup, note, items } = listingFields(body);
        result = await sql(`UPDATE delft_listings SET city=?,seller_name=?,title=?,pickup=?,note=?,items_json=?,updated_at=?
          WHERE id=? AND owner_id=? AND updated_at=?`, [city, seller, title, pickup, note, JSON.stringify(items), updatedAt, id, user, row.updated_at]);
      } else {
        result = await sql('UPDATE delft_listings SET updated_at=? WHERE id=? AND owner_id=? AND updated_at=?', [updatedAt, id, user, row.updated_at]);
      }
      if (!result.affected) return json({ error: '清仓页刚刚发生变化，请刷新后重试' }, 409);
      return json({ ok: true, id, updatedAt });
    }
    if (action === 'deleteListing') {
      const id = clipped(body.listingId, 60);
      const owner = (await sql('SELECT owner_id FROM delft_listings WHERE id=?', [id])).rows[0];
      if (!owner) return json({ error: '页面不存在' }, 404);
      if (owner.owner_id !== user) return json({ error: '无权删除' }, 403);
      const photos = (await sql('SELECT items_json FROM delft_listings WHERE id=?', [id])).rows.map(r => r.items_json);
      await sql('DELETE FROM delft_messages WHERE listing_id=?', [id]);
      await sql('DELETE FROM delft_listings WHERE id=? AND owner_id=?', [id, user]);
      await deleteDbImagesFor(photos).catch(error => console.error('delete listing images', error));
      return json({ ok: true });
    }
    if (action === 'updateStatus' || action === 'updateItem') {
      const id = clipped(body.listingId, 60), itemId = clipped(body.itemId, 60);
      const hasStatus = body.status !== undefined;
      const hasPrice = action === 'updateItem' && Object.hasOwn(body, 'price');
      if (action === 'updateStatus' && !statuses.has(body.status)) return json({ error: '无效状态' }, 400);
      if (hasStatus && !statuses.has(body.status)) return json({ error: '无效状态' }, 400);
      let nextPrice;
      if (hasPrice) {
        if (body.price === '' || body.price === null) nextPrice = null;
        else {
          const parsed = Number(body.price);
          if (!['string', 'number'].includes(typeof body.price) || !Number.isFinite(parsed) || parsed < 0 || parsed > 10000) {
            return json({ error: '价格须在 €0–10,000 之间，或留空表示待议' }, 400);
          }
          nextPrice = parsed;
        }
      }
      if (!hasStatus && !hasPrice) return json({ error: '没有需要更新的字段' }, 400);
      const result = await sql('SELECT owner_id,items_json,updated_at FROM delft_listings WHERE id=?', [id]);
      const row = result.rows[0];
      if (!row) return json({ error: '清仓页不存在' }, 404);
      if (row.owner_id !== user) return json({ error: '无权修改其他人的商品' }, 403);
      const items = JSON.parse(row.items_json);
      const item = items.find(i => i.id === itemId);
      if (!item) return json({ error: '商品不存在' }, 404);
      if (hasStatus) item.status = body.status;
      if (hasPrice) item.price = nextPrice;
      const updatedAt = nextUpdate(row);
      const saved = await sql('UPDATE delft_listings SET items_json=?,updated_at=? WHERE id=? AND owner_id=? AND items_json=? AND updated_at=?', [JSON.stringify(items), updatedAt, id, user, row.items_json, row.updated_at]);
      if (!saved.affected) return json({ error: '其他窗口刚刚更新了商品，请刷新后重试' }, 409);
      return json({ ok: true, updatedAt, item: { id: item.id, status: item.status, price: item.price } });
    }
    if (action === 'createEvent') {
      if (!(await checkPublicQuota(request, 'create_event', 10))) {
        return json({ error: '今日发布次数过多，请明天再试' }, 429);
      }
      const mode = body.mode === 'online' || body.city === 'online' ? 'online' : 'offline';
      const scheduleType = body.scheduleType === 'flexible' ? 'flexible' : 'fixed';
      const kind = body.kind === 'help' || helpCategories.has(body.category) ? 'help' : 'buddy';
      const direction = kind === 'help' ? (body.direction === 'offer' ? 'offer' : 'ask') : '';
      const reward = kind === 'help' ? clipped(body.reward, 30) : '';
      const title = clipped(body.title, 75), host = clipped(body.host, 35), place = clipped(body.place, 100);
      const description = clipped(body.description, 450), contactHint = clipped(body.contactHint, 180);
      const scheduleNote = scheduleType === 'flexible' ? clipped(body.scheduleNote, 80) : '';
      const tags = normalizeBuddyTags(body.tags);
      const capacity = body.capacity != null ? Number(body.capacity) : (kind === 'help' ? 2 : 4);
      const city = mode === 'online' ? 'online' : (body.city || 'delft');
      if (mode === 'offline' && !validCities.has(city)) return json({ error: '请选择所在城市' }, 400);
      let date;
      if (scheduleType === 'flexible') {
        const validDays = Math.min(60, Math.max(7, Math.round(Number(body.validDays) || 30)));
        date = new Date(Date.now() + validDays * 86400000);
        if (!scheduleNote || scheduleNote.length < 2) {
          return json({ error: kind === 'help' ? '请填写大致时间范围或借还时间（如：本周内 / 12 月 20–28 日）' : '请填写约定频率或时间说明（如：每周二晚 20:00 / 周末随时约）' }, 400);
        }
      } else {
        date = new Date(body.startsAt);
        const minLeadMs = kind === 'help' ? 900000 : 3600000;
        if (!Number.isFinite(date.getTime()) || date.getTime() < Date.now() + minLeadMs || date.getTime() > Date.now() + 60 * 86400000) {
          return json({ error: kind === 'help' ? '请选择有效的时间（至少提前 15 分钟，60 天以内）' : '请选择有效的集合时间（至少提前 1 小时，60 天以内）' }, 400);
        }
      }
      if (!title || !host || !place ||
        !Number.isInteger(capacity) || capacity < 2 || capacity > 12 || !categories.has(body.category)) {
        return json({ error: kind === 'help' ? '请填写完整的互助信息（标题、类别与区域/路线）' : '请填写有效搭子信息（2–12 人，含类别与方式/地点）' }, 400);
      }
      const count = await sql('SELECT COUNT(*) AS n FROM delft_events WHERE host_id=? AND created_at>?', [user, new Date(Date.now() - 30 * 86400000).toISOString()]);
      if (Number(count.rows[0]?.n) >= 12) return json({ error: '30天内发布搭子与互助已达上限' }, 429);
      const id = crypto.randomUUID();
      await sql(`INSERT INTO delft_events
        (id,host_id,host_name,title,category,starts_at,place,description,capacity,created_at,city,contact_hint,updated_at,mode,schedule_type,schedule_note,tags_json,kind,direction,reward)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [id, user, host, title, body.category, date.toISOString(), place, description, capacity, now, city, contactHint, now, mode, scheduleType, scheduleNote, JSON.stringify(tags), kind, direction, reward]
      );
      return json({ ok: true, id });
    }
    if (action === 'updateEvent') {
      const id = clipped(body.eventId, 60);
      const existing = (await sql(
        `SELECT e.*, (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id) AS rsvp_count
         FROM delft_events e WHERE e.id=?`, [id]
      )).rows[0];
      if (!existing) return json({ error: '帖子不存在' }, 404);
      if (existing.host_id !== user) return json({ error: '仅发起人可修改安排' }, 403);
      if (Number(existing.cancelled)) return json({ error: '已取消或已结束的帖子不可修改' }, 400);
      const kind = existing.kind === 'help' || helpCategories.has(existing.category) ? 'help' : 'buddy';
      const scheduleType = existing.schedule_type === 'flexible' ? 'flexible' : 'fixed';
      const place = clipped(body.place ?? existing.place, 100);
      const description = clipped(body.description ?? existing.description, 450);
      const contactHint = clipped(body.contactHint ?? existing.contact_hint, 180);
      const reward = kind === 'help' ? clipped(body.reward ?? existing.reward, 30) : (existing.reward || '');
      const scheduleNote = scheduleType === 'flexible'
        ? clipped(body.scheduleNote ?? existing.schedule_note, 80)
        : (existing.schedule_note || '');
      const tags = body.tags !== undefined ? normalizeBuddyTags(body.tags) : parseBuddyTags(existing.tags_json);
      let date;
      if (scheduleType === 'flexible') {
        if (!scheduleNote || scheduleNote.length < 2) return json({ error: '请填写时间说明' }, 400);
        if (body.validDays != null) {
          const validDays = Math.min(60, Math.max(7, Math.round(Number(body.validDays) || 30)));
          date = new Date(Date.now() + validDays * 86400000);
        } else {
          date = new Date(existing.starts_at);
        }
      } else {
        date = body.startsAt ? new Date(body.startsAt) : new Date(existing.starts_at);
        if (!Number.isFinite(date.getTime()) || date.getTime() < Date.now() + 900000 || date.getTime() > Date.now() + 60 * 86400000) {
          return json({ error: '请检查修改后的时间（须在未来 15 分钟至 60 天内）' }, 400);
        }
      }
      const capacity = body.capacity != null ? Number(body.capacity) : Number(existing.capacity);
      const minCap = Math.max(2, Number(existing.rsvp_count || 0) + 1);
      if (!place || !Number.isInteger(capacity) || capacity < minCap || capacity > 12) {
        return json({ error: `请检查修改后的时间、地点或人数上限（当前至少 ${minCap} 人）` }, 400);
      }
      const nextStarts = date.toISOString();
      await sql(
        'UPDATE delft_events SET starts_at=?, place=?, description=?, contact_hint=?, capacity=?, schedule_note=?, tags_json=?, reward=?, updated_at=? WHERE id=? AND host_id=?',
        [nextStarts, place, description, contactHint, capacity, scheduleNote, JSON.stringify(tags), reward, now, id, user]
      );
      const scheduleChanged = nextStarts !== existing.starts_at || place !== existing.place || scheduleNote !== (existing.schedule_note || '') || contactHint !== (existing.contact_hint || '') || reward !== (existing.reward || '');
      if (scheduleChanged && Number(existing.rsvp_count) > 0) {
        const updatedView = { ...existing, starts_at: nextStarts, place, schedule_note: scheduleNote, kind };
        await notifyEventAttendees(id, () => ({
          dedupeKey: `ev-update:${id}:${nextStarts}:${place}:${scheduleNote}:${reward}`,
          cooldownMs: 60000,
          subject: `${kind === 'help' ? '【互助变更】' : '【活动变更】'}「${existing.title}」安排已更新`,
          heading: `你参与的${kind === 'help' ? '同城互助' : '搭子邀约'}「${existing.title}」更新了安排`,
          lines: [
            `最新时间：${eventScheduleLabel(updatedView)}`,
            `最新方式/地点：${eventLocationLabel(updatedView)}`,
            reward ? `酬谢/分摊方式：${reward}` : '',
            contactHint ? `联络说明：${contactHint}` : '',
          ],
          ctaLabel: '查看最新安排',
          ctaPath: `/events?event=${encodeURIComponent(id)}`,
        }));
      }
      return json({ ok: true, id });
    }
    if (action === 'rsvp') {
      const id = clipped(body.eventId, 60), nickname = clipped(body.nickname, 35);
      if (!nickname) return json({ error: '请填写你的称呼' }, 400);
      // INSERT ... SELECT keeps the capacity check and RSVP insertion atomic in SQLite.
      const result = await sql(`INSERT OR IGNORE INTO delft_rsvps(event_id,user_id,nickname,created_at)
        SELECT e.id,?,?,? FROM delft_events e
        WHERE e.id=? AND e.cancelled=0 AND e.host_id<>? AND e.starts_at>?
          AND (SELECT COUNT(*) FROM delft_rsvps WHERE event_id=e.id) < e.capacity-1`,
        [user, nickname, now, id, user, now]
      );
      if (!result.affected) return json({ error: '名额已满、已响应或已结束' }, 409);
      const ev = (await sql(
        `SELECT e.host_id, e.title, e.starts_at, e.place, e.city, e.mode, e.kind, e.direction, e.reward, e.category, e.schedule_type, e.schedule_note, e.capacity, e.contact_hint,
          (SELECT COUNT(*) FROM delft_rsvps r WHERE r.event_id=e.id) AS rsvp_count
         FROM delft_events e WHERE e.id=?`, [id]
      )).rows[0];
      if (ev) {
        const isHelp = ev.kind === 'help' || helpCategories.has(ev.category);
        await sendTransactionalEmail({
          toUserId: ev.host_id,
          dedupeKey: `rsvp:${id}:${user}`,
          cooldownMs: 300000,
          subject: isHelp ? `新互助响应：${nickname} 响应了「${ev.title}」` : `新报名提醒：${nickname} 加入了「${ev.title}」`,
          heading: isHelp ? `${nickname} 刚刚响应了你的同城互助` : `${nickname} 刚刚加入了你的搭子邀约`,
          lines: [
            `${isHelp ? '互助主题' : '搭子'}：${ev.title}`,
            isHelp ? (ev.reward ? `酬谢/分摊：${ev.reward}` : '') : `当前人数：${Number(ev.rsvp_count || 0) + 1} / ${ev.capacity} 人`,
            `时间与地点：${eventScheduleLabel(ev)} · ${eventLocationLabel(ev)}`,
          ],
          ctaLabel: isHelp ? '进入互助沟通' : '查看报名名单与沟通过程',
          ctaPath: `/events?event=${encodeURIComponent(id)}`,
        });
      }
      return json({ ok: true, contactHint: ev?.contact_hint || '' });
    }
    if (action === 'cancelRsvp') {
      const eventId = clipped(body.eventId, 60);
      const prior = (await sql(
        `SELECT r.nickname, e.id, e.host_id, e.title, e.starts_at, e.place, e.city, e.mode, e.kind, e.category, e.schedule_type, e.schedule_note, e.capacity, e.cancelled
         FROM delft_rsvps r JOIN delft_events e ON e.id=r.event_id
         WHERE r.event_id=? AND r.user_id=?`, [eventId, user]
      )).rows[0];
      const deleted = await sql('DELETE FROM delft_rsvps WHERE event_id=? AND user_id=?', [eventId, user]);
      if (deleted.affected && prior && !Number(prior.cancelled) && Date.parse(prior.starts_at) > Date.now()) {
        const rem = (await sql('SELECT COUNT(*) AS n FROM delft_rsvps WHERE event_id=?', [eventId])).rows[0];
        const isHelp = prior.kind === 'help' || helpCategories.has(prior.category);
        await sendTransactionalEmail({
          toUserId: prior.host_id,
          dedupeKey: `cancel-rsvp:${eventId}:${user}`,
          cooldownMs: 300000,
          subject: isHelp ? `互助变动：${prior.nickname} 取消了「${prior.title}」对接` : `报名变动：${prior.nickname} 取消了「${prior.title}」报名`,
          heading: `${prior.nickname} 取消了「${prior.title}」的${isHelp ? '互助对接' : '报名'}`,
          lines: [
            isHelp ? '该互助名额已重新开放给其他同城荷友。' : `当前人数：${Number(rem?.n || 0) + 1} / ${prior.capacity} 人（空位已重新开放）`,
            `时间与地点：${eventScheduleLabel(prior)} · ${eventLocationLabel(prior)}`,
          ],
          ctaLabel: '查看最新沟通',
          ctaPath: `/events?event=${encodeURIComponent(eventId)}`,
        });
      }
      return json({ ok: true });
    }
    if (action === 'cancelEvent') {
      const id = clipped(body.eventId, 60);
      const reason = clipped(body.reason, 180);
      const ev = (await sql('SELECT title, starts_at, place, city, mode, kind, category, schedule_type, schedule_note, host_name FROM delft_events WHERE id=? AND host_id=? AND cancelled=0', [id, user])).rows[0];
      const res = await sql('UPDATE delft_events SET cancelled=1, cancel_reason=?, updated_at=? WHERE id=? AND host_id=? AND cancelled=0', [reason, now, id, user]);
      if (res.affected && ev) {
        const isHelp = ev.kind === 'help' || helpCategories.has(ev.category);
        await notifyEventAttendees(id, () => ({
          subject: isHelp ? `【互助结束】「${ev.title}」已关闭` : `【搭子取消】「${ev.title}」已取消`,
          heading: isHelp ? `你参与的同城互助「${ev.title}」已被发起人关闭` : `很抱歉，你报名的搭子邀约「${ev.title}」已被发起人取消`,
          lines: [
            `原定时间：${eventScheduleLabel(ev)}`,
            `原定地点：${eventLocationLabel(ev)}`,
            reason ? `说明：${reason}` : (isHelp ? '发起人已关闭该条互助。' : '发起人临时取消了本次邀约。'),
          ],
          ctaLabel: '看看其他搭子与同城互助',
          ctaPath: '/events',
        }));
      }
      return json({ ok: true });
    }
    if (action === 'sendEventMessage') {
      const eventId = clipped(body.eventId, 60), content = clipped(body.content, 400);
      if (!content) return json({ error: '请输入留言内容' }, 400);
      const ev = (await sql(
        `SELECT e.id, e.host_id, e.host_name, e.title, e.cancelled,
          (SELECT nickname FROM delft_rsvps r WHERE r.event_id=e.id AND r.user_id=?) AS rsvp_nick
         FROM delft_events e WHERE e.id=?`, [user, eventId]
      )).rows[0];
      if (!ev) return json({ error: '活动不存在' }, 404);
      if (Number(ev.cancelled)) return json({ error: '活动已取消，无法继续留言' }, 400);
      const isHost = ev.host_id === user;
      if (!isHost && !ev.rsvp_nick) return json({ error: '仅已报名成员和组织者可在活动内沟通' }, 403);
      const recent = (await sql('SELECT COUNT(*) AS n FROM delft_event_messages WHERE user_id=? AND created_at>?', [user, new Date(Date.now() - 86400000).toISOString()])).rows[0];
      if (Number(recent?.n) >= 60) return json({ error: '今日活动留言次数已达上限' }, 429);
      const senderNick = isHost ? ev.host_name : ev.rsvp_nick;
      await sql(
        'INSERT INTO delft_event_messages(id,event_id,user_id,nickname,is_host,content,created_at) VALUES(?,?,?,?,?,?,?)',
        [crypto.randomUUID(), eventId, user, senderNick, isHost ? 1 : 0, content, now]
      );
      if (isHost) {
        await notifyEventAttendees(eventId, row => ({
          dedupeKey: `ev-msg-host:${eventId}:${row.user_id}`,
          cooldownMs: 600000,
          subject: `【集合沟通】发起人在「${ev.title}」发布了新消息`,
          heading: `发起人 ${senderNick} 在「${ev.title}」留言了`,
          lines: [`「${content}」`],
          ctaLabel: '打开活动查看并回复',
          ctaPath: `/events?event=${encodeURIComponent(eventId)}`,
        }));
      } else {
        await sendTransactionalEmail({
          toUserId: ev.host_id,
          dedupeKey: `ev-msg-guest:${eventId}`,
          cooldownMs: 300000,
          subject: `【活动留言】${senderNick} 在「${ev.title}」发来消息`,
          heading: `参与者 ${senderNick} 在「${ev.title}」留言`,
          lines: [`「${content}」`],
          ctaLabel: '查看活动留言',
          ctaPath: `/events?event=${encodeURIComponent(eventId)}`,
        });
      }
      return json({ ok: true });
    }
    if (action === 'sendMessage') {
      const listingId = clipped(body.listingId, 60), content = clipped(body.content, 500), receiver = clipped(body.receiverId, 90);
      if (!content) return json({ error: '请输入消息内容' }, 400);
      const listing = (await sql('SELECT owner_id, title, seller_name FROM delft_listings WHERE id=?', [listingId])).rows[0];
      if (!listing) return json({ error: '商品信息不存在' }, 404);
      // Buyers can only contact listing owners; owners can reply to buyers who already contacted them.
      if (listing.owner_id !== user) {
        if (receiver && receiver !== listing.owner_id) return json({ error: '不能向此用户发送消息' }, 403);
      } else {
        const prior = (await sql('SELECT id FROM delft_messages WHERE listing_id=? AND sender_id=? AND receiver_id=? LIMIT 1', [listingId, receiver, user])).rows[0];
        if (!receiver || !prior) return json({ error: '只能回复已经咨询的买家' }, 403);
      }
      const recipient = listing.owner_id !== user ? listing.owner_id : receiver;
      const messagesToday = (await sql('SELECT COUNT(*) AS n FROM delft_messages WHERE sender_id=? AND created_at>?', [user, new Date(Date.now() - 86400000).toISOString()])).rows[0];
      if (Number(messagesToday?.n) >= 80) return json({ error: '今日消息数量已达上限' }, 429);
      await sql('INSERT INTO delft_messages(id,listing_id,sender_id,receiver_id,content,created_at) VALUES(?,?,?,?,?,?)', [crypto.randomUUID(), listingId, user, recipient, content, now]);

      const isBuyerToSeller = listing.owner_id !== user;
      await sendTransactionalEmail({
        toUserId: recipient,
        dedupeKey: `msg:${listingId}:${user}:${recipient}`,
        cooldownMs: 300000,
        subject: isBuyerToSeller
          ? `【闲置咨询】有人询问你的「${listing.title}」`
          : `【卖家回复】关于「${listing.title}」的新消息`,
        heading: isBuyerToSeller
          ? `有买家向你咨询「${listing.title}」`
          : `卖家 ${listing.seller_name} 回复了你的咨询`,
        lines: [`消息内容：「${content}」`],
        ctaLabel: '前往「我的 → 私信」回复',
        ctaPath: '/mine?view=messages',
      });
      return json({ ok: true });
    }
    if (action === 'markRead') {
      const listingId = clipped(body.listingId, 60);
      const otherId = clipped(body.otherId, 90);
      if (listingId && otherId) {
        await sql(
          'UPDATE delft_messages SET read_at=? WHERE receiver_id=? AND listing_id=? AND sender_id=? AND read_at IS NULL',
          [now, user, listingId, otherId]
        );
      } else {
        await sql('UPDATE delft_messages SET read_at=? WHERE receiver_id=? AND read_at IS NULL', [now, user]);
      }
      const unreadRow = (await sql('SELECT COUNT(*) AS n FROM delft_messages WHERE receiver_id=? AND read_at IS NULL', [user])).rows[0];
      return json({ ok: true, unreadCount: Number(unreadRow?.n || 0) });
    }
    if (action === 'saveStudyProgress') {
      const studyJson = JSON.stringify(body.study ?? {});
      const prepJson = JSON.stringify(body.prep ?? {});
      if (studyJson.length > 80000 || prepJson.length > 80000) {
        return json({ error: '学习记录体积超出上限' }, 400);
      }
      await sql(
        `INSERT INTO delft_study_progress(user_id,study_json,prep_json,updated_at) VALUES(?,?,?,?)
         ON CONFLICT(user_id) DO UPDATE SET study_json=excluded.study_json, prep_json=excluded.prep_json, updated_at=excluded.updated_at`,
        [user, studyJson, prepJson, now]
      );
      return json({ ok: true, updatedAt: now });
    }
    if (action === 'saveCloudDraft') {
      const raw = JSON.stringify(body.draft ?? {});
      if (raw.length > 150000) return json({ error: '云端草稿过大' }, 400);
      await sql(
        `INSERT INTO delft_cloud_drafts(user_id,draft_json,updated_at) VALUES(?,?,?)
         ON CONFLICT(user_id) DO UPDATE SET draft_json=excluded.draft_json, updated_at=excluded.updated_at`,
        [user, raw, now]
      );
      return json({ ok: true, updatedAt: now });
    }
    if (action === 'deleteCloudDraft') {
      await sql('DELETE FROM delft_cloud_drafts WHERE user_id=?', [user]);
      return json({ ok: true });
    }
    if (action === 'updateProfile') {
      const nick = clipped(body.nickname, 20);
      const homeCity = String(body.homeCity || '').trim();
      if (!profileCities.has(homeCity)) return json({ error: '请选择有效的常驻城市' }, 400);
      await sql('UPDATE users SET nickname=?, home_city=? WHERE id=?', [nick, homeCity, user]);
      const row = (await sql('SELECT nickname, home_city, deal_count FROM users WHERE id=?', [user])).rows[0] || {};
      return json({
        ok: true,
        profile: {
          nickname: row.nickname || '',
          homeCity: row.home_city || '',
          homeCityLabel: row.home_city ? (profileCityLabels[row.home_city] || row.home_city) : '',
          dealCount: Number(row.deal_count || 0),
        },
      });
    }
    if (action === 'postComment') {
      const targetType = String(body.targetType || '').trim();
      const targetId = cleanTargetId(body.targetId);
      const content = clipped(body.content, 300);
      const replyToId = cleanTargetId(body.replyToId);
      const targetLabel = clipped(body.targetLabel, 80);
      if (!commentTypes.has(targetType) || !targetId) return json({ error: '无效的评论目标' }, 400);
      if (!content || content.length < 2) return json({ error: '请至少输入 2 个字' }, 400);
      const dailyCount = (await sql(
        'SELECT COUNT(*) AS n FROM delft_comments WHERE user_id=? AND created_at>?',
        [user, new Date(Date.now() - 86400000).toISOString()]
      )).rows[0];
      if (Number(dailyCount?.n) >= 40) return json({ error: '今日发言次数已达上限，明天再来聊聊吧' }, 429);

      const uRow = (await sql('SELECT verified_email, nickname, home_city FROM users WHERE id=?', [user])).rows[0] || {};
      const authorName = displayNameForUser(uRow, user);
      const authorCity = profileCities.has(uRow.home_city) ? uRow.home_city : '';

      let replyUserId = '';
      let replyName = '';
      if (replyToId) {
        const parent = (await sql(
          'SELECT user_id, author_name FROM delft_comments WHERE id=? AND target_type=? AND target_id=? AND deleted=0',
          [replyToId, targetType, targetId]
        )).rows[0];
        if (parent) {
          replyUserId = parent.user_id || '';
          replyName = parent.author_name || '';
        }
      }

      let ownerId = '';
      let ownerTitle = targetLabel;
      if (targetType === 'event_q') {
        const ev = (await sql('SELECT host_id, title, cancelled FROM delft_events WHERE id=?', [targetId])).rows[0];
        if (!ev) return json({ error: '搭子邀约不存在' }, 404);
        if (Number(ev.cancelled)) return json({ error: '该邀约已取消' }, 400);
        ownerId = ev.host_id;
        ownerTitle = ev.title || ownerTitle;
      } else if (targetType === 'listing_q') {
        const l = (await sql('SELECT owner_id, title FROM delft_listings WHERE id=?', [targetId])).rows[0];
        if (!l) return json({ error: '商品信息不存在' }, 404);
        ownerId = l.owner_id;
        ownerTitle = l.title || ownerTitle;
      }

      const id = crypto.randomUUID();
      await sql(
        `INSERT INTO delft_comments(id,target_type,target_id,user_id,author_name,author_city,reply_to_id,reply_to_user_id,reply_to_name,content,created_at,deleted)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,0)`,
        [id, targetType, targetId, user, authorName, authorCity, replyToId, replyUserId, replyName, content, now]
      );

      // Polite deduped email alerts on direct replies or host/seller public Q&A
      const ctaByType = {
        news: '/news',
        pulse: '/news',
        city_event: `/news?activity=${encodeURIComponent(targetId)}`,
        event_q: `/events?event=${encodeURIComponent(targetId)}`,
        listing_q: `/market?item=${encodeURIComponent(targetId)}`,
        a2_note: '/dutch-a2',
        guide: `/guides?id=${encodeURIComponent(targetId)}`,
      };
      const notified = new Set([user]);
      if (replyUserId && !notified.has(replyUserId)) {
        notified.add(replyUserId);
        await sendTransactionalEmail({
          toUserId: replyUserId,
          dedupeKey: `cm-reply:${targetType}:${targetId}:${replyUserId}`,
          cooldownMs: 600000,
          subject: `【荷包回复】${authorName} 回复了你的留言`,
          heading: `${authorName} 回复了你${ownerTitle ? `（${ownerTitle}）` : ''}`,
          lines: [`「${content}」`],
          ctaLabel: '前往查看回复',
          ctaPath: ctaByType[targetType] || '/mine',
        });
      }
      if (ownerId && !notified.has(ownerId)) {
        notified.add(ownerId);
        const kindLabel = targetType === 'event_q' ? '搭子公开提问' : '闲置公开问答';
        await sendTransactionalEmail({
          toUserId: ownerId,
          dedupeKey: `cm-owner:${targetType}:${targetId}:${ownerId}`,
          cooldownMs: 300000,
          subject: `【${kindLabel}】${authorName} 在「${ownerTitle}」留言了`,
          heading: `${authorName} 在你的「${ownerTitle}」下问了一句`,
          lines: [`「${content}」`, '回复后所有浏览者都能看到，可减少重复私信。'],
          ctaLabel: '去回复这条提问',
          ctaPath: ctaByType[targetType] || '/mine',
        });
      }

      return json({
        ok: true,
        comment: {
          id,
          authorName,
          authorCity: authorCity ? (profileCityLabels[authorCity] || authorCity) : '',
          isHost: Boolean(ownerId && ownerId === user),
          replyToName: replyName,
          content,
          createdAt: now,
          likes: 0,
          liked: false,
          canDelete: true,
        },
      }, 201);
    }
    if (action === 'deleteComment') {
      const commentId = cleanTargetId(body.commentId);
      if (!commentId) return json({ error: '缺少评论编号' }, 400);
      const row = (await sql('SELECT user_id FROM delft_comments WHERE id=? AND deleted=0', [commentId])).rows[0];
      if (!row) return json({ error: '评论不存在或已删除' }, 404);
      if (row.user_id !== user && !(await isAdminUser(user))) {
        return json({ error: '只能删除自己的评论' }, 403);
      }
      await sql('UPDATE delft_comments SET deleted=1 WHERE id=?', [commentId]);
      return json({ ok: true });
    }
    if (action === 'confirmDeal') {
      const listingId = clipped(body.listingId, 60);
      if (!listingId) return json({ error: '缺少商品清单编号' }, 400);
      const listing = (await sql('SELECT owner_id, title FROM delft_listings WHERE id=?', [listingId])).rows[0];
      if (!listing) return json({ error: '商品清单不存在' }, 404);
      if (listing.owner_id === user) return json({ error: '不能给自己确认成交' }, 400);
      const exchanged = (await sql(
        'SELECT 1 FROM delft_messages WHERE listing_id=? AND (sender_id=? OR receiver_id=?) LIMIT 1',
        [listingId, user, user]
      )).rows.length > 0;
      if (!exchanged) return json({ error: '仅咨询过的买家可确认顺利面交' }, 403);
      const actorKey = `u:${user}`;
      const existed = (await sql(
        "SELECT 1 FROM delft_reactions WHERE target_type='listing_deal' AND target_id=? AND kind='confirm' AND actor_key=?",
        [listingId, actorKey]
      )).rows.length > 0;
      if (!existed) {
        await sql(
          "INSERT OR IGNORE INTO delft_reactions(target_type,target_id,kind,actor_key,user_id,created_at) VALUES('listing_deal',?,'confirm',?,?,?)",
          [listingId, actorKey, user, now]
        );
        await sql('UPDATE users SET deal_count = COALESCE(deal_count, 0) + 1 WHERE id=?', [listing.owner_id]);
      }
      const sellerRow = (await sql('SELECT deal_count FROM users WHERE id=?', [listing.owner_id])).rows[0];
      return json({ ok: true, dealCount: Number(sellerRow?.deal_count || 0) });
    }
    if (action === 'toggleVoteReminder') {
      try {
        const result = await toggleCivicReminder({
          topic: clipped(body.topic, 32) || 'vote-2027-03-17',
          userId: user,
          city: clipped(body.city, 24),
          status: clipped(body.status, 24),
          force: typeof body.force === 'boolean' ? body.force : null,
        });
        return json(result);
      } catch (err) {
        return json({ error: err?.message || '设置提醒失败' }, 400);
      }
    }
    if (action === 'deleteAccount') {
      if (body.confirm !== 'DELETE') {
        return json({ error: '请输入 DELETE 确认注销账号并删除全部数据' }, 400);
      }
      // Notify attendees of any upcoming hosted events before erasing account records
      const activeHosted = (await sql(
        'SELECT id, title, starts_at, place FROM delft_events WHERE host_id=? AND cancelled=0 AND starts_at>?',
        [user, now]
      )).rows;
      for (const ev of activeHosted) {
        await notifyEventAttendees(ev.id, () => ({
          subject: `【活动取消】「${ev.title}」已取消`,
          heading: `你报名的活动「${ev.title}」因发起人注销账号已取消`,
          lines: [`原定时间：${amsterdamTimeLabel(ev.starts_at)}`, `原定地点：${ev.place}`],
          ctaLabel: '浏览其他同城活动',
          ctaPath: '/events',
        }));
      }
      await sql('DELETE FROM delft_messages WHERE listing_id IN (SELECT id FROM delft_listings WHERE owner_id=?)', [user]);
      await sql('DELETE FROM delft_messages WHERE sender_id=? OR receiver_id=?', [user, user]);
      const ownedPhotos = (await sql('SELECT items_json FROM delft_listings WHERE owner_id=?', [user])).rows.map(r => r.items_json);
      await sql('DELETE FROM delft_listings WHERE owner_id=?', [user]);
      await deleteDbImagesFor(ownedPhotos).catch(error => console.error('delete account images', error));
      await sql('DELETE FROM delft_images WHERE owner_id=?', [user]).catch(() => {});
      await sql('DELETE FROM delft_event_messages WHERE event_id IN (SELECT id FROM delft_events WHERE host_id=?) OR user_id=?', [user, user]);
      await sql('DELETE FROM delft_rsvps WHERE event_id IN (SELECT id FROM delft_events WHERE host_id=?) OR user_id=?', [user, user]);
      await sql('DELETE FROM delft_events WHERE host_id=?', [user]);
      await sql('DELETE FROM delft_comments WHERE user_id=?', [user]);
      await sql('DELETE FROM delft_reactions WHERE user_id=? OR actor_key=?', [user, `u:${user}`]);
      await sql('DELETE FROM delft_quiz_stats WHERE actor_key=?', [`u:${user}`]);
      await sql('DELETE FROM delft_policy_pulse WHERE actor_key=?', [`u:${user}`]);
      await sql('DELETE FROM delft_civic_reminders WHERE user_id=?', [user]);
      await sql('DELETE FROM delft_study_progress WHERE user_id=?', [user]);
      await sql('DELETE FROM delft_cloud_drafts WHERE user_id=?', [user]);
      await sql('DELETE FROM users WHERE id=?', [user]);
      return json({ ok: true });
    }

    return json({ error: '未知操作' }, 404);
  } catch (error) {
    if (error instanceof InputError) return json({ error: error.message }, 400);
    console.error('Delft API:', error);
    return json({ error: '服务暂时不可用，请稍后重试' }, 500);
  }
}
