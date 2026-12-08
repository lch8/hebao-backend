// 2027 荷兰新政匿名脉搏聚合与 3.17 投票提醒（零 PII、防重复计数、支持公开简报实时查询）
import { sql, clipped } from './_delft-db.js';
import {
  POLICY_TOPIC_ID, VOTE_REMINDER_TOPIC_ID,
  VALID_STATUS, VALID_CITY, VALID_RULING, VALID_INCOME, VALID_STAY, VALID_PRIORITY,
} from '../delft/policy-2027-rules.js';

const VALID_TOPICS = new Set([POLICY_TOPIC_ID]);
const VALID_REMINDER_TOPICS = new Set([VOTE_REMINDER_TOPIC_ID]);

export function sanitizeVoiceNote(raw) {
  let text = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!text) return '';
  // Redact accidental email addresses, URLs or long digit sequences (phone/BSN) to protect anonymity.
  text = text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[已脱敏]')
    .replace(/https?:\/\/\S+/gi, '[链接已隐藏]')
    .replace(/\b\d{8,}\b/g, '[数字已脱敏]');
  return text.trim().slice(0, 120);
}

export async function loadPolicyPulseSummary({
  topic = POLICY_TOPIC_ID,
  actorKey = '',
  userId = '',
} = {}) {
  const cleanTopic = VALID_TOPICS.has(topic) ? topic : POLICY_TOPIC_ID;

  const [rowsRes, remCountRes, mineRes, myRemRes] = await Promise.all([
    sql(
      `SELECT city, status, ruling, income_band, stay_plan, top_priority, voice_note, updated_at
       FROM delft_policy_pulse
       WHERE topic_id=?
       ORDER BY updated_at DESC`,
      [cleanTopic]
    ),
    sql('SELECT COUNT(*) AS n FROM delft_civic_reminders WHERE topic_id=?', [VOTE_REMINDER_TOPIC_ID]),
    actorKey
      ? sql(
          `SELECT city, status, ruling, income_band, stay_plan, top_priority, voice_note, updated_at
           FROM delft_policy_pulse
           WHERE topic_id=? AND actor_key=? LIMIT 1`,
          [cleanTopic, actorKey]
        )
      : Promise.resolve({ rows: [] }),
    userId
      ? sql(
          'SELECT 1 FROM delft_civic_reminders WHERE topic_id=? AND user_id=? LIMIT 1',
          [VOTE_REMINDER_TOPIC_ID, userId]
        )
      : Promise.resolve({ rows: [] }),
  ]);

  const byStay = { stay: 0, watch: 0, reconsider: 0, undecided: 0 };
  const byPriority = { policy_stability: 0, housing: 0, talent_edu: 0, healthcare: 0, civic_voice: 0 };
  const byStatus = { km: 0, research: 0, student: 0, pr_family: 0, citizen: 0 };
  const byCity = {};
  const byRuling = { pre2024: 0, post2024: 0, planning: 0, none: 0 };
  const recentVoices = [];

  for (const r of rowsRes.rows || []) {
    if (Object.hasOwn(byStay, r.stay_plan)) byStay[r.stay_plan]++;
    if (Object.hasOwn(byPriority, r.top_priority)) byPriority[r.top_priority]++;
    if (Object.hasOwn(byStatus, r.status)) byStatus[r.status]++;
    if (r.city) byCity[r.city] = (byCity[r.city] || 0) + 1;
    if (Object.hasOwn(byRuling, r.ruling)) byRuling[r.ruling]++;
    if (r.voice_note && recentVoices.length < 8) {
      recentVoices.push({
        city: r.city || 'other',
        status: r.status || 'km',
        stayPlan: r.stay_plan || '',
        priority: r.top_priority || '',
        text: String(r.voice_note),
        updatedAt: r.updated_at || '',
      });
    }
  }

  const mineRow = mineRes.rows?.[0] || null;
  const mine = mineRow
    ? {
        city: mineRow.city || 'delft',
        status: mineRow.status || 'km',
        ruling: mineRow.ruling || 'post2024',
        incomeBand: mineRow.income_band || '65_90',
        stayPlan: mineRow.stay_plan || '',
        topPriority: mineRow.top_priority || '',
        voiceNote: mineRow.voice_note || '',
        updatedAt: mineRow.updated_at || '',
      }
    : null;

  return {
    topic: cleanTopic,
    total: (rowsRes.rows || []).length,
    byStay,
    byPriority,
    byStatus,
    byCity,
    byRuling,
    voteReminders: Number(remCountRes.rows?.[0]?.n || 0),
    recentVoices,
    mine,
    hasReminder: (myRemRes.rows || []).length > 0,
  };
}

