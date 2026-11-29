import { escapeHtml as esc } from './activity-view.js';

export const ICON_THUMB = '<svg class="ui-ico eng-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v10H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3Zm0 0 4-7a2.2 2.2 0 0 1 3 2.5L13 10h6.2a2 2 0 0 1 1.9 2.5l-1.5 6a2 2 0 0 1-1.9 1.5H7"/></svg>';
export const ICON_CHAT = '<svg class="ui-ico eng-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/></svg>';
export const ICON_SPARK = '<svg class="ui-ico eng-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3Z"/></svg>';

const CID_KEY = 'hebao_cid_v1';
const engageCache = new Map(); // `${type}:${id}` -> { reactions: {}, mine: Set, comments: 0 }
const quizStatCache = new Map(); // `${quizType}:${id}` -> { total, correctPct, topWrongChoice, topWrongPct }

export function getClientId() {
  try {
    let cid = localStorage.getItem(CID_KEY);
    if (!cid || !/^[a-zA-Z0-9_-]{8,64}$/.test(cid)) {
      cid = (globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9_-]/g, '');
      localStorage.setItem(CID_KEY, cid);
    }
    return cid;
  } catch {
    return 'guest_ephemeral_1';
  }
}

function getToken() {
  try { return localStorage.getItem('hebao_token') || ''; } catch { return ''; }
}

