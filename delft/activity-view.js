import {amsterdamInput, cities, eventPlace} from './city-events.js';

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[char]);
const esc = escapeHtml;
const weekdays = new Intl.DateTimeFormat('zh-CN', {timeZone:'Europe/Amsterdam', weekday:'short'});
const fullDate = new Intl.DateTimeFormat('zh-CN', {
  timeZone:'Europe/Amsterdam', year:'numeric', month:'long', day:'numeric', weekday:'long',
});

const ICON_SPARK_INLINE = '<svg class="ui-ico eng-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3Z"/></svg>';
const ICON_SHARE_INLINE = '<svg class="ui-ico eng-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>';
const ICON_PIN_INLINE = '<svg class="ui-ico pick-pin-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2"/></svg>';

function timeRange(event) {
  const start = amsterdamInput(event.startsAt);
  if (!event.endsAt) return start.slice(11);
  const end = amsterdamInput(event.endsAt);
  const dayDifference = (Date.parse(end.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86400000;
  let endTime = end.slice(11);
  if (dayDifference === 1) endTime = `次日 ${endTime}`;
  else if (dayDifference > 1) endTime = `${Number(end.slice(5, 7))} 月 ${Number(end.slice(8, 10))} 日 ${endTime}`;
  return `${start.slice(11)}–${endTime}`;
}

function imageUrl(event) {
  try {
    const url = new URL(event.imageUrl);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function isFreeActivity(event) {
  const txt = `${event?.fee || ''} ${event?.price || ''}`;
  return /免费|€\s*0(?:\D|$)/.test(txt);
}

export function relativeDayBadge(startsAt, now = new Date()) {
  const todayStr = amsterdamInput(now).slice(0, 10);
  const targetStr = amsterdamInput(startsAt).slice(0, 10);
  const diff = Math.round((Date.parse(`${targetStr}T00:00:00Z`) - Date.parse(`${todayStr}T00:00:00Z`)) / 86400000);
  if (diff === 0) return { text: '今天', urgent: true };
  if (diff === 1) return { text: '明天', urgent: true };
  if (diff === 2) return { text: '后天', urgent: false };
  if (diff >= 3 && diff <= 6) {
    const dow = new Date(`${targetStr}T12:00:00Z`).getUTCDay();
    if (dow === 6) return { text: '本周六', urgent: false };
    if (dow === 0) return { text: '本周日', urgent: false };
  }
  return null;
}

function compactVenue(event, includeCity) {
  let place = eventPlace(event, false);
  const cityLabel = cities[event.city || 'delft'] || '';
  if (includeCity && cityLabel) {
    // City is already shown in the meta header; strip trailing duplicate " · City"
    const escaped = cityLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    place = place.replace(new RegExp(`\\s*[·•,/|]\\s*${escaped}$`, 'i'), '').trim();
  }
  return place || eventPlace(event, includeCity);
}

function resolveTone(event) {
  if (['gold', 'clay', 'blue', 'sage'].includes(event?.tone)) return event.tone;
  const cat = String(event?.category || '');
  if (/市集|节日|亲子|手作/.test(cat)) return 'gold';
  if (/社交|展览|舞台|文化/.test(cat)) return 'clay';
  if (/户外|运动/.test(cat)) return 'sage';
  return 'blue';
}

export function activityCard(event, {includeCity, href, eager = false, wantCount = 0, wanted = false, now = new Date()}) {
  const local = amsterdamInput(event.startsAt), image = imageUrl(event);
  const month = Number(local.slice(5, 7)), day = local.slice(8, 10);
  const tone = resolveTone(event);
  const rel = relativeDayBadge(event.startsAt, now);
  const free = isFreeActivity(event);
  const feeText = String(event.fee || event.price || '').trim();
  const summaryText = String(event.summary || '').trim();
  const venueText = compactVenue(event, includeCity);
  const wantLabel = wantCount > 0 ? `想去 ${wantCount}` : '想去';

  const metaParts = [
    event.category ? `<span class="pick-cat-dot tone-${tone}" aria-hidden="true"></span><span class="pick-cat-txt">${esc(event.category)}</span>` : '',
    `<span class="pick-time-txt">${esc(weekdays.format(new Date(event.startsAt)))} ${esc(timeRange(event))}</span>`,
    includeCity && cities[event.city] ? `<span class="pick-city-txt">${esc(cities[event.city])}</span>` : '',
  ].filter(Boolean);

  return `<article class="pick-card tone-${tone} ${image ? 'has-photo' : ''}" data-activity-card="${esc(event.id)}" data-activity-href="${esc(href)}">
    <time class="pick-date tone-${tone}" datetime="${esc(event.startsAt)}" aria-label="${month} 月 ${Number(day)} 日">
      <span>${month}月</span><strong>${day}</strong>
    </time>
    <div class="pick-body">
      <div class="pick-meta">
        <div class="pick-meta-main">${metaParts.join('<i class="pick-sep" aria-hidden="true">·</i>')}</div>
        ${rel ? `<span class="pick-rel-badge ${rel.urgent ? 'is-urgent' : ''}">${esc(rel.text)}</span>` : ''}
      </div>
      <h3><a data-activity-link="${esc(event.id)}" href="${esc(href)}"><span>${esc(event.title)}</span><i class="pick-title-chev" aria-hidden="true">›</i></a></h3>
      ${summaryText ? `<p class="pick-summary">${esc(summaryText)}</p>` : ''}
      <div class="pick-foot-info">
        <span class="pick-place">${ICON_PIN_INLINE}<span>${esc(venueText)}</span></span>
        ${feeText ? `<span class="pick-fee-tag ${free ? 'is-free' : 'is-paid'}">${esc(feeText)}</span>` : ''}
      </div>
    </div>
    ${image ? `<div class="pick-photo" data-activity-photo><img src="${esc(image)}" alt="${esc(event.imageAlt || '')}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer" width="360" height="240"></div>` : ''}
    <div class="pick-actions">
      <button type="button" class="pick-want-btn ${wanted ? 'active' : ''}" data-want-activity="${esc(event.id)}" aria-pressed="${wanted}">${ICON_SPARK_INLINE}<span>${wantLabel}</span></button>
      <button type="button" class="pick-share-btn" data-share-activity="${esc(event.id)}" aria-label="分享「${esc(event.title)}」" title="分享活动链接">${ICON_SHARE_INLINE}</button>
      <button type="button" class="pick-meetup-btn" data-city-meetup="${esc(event.id)}">约人一起去 →</button>
    </div>
  </article>`;
}

function activityDetails(event, started, {wantCount = 0, wanted = false} = {}) {
  const image = imageUrl(event);
  const wantLabel = wantCount > 0 ? `${wanted ? '已标记想去' : '想去'} (${wantCount})` : (wanted ? '已标记想去' : '想去');
  return `<article class="activity-detail">
    <div class="detail-lead"><p class="activity-kicker">${esc(cities[event.city])} · ${esc(event.category)}</p>
      <h1 id="activityTitle" tabindex="-1">${esc(event.title)}</h1>
      ${event.originalTitle && event.originalTitle !== event.title ? `<p class="original-title">${esc(event.originalTitle)}</p>` : ''}
    </div>
    ${image ? `<figure class="detail-photo" data-activity-photo><img src="${esc(image)}" alt="${esc(event.imageAlt || '')}" referrerpolicy="no-referrer"><figcaption>图片来自 ${esc(event.imageCredit || event.sourceName)}</figcaption></figure>` : ''}
    <dl class="activity-facts">
      <div><dt>荷兰时间</dt><dd>${esc(fullDate.format(new Date(event.startsAt)))} · ${esc(timeRange(event))}${started ? '（已开始）' : ''}</dd></div>
      <div><dt>地点</dt><dd>${esc(eventPlace(event))}</dd></div>
      <div><dt>费用</dt><dd>${esc(event.price || event.fee)}</dd></div>
    </dl>
    ${event.description || event.summary ? `<p class="activity-description">${esc(event.description || event.summary)}</p>` : ''}
    <div class="activity-buttons"><a class="primary-btn" href="${esc(event.sourceUrl)}" target="_blank" rel="noopener noreferrer">查看官方详情 ↗</a>
      ${started ? '' : `<button type="button" class="outline-btn pick-want-btn ${wanted ? 'active' : ''}" data-want-activity="${esc(event.id)}" aria-pressed="${wanted}">${ICON_SPARK_INLINE}<span>${wantLabel}</span></button>`}
      ${started ? '' : `<button type="button" class="outline-btn" type="button" data-city-meetup="${esc(event.id)}">约人一起去</button>`}
      ${started ? '' : `<button type="button" class="outline-btn" type="button" data-calendar-activity="${esc(event.id)}">加入日历</button>`}
      <button type="button" class="outline-btn" type="button" data-share-activity="${esc(event.id)}">分享链接</button>
    </div>
    ${!started ? `<div class="activity-want-nudge" id="activityWantNudge" ${wantCount > 0 ? '' : 'hidden'}><span>已有 <b data-nudge-count>${wantCount}</b> 位荷友对这场活动感兴趣</span><button type="button" class="text-btn" data-city-meetup="${esc(event.id)}">顺手发个同城搭子局 →</button></div>` : ''}
    <p class="source-byline">${esc(event.sourceName)} · ${esc(event.checkedOn)} 核对</p>
    <div id="activityCommentsSlot" class="activity-comments-slot"></div>
  </article>`;
}

export function activityDetailContent(event, {ready, failed, now, wantCount = 0, wanted = false}) {
  if (!ready) return '<h1 id="activityTitle" tabindex="-1">正在加载活动…</h1>';
  if (!event) {
    if (failed) return '<h1 id="activityTitle" tabindex="-1">活动暂时未能加载</h1><button type="button" class="outline-btn" data-retry-feed>重新加载</button>';
    return '<h1 id="activityTitle" tabindex="-1">这场活动已移出精选或链接有误</h1><p>可以返回列表，看看近期还有什么活动。</p>';
  }
  const content = activityDetails(event, Date.parse(event.startsAt) <= now.getTime(), { wantCount, wanted });
  const warning = failed ? '<p class="feed-status" role="status">暂未取得最新数据。 <button type="button" class="text-btn" data-retry-feed>重试</button></p>' : '';
  return content + warning;
}