export async function savePolicyPulse({
  topic = POLICY_TOPIC_ID,
  actorKey = '',
  guestActorKey = '',
  userId = '',
  body = {},
} = {}) {
  const cleanTopic = VALID_TOPICS.has(topic) ? topic : POLICY_TOPIC_ID;
  if (!actorKey) throw new Error('缺少匿名标识，请刷新后重试');

  const status = clipped(body.status, 24);
  const city = clipped(body.city, 24);
  const ruling = clipped(body.ruling, 24);
  const incomeBand = clipped(body.incomeBand, 24) || 'under45';
  const stayPlan = clipped(body.stayPlan, 24);
  const topPriority = clipped(body.topPriority, 32);
  const voiceNote = sanitizeVoiceNote(body.voiceNote);

  if (!VALID_STATUS.has(status)) throw new Error('请选择当前在荷身份');
  if (!VALID_CITY.has(city)) throw new Error('请选择所在城市');
  if (!VALID_RULING.has(ruling)) throw new Error('请选择 30%-regeling 状态');
  if (!VALID_INCOME.has(incomeBand)) throw new Error('收入区间无效');
  if (!VALID_STAY.has(stayPlan)) throw new Error('请选择未来 3 年留荷倾向');
  if (!VALID_PRIORITY.has(topPriority)) throw new Error('请选择你最关注的议题');

  const now = new Date().toISOString();
  // Prevent double-counting when a guest later signs in with an account on the same device.
  if (userId && guestActorKey && guestActorKey !== actorKey) {
    await sql('DELETE FROM delft_policy_pulse WHERE topic_id=? AND actor_key=?', [cleanTopic, guestActorKey]);
  }

  await sql(
    `INSERT INTO delft_policy_pulse(
      topic_id, actor_key, city, status, ruling, income_band, stay_plan, top_priority, voice_note, created_at, updated_at
    ) VALUES(?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(topic_id, actor_key) DO UPDATE SET
      city=excluded.city,
      status=excluded.status,
      ruling=excluded.ruling,
      income_band=excluded.income_band,
      stay_plan=excluded.stay_plan,
      top_priority=excluded.top_priority,
      voice_note=excluded.voice_note,
      updated_at=excluded.updated_at`,
    [cleanTopic, actorKey, city, status, ruling, incomeBand, stayPlan, topPriority, voiceNote, now, now]
  );

  return loadPolicyPulseSummary({ topic: cleanTopic, actorKey, userId });
}

export async function toggleCivicReminder({
  topic = VOTE_REMINDER_TOPIC_ID,
  userId = '',
  city = '',
  status = '',
  force = null,
} = {}) {
  const cleanTopic = VALID_REMINDER_TOPICS.has(topic) ? topic : VOTE_REMINDER_TOPIC_ID;
  if (!userId) throw new Error('请先验证邮箱，便于我们在 2 月发选票前提醒你');

  const cleanCity = VALID_CITY.has(city) ? city : '';
  const cleanStatus = VALID_STATUS.has(status) ? status : '';

  const existed = (await sql(
    'SELECT 1 FROM delft_civic_reminders WHERE topic_id=? AND user_id=? LIMIT 1',
    [cleanTopic, userId]
  )).rows.length > 0;

  const target = force === true ? true : force === false ? false : !existed;
  const now = new Date().toISOString();

  if (target) {
    await sql(
      `INSERT INTO delft_civic_reminders(topic_id, user_id, city, status, created_at)
       VALUES(?,?,?,?,?)
       ON CONFLICT(topic_id, user_id) DO UPDATE SET city=excluded.city, status=excluded.status`,
      [cleanTopic, userId, cleanCity, cleanStatus, now]
    );
  } else if (existed) {
    await sql('DELETE FROM delft_civic_reminders WHERE topic_id=? AND user_id=?', [cleanTopic, userId]);
  }

  const countRes = await sql('SELECT COUNT(*) AS n FROM delft_civic_reminders WHERE topic_id=?', [cleanTopic]);
  return {
    ok: true,
    topic: cleanTopic,
    subscribed: target,
    voteReminders: Number(countRes.rows?.[0]?.n || 0),
  };
}