async function engageFetch(action, method = 'GET', body = null, params = {}) {
  const url = new URL('/api/delft', location.origin);
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v != null) url.searchParams.set(k, String(v));
  }
  const headers = {};
  const tok = getToken();
  if (tok) headers.Authorization = `Bearer ${tok}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `请求失败 (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function getCachedEngagement(type, id) {
  const entry = engageCache.get(`${type}:${id}`);
  if (!entry) return { reactions: {}, mine: new Set(), comments: 0 };
  return entry;
}

function setCachedEngagement(type, id, raw) {
  engageCache.set(`${type}:${id}`, {
    reactions: { ...(raw?.reactions || {}) },
    mine: new Set(Array.isArray(raw?.mine) ? raw.mine : []),
    comments: Number(raw?.comments || 0),
  });
}

export function patchCachedCommentCount(type, id, delta) {
  const key = `${type}:${id}`;
  const cur = engageCache.get(key) || { reactions: {}, mine: new Set(), comments: 0 };
  cur.comments = Math.max(0, Number(cur.comments || 0) + delta);
  engageCache.set(key, cur);
  return cur.comments;
}

export async function fetchEngagementBatch(type, ids) {
  const cleanIds = [...new Set((ids || []).map(x => String(x || '').trim()).filter(Boolean))].slice(0, 60);
  if (!cleanIds.length) return {};
  try {
    const res = await engageFetch('engagement', 'GET', null, {
      type,
      ids: cleanIds.join(','),
      clientId: getClientId(),
    });
    const counts = res.counts || {};
    for (const id of cleanIds) setCachedEngagement(type, id, counts[id]);
    return counts;
  } catch {
    return {};
  }
}

export async function toggleReaction(targetType, targetId, kind, { force } = {}) {
  const key = `${targetType}:${targetId}`;
  const cur = engageCache.get(key) || { reactions: {}, mine: new Set(), comments: 0 };
  const prevActive = cur.mine.has(kind);
  const prevCount = Number(cur.reactions[kind] || 0);
  const nextActive = force === true ? true : force === false ? false : !prevActive;
  if (nextActive !== prevActive) {
    if (nextActive) cur.mine.add(kind);
    else cur.mine.delete(kind);
    cur.reactions[kind] = Math.max(0, prevCount + (nextActive ? 1 : -1));
    engageCache.set(key, cur);
  }
  try {
    const res = await engageFetch('toggleReaction', 'POST', {
      targetType,
      targetId,
      kind,
      clientId: getClientId(),
      ...(typeof force === 'boolean' ? { force } : {}),
    });
    if (res.active) cur.mine.add(kind);
    else cur.mine.delete(kind);
    cur.reactions[kind] = Number(res.count || 0);
    engageCache.set(key, cur);
    return { active: Boolean(res.active), count: Number(res.count || 0) };
  } catch (err) {
    // Roll back on failure
    if (prevActive) cur.mine.add(kind);
    else cur.mine.delete(kind);
    cur.reactions[kind] = prevCount;
    engageCache.set(key, cur);
    throw err;
  }
}

export function getCachedQuizStat(quizType, itemId) {
  return quizStatCache.get(`${quizType}:${itemId}`) || null;
}

export async function recordQuizStat(quizType, itemId, isCorrect, choice = -1) {
  try {
    const res = await engageFetch('recordQuizStat', 'POST', {
      quizType,
      itemId,
      isCorrect: Boolean(isCorrect),
      choice,
      clientId: getClientId(),
    });
    if (res.stat) quizStatCache.set(`${quizType}:${itemId}`, res.stat);
    return res.stat || null;
  } catch {
    return null;
  }
}

export function formatQuizStatHint(stat, { userChoice = -1, userCorrect = false, noun = '荷友' } = {}) {
  if (!stat || Number(stat.total) < 3) return '';
  let text = `已有 ${stat.correctPct}% ${noun}答对`;
  if (!userCorrect && userChoice >= 0 && stat.topWrongChoice === userChoice && stat.topWrongPct >= 25) {
    text += `（${stat.topWrongPct}% 也误选了此项）`;
  }
  return text;
}

export function formatRelativeTime(iso) {
  const ms = Date.parse(iso || '');
  if (!Number.isFinite(ms)) return '';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} 小时前`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return '昨天';
  if (days < 7) return `${days} 天前`;
  try {
    return new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(new Date(ms));
  } catch {
    return '';
  }
}

/**
 * Mounts a clean, single-layer comment / Q&A / study-note thread into `container`.
 * Keeps visual weight ultra-light so cards remain spacious and magazine-clean.
 */
export function mountCommentThread(container, {
  targetType,
  targetId,
  engagementType = '',
  targetLabel = '',
  title = '',
  promptText = '',
  emptyText = '还没有留言，欢迎先说一句',
  placeholder = '写一句简短看法或经验…',
  submitLabel = '发送',
  hostBadge = '发起人',
  variant = 'compact',
  requireAuth,
  onReport,
  toast = () => {},
  onCountChange,
} = {}) {
  if (!container || !targetType || !targetId) return;
  let comments = [];
  let loaded = false;
  let loadErr = '';
  let replyTo = null; // { id, name }
  let draft = '';
  let submitting = false;

  const syncCount = count => {
    if (engagementType) {
      const key = `${engagementType}:${targetId}`;
      const cur = engageCache.get(key) || { reactions: {}, mine: new Set(), comments: 0 };
      cur.comments = count;
      engageCache.set(key, cur);
    }
    onCountChange?.(count);
  };

  function render() {
    if (!container.isConnected) return;
    const signedIn = Boolean(getToken());
    const listHtml = !loaded
      ? '<p class="eng-muted">正在加载…</p>'
      : loadErr
        ? `<p class="eng-muted">${esc(loadErr)} <button type="button" class="text-btn eng-inline-act" data-eng-retry>重试</button></p>`
        : comments.length
          ? `<ul class="eng-comment-list">${comments.map(c => `<li class="eng-comment" data-cid="${esc(c.id)}">
              <div class="eng-comment-top">
                <div class="eng-comment-author">
                  <strong>${esc(c.authorName)}</strong>
                  ${c.isHost ? `<span class="eng-host-badge">${esc(hostBadge)}</span>` : ''}
                  ${c.authorCity ? `<span class="eng-city-tag">${esc(c.authorCity)}</span>` : ''}
                  <time datetime="${esc(c.createdAt)}">${esc(formatRelativeTime(c.createdAt))}</time>
                </div>
                <div class="eng-comment-ops">
                  <button type="button" class="eng-mini-btn ${c.liked ? 'active' : ''}" data-eng-clike="${esc(c.id)}" aria-pressed="${c.liked}" title="赞同">${ICON_THUMB}${c.likes > 0 ? `<span>${c.likes}</span>` : ''}</button>
                  <button type="button" class="eng-mini-btn" data-eng-reply="${esc(c.id)}" data-eng-rname="${esc(c.authorName)}">回复</button>
                  ${c.canDelete
                    ? `<button type="button" class="eng-mini-btn danger" data-eng-del="${esc(c.id)}">删除</button>`
                    : `<button type="button" class="eng-mini-btn" data-eng-report="${esc(c.id)}">举报</button>`}
                </div>
              </div>
              <p class="eng-comment-body">${c.replyToName ? `<span class="eng-reply-ref">@${esc(c.replyToName)}</span> ` : ''}${esc(c.content)}</p>
            </li>`).join('')}</ul>`
          : `<p class="eng-muted eng-empty-note">${esc(emptyText)}</p>`;

    container.innerHTML = `<div class="eng-thread is-${esc(variant)}">
      ${title ? `<div class="eng-thread-head"><strong>${esc(title)}${loaded && comments.length ? ` <span>${comments.length}</span>` : ''}</strong></div>` : ''}
      ${promptText ? `<p class="eng-prompt">${esc(promptText)}</p>` : ''}
      ${listHtml}
      ${replyTo ? `<div class="eng-reply-bar"><span>回复 @${esc(replyTo.name)}</span><button type="button" class="eng-mini-btn" data-eng-cancel-reply>取消</button></div>` : ''}
      <form class="eng-form" data-eng-form>
        <input class="eng-input" type="text" maxlength="300" value="${esc(draft)}" placeholder="${esc(signedIn ? placeholder : `${placeholder}（登录后可发送）`)}" aria-label="${esc(placeholder)}" ${submitting ? 'disabled' : ''} />
        <button type="submit" class="eng-submit-btn" ${submitting ? 'disabled' : ''}>${submitting ? '发送中…' : esc(submitLabel)}</button>
      </form>
    </div>`;
  }

  async function load() {
    loadErr = '';
    render();
    try {
      const res = await engageFetch('comments', 'GET', null, {
        type: targetType,
        targetId,
        clientId: getClientId(),
      });
      comments = Array.isArray(res.comments) ? res.comments : [];
      loaded = true;
      syncCount(comments.length);
    } catch (err) {
      loaded = true;
      loadErr = err.message || '加载失败';
    }
    render();
  }

  async function submitContent(text) {
    const clean = String(text || '').trim();
    if (clean.length < 2) { toast('请至少输入 2 个字'); return; }
    if (!getToken()) {
      draft = clean;
      if (typeof requireAuth === 'function') {
        requireAuth(() => submitContent(clean));
      } else {
        toast('请先登录邮箱账号再发言');
      }
      return;
    }
    submitting = true;
    draft = clean;
    render();
    try {
      const res = await engageFetch('postComment', 'POST', {
        targetType,
        targetId,
        content: clean,
        replyToId: replyTo?.id || '',
        targetLabel,
      });
      if (res.comment) {
        if (targetType === 'event_q' || targetType === 'listing_q') comments.push(res.comment);
        else comments.unshift(res.comment);
        syncCount(comments.length);
      }
      draft = '';
      replyTo = null;
      toast('已发送');
    } catch (err) {
      toast(err.message || '发送失败');
    } finally {
      submitting = false;
      render();
    }
  }

  // Bind single delegated listeners once per container mount (replace previous handler cleanly)
  if (container._engAbort) container._engAbort.abort();
  const ac = new AbortController();
  container._engAbort = ac;

  container.addEventListener('input', e => {
    if (e.target.matches('.eng-input')) draft = e.target.value;
  }, { signal: ac.signal });

  container.addEventListener('submit', e => {
    if (!e.target.matches('[data-eng-form]')) return;
    e.preventDefault();
    const input = e.target.querySelector('.eng-input');
    submitContent(input?.value || '');
  }, { signal: ac.signal });

  container.addEventListener('click', async e => {
    if (e.target.closest('[data-eng-retry]')) { loaded = false; load(); return; }
    if (e.target.closest('[data-eng-cancel-reply]')) { replyTo = null; render(); return; }
    const repBtn = e.target.closest('[data-eng-reply]');
    if (repBtn) {
      replyTo = { id: repBtn.dataset.engReply, name: repBtn.dataset.engRname || '荷友' };
      render();
      container.querySelector('.eng-input')?.focus();
      return;
    }
    const likeBtn = e.target.closest('[data-eng-clike]');
    if (likeBtn) {
      const cid = likeBtn.dataset.engClike;
      const item = comments.find(c => c.id === cid);
      if (!item) return;
      const prevLiked = item.liked, prevLikes = item.likes;
      item.liked = !prevLiked;
      item.likes = Math.max(0, prevLikes + (item.liked ? 1 : -1));
      render();
      try {
        const res = await toggleReaction('comment', cid, 'like');
        item.liked = res.active;
        item.likes = res.count;
      } catch (err) {
        item.liked = prevLiked;
        item.likes = prevLikes;
        toast(err.message || '操作失败');
      }
      render();
      return;
    }
    const delBtn = e.target.closest('[data-eng-del]');
    if (delBtn) {
      const cid = delBtn.dataset.engDel;
      try {
        await engageFetch('deleteComment', 'POST', { commentId: cid });
        comments = comments.filter(c => c.id !== cid);
        syncCount(comments.length);
        toast('已删除');
        render();
      } catch (err) {
        toast(err.message || '删除失败');
      }
      return;
    }
    const rptBtn = e.target.closest('[data-eng-report]');
    if (rptBtn) {
      const cid = rptBtn.dataset.engReport;
      const item = comments.find(c => c.id === cid);
      onReport?.({
        targetType: 'comment',
        targetId: cid,
        label: `留言「${(item?.content || '').slice(0, 28)}」`,
      });
    }
  }, { signal: ac.signal });

  load();
}
