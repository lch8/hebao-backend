import { amsterdamInput, cities, eventPlace, eventPosterNote } from './city-events.js';
import { isFreeActivity, relativeDayBadge, resolveTone, timeRange } from './activity-view.js';
import { SURVIVAL_DAYS, SURVIVAL_STATS, buildSurvivalChallengeUrl, parseSeedMeta, sanitizeChallengerName } from './nl-survival-bank.js';
import qrcode from './vendor/qrcode.mjs';
import { activityLink, eventShareLink, posterDestination, resolveSiteOrigin } from './site-config.js';

const statusNames = { reserved: '已预订', sold: '已售出' };
const font = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif';
const activityWeekdays = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Europe/Amsterdam', weekday: 'short' });
const tonePalette = {
  gold: { accent: '#C68A18', soft: '#FDF4E1', ink: '#855809' },
  clay: { accent: '#C25637', soft: '#FCEEE9', ink: '#9B3C22' },
  sage: { accent: '#1F7A5A', soft: '#E8F5EF', ink: '#166146' },
  blue: { accent: '#1C4B8F', soft: '#EAF1FC', ink: '#14386E' },
};

function rRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawDelftHeader(ctx, width, height) {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#0C2344');
  grad.addColorStop(0.6, '#153B73');
  grad.addColorStop(1, '#1C4B8F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#D9B566';
  ctx.fillRect(0, height - 4, width, 4);
}

export function posterLayout(count) {
  if (!Number.isInteger(count) || count < 1 || count > 12) throw new Error('海报需要 1–12 件商品');
  const columns = count === 1 ? 1 : count <= 4 ? 2 : 3;
  const gap = 20, left = 48, width = (1000 - left * 2 - (columns - 1) * gap) / columns;
  const photoHeight = columns === 1 ? 500 : columns === 2 ? 300 : 220;
  const cardHeight = photoHeight + 130, top = 226;
  const rows = Math.ceil(count / columns);
  const footerTop = top + rows * cardHeight + (rows - 1) * gap + 36;
  return { columns, gap, left, width, photoHeight, cardHeight, top, footerTop, height: footerTop + 210 };
}

const NO_START_PUNCT = /^[，。；：、！？）】》」』.,;:!?)]$/;

function tokenizePosterText(value) {
  const raw = String(value || '').replace(/\s+/g, ' ').trim().match(/[A-Za-z0-9À-ÿ'’-]+|\s+|./gu) || [];
  const tokens = [];
  for (const part of raw) {
    if (NO_START_PUNCT.test(part) && tokens.length && !/^\s+$/.test(tokens[tokens.length - 1])) {
      tokens[tokens.length - 1] += part;
    } else {
      tokens.push(part);
    }
  }
  return tokens;
}

function lines(ctx, value, maxWidth, maxLines = 1) {
  const result = [];
  let line = '';
  const pushOverflow = () => {
    let last = result.pop() || '';
    last = last.trimEnd();
    while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1).trimEnd();
    result.push(last + '…');
    return result;
  };
  for (const token of tokenizePosterText(value)) {
    if (!line && /^\s+$/.test(token)) continue;
    if (ctx.measureText(line + token).width <= maxWidth) {
      line += token;
      continue;
    }
    if (line) {
      result.push(line.trimEnd());
      line = '';
      if (result.length === maxLines) return pushOverflow();
      if (/^\s+$/.test(token)) continue;
    }
    if (ctx.measureText(token).width <= maxWidth) {
      line = token;
    } else {
      for (const ch of token) {
        if (ctx.measureText(line + ch).width > maxWidth && line) {
          result.push(line.trimEnd());
          line = '';
          if (result.length === maxLines) return pushOverflow();
        }
        line += ch;
      }
    }
  }
  if (line.trim()) result.push(line.trimEnd());
  return result;
}

function text(ctx, value, x, y, width, maxLines = 1, lineHeight = 34) {
  const wrapped = lines(ctx, value, width, maxLines);
  wrapped.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return wrapped.length;
}

function loadImage(src, timeoutMs = 8000) {
  return new Promise(resolve => {
    if (!src) return resolve(null);
    const image = new Image();
    if (!src.startsWith('data:')) image.crossOrigin = 'anonymous';
    let settled = false;
    const finish = value => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
    const timer = setTimeout(() => finish(null), timeoutMs);
    image.onload = () => finish(image); image.onerror = () => finish(null); image.src = src;
  });
}

function coverRounded(ctx, image, x, y, w, h, r) {
  const scale = Math.max(w / image.width, h / image.height);
  const dw = image.width * scale, dh = image.height * scale;
  ctx.save();
  rRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawQrBox(ctx, qr, qx, qy, cell, margin) {
  const size = (qr.getModuleCount() + margin * 2) * cell;
  rRect(ctx, qx, qy, size, size, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DCE4F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#10284D';
  for (let row = 0; row < qr.getModuleCount(); row++) {
    for (let col = 0; col < qr.getModuleCount(); col++) {
      if (qr.isDark(row, col)) {
        ctx.fillRect(qx + (col + margin) * cell, qy + (row + margin) * cell, cell, cell);
      }
    }
  }
  return size;
}

export function makeQr(value) {
  const code = qrcode(0, 'M'); code.addData(value); code.make(); return code;
}

export async function createPoster({ city = 'delft', title, pickup, seller, items, publishedId, dirty }) {
  const cityName = cities[city] || 'Delft';
  const layout = posterLayout(items.length), destination = posterDestination({ publishedId, dirty });
  const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  await document.fonts?.ready?.catch?.(() => {});
  ctx.fillStyle = '#F7F6F2'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawDelftHeader(ctx, 1000, 192);
  ctx.fillStyle = '#F1D99B'; ctx.font = `600 21px ${font}`;
  text(ctx, `${seller || `${cityName} 卖家`}的闲置清单 · ${items.length} 件商品`, 52, 60, 896);
  ctx.fillStyle = '#FFFFFF'; ctx.font = `700 40px ${font}`;
  text(ctx, title || `${cityName} 闲置出清`, 52, 114, 896);
  ctx.fillStyle = '#D3E2F7'; ctx.font = `500 22px ${font}`;
  text(ctx, `自取 · ${cityName} · ${pickup || '具体地点私聊'}`, 52, 156, 896);

  const images = await Promise.all(items.map(item => loadImage(item.dataUrl || item.photo)));
  let missingPhotos = 0;
  items.forEach((item, index) => {
    const { columns, gap, left, width, cardHeight, photoHeight, top } = layout;
    const x = left + (index % columns) * (width + gap), y = top + Math.floor(index / columns) * (cardHeight + gap);
    rRect(ctx, x, y, width, cardHeight, 16);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#DCE4F0'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.save();
    rRect(ctx, x, y, width, cardHeight, 16);
    ctx.clip();
    if (images[index]) {
      coverRounded(ctx, images[index], x, y, width, photoHeight, 0);
    } else {
      if (item.dataUrl || item.photo) missingPhotos++;
      ctx.fillStyle = '#EDF2F9'; ctx.fillRect(x, y, width, photoHeight);
      ctx.fillStyle = '#6E82A0'; ctx.font = `500 22px ${font}`; ctx.textAlign = 'center';
      ctx.fillText(item.dataUrl || item.photo ? '图片暂未载入' : '暂无商品照片', x + width / 2, y + photoHeight / 2);
      ctx.textAlign = 'left';
    }
    if (statusNames[item.status]) {
      ctx.fillStyle = 'rgba(15, 39, 77, 0.88)'; ctx.fillRect(x, y, width, 44);
      ctx.fillStyle = '#F7E7BE'; ctx.font = `600 22px ${font}`;
      ctx.fillText(statusNames[item.status], x + 16, y + 30);
    }
    ctx.restore();

    ctx.fillStyle = '#111E33'; ctx.font = `600 24px ${font}`;
    text(ctx, item.name, x + 16, y + photoHeight + 36, width - 32, 2, 32);
    ctx.fillStyle = '#1C4B8F'; ctx.font = `700 31px ${font}`;
    text(ctx, item.price === '' || item.price == null ? '价格待议' : Number(item.price) === 0 ? '免费赠送' : `€${Number(item.price)}`, x + 16, y + cardHeight - 20, width - 32);
  });

  const y = layout.footerTop, qr = makeQr(destination.url), cell = 3, margin = 4;
  const size = (qr.getModuleCount() + margin * 2) * cell, qx = 952 - size, qy = y + 24;
  ctx.strokeStyle = '#D9E1EE'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(48, y); ctx.lineTo(952, y); ctx.stroke();
  ctx.fillStyle = '#14386E'; ctx.font = `700 25px ${font}`;
  ctx.fillText(`荷包 · ${cityName} 闲置`, 48, y + 48);
  ctx.fillStyle = '#334560'; ctx.font = `500 21px ${font}`; ctx.fillText(destination.label, 48, y + 84);
  ctx.fillStyle = '#617087'; ctx.font = `500 18px ${font}`;
  text(ctx, destination.website, 48, y + 116, qx - 66);
  ctx.font = `17px ${font}`;
  text(ctx, destination.published ? '售出后卖家在网页一键改状态，扫码即看最新库存。' : '免费生成实时库存闲置海报 · 支持随时更新已出状态', 48, y + 153, qx - 66);
  drawQrBox(ctx, qr, qx, qy, cell, margin);
  return { canvas, missingPhotos, destination };
}

export async function createEventPoster(event) {
  const shareUrl = eventShareLink(event.id);
  const hostLabel = new URL(resolveSiteOrigin()).hostname;
  const isOnline = event.mode === 'online' || event.city === 'online';
  const isFlex = event.scheduleType === 'flexible';
  const isHelp = event.kind === 'help' || ['拼车顺风', '宠物互助', '借物工具', '拼单搭手'].includes(event.category);
  const isOffer = isHelp && event.direction === 'offer';
  const dateLine = isFlex
    ? `${isHelp ? '时间灵活' : '灵活约伴'} · ${event.scheduleNote || '时间可商量'}`
    : `${new Intl.DateTimeFormat('zh-CN', { timeZone: 'Europe/Amsterdam', month: 'long', day: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(event.startsAt))}（荷兰时间）`;
  const placeLine = eventPlace(event);

  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `700 44px ${font}`;
  const titleLines = lines(probe, event.title, 872, 3);
  const headerH = 128 + titleLines.length * 58 + 44;

  probe.font = `700 30px ${font}`;
  const dateWrapped = lines(probe, dateLine, 820, 2);
  probe.font = `500 26px ${font}`;
  const placeWrapped = lines(probe, placeLine, 820, 2);
  const cardTop = headerH + 38;
  const cardH = 38 + dateWrapped.length * 42 + 16 + placeWrapped.length * 38 + 26;

  probe.font = `500 24px ${font}`;
  const noteText = eventPosterNote(event);
  const noteWrapped = lines(probe, noteText, 872, 3);
  const hostY = cardTop + cardH + 54;
  const noteY = hostY + 48;
  const footerY = Math.max(820, noteY + noteWrapped.length * 38 + 40);

  const qr = makeQr(shareUrl), cell = 4, margin = 4;
  const qrSize = (qr.getModuleCount() + margin * 2) * cell;
  const totalHeight = Math.max(1060, footerY + Math.max(qrSize + 72, 230));

  const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = totalHeight;
  await document.fonts?.ready?.catch?.(() => {});
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#F7F6F2'; ctx.fillRect(0, 0, 1000, totalHeight);
  drawDelftHeader(ctx, 1000, headerH);

  ctx.fillStyle = '#F1D99B'; ctx.font = `600 23px ${font}`;
  const eyebrow = isHelp
    ? `荷包 · 同城互助 · ${isOffer ? '可帮 / 可借' : '邻里求助'}${event.category ? ` · ${event.category}` : ''}`
    : (isOnline ? '荷包 · 全荷线上找搭子' : '荷包 · 同城找搭子邀请卡');
  ctx.fillText(eyebrow, 60, 76);
  ctx.fillStyle = '#FFFFFF'; ctx.font = `700 44px ${font}`;
  titleLines.forEach((l, i) => ctx.fillText(l, 60, 144 + i * 58));

  // Dynamic height rounded info card — never overflows on 2-line schedule or venue
  rRect(ctx, 60, cardTop, 880, cardH, 16);
  ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.strokeStyle = '#DCE4F0'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save();
  rRect(ctx, 60, cardTop, 880, cardH, 16);
  ctx.clip();
  ctx.fillStyle = isHelp ? (isOffer ? '#1F7A5A' : '#C25637') : (isOnline ? '#0E7490' : '#1C4B8F');
  ctx.fillRect(60, cardTop, 8, cardH);
  ctx.restore();

  ctx.fillStyle = '#111E33'; ctx.font = `700 30px ${font}`;
  dateWrapped.forEach((l, i) => ctx.fillText(l, 94, cardTop + 56 + i * 42));
  const placeStartY = cardTop + 56 + dateWrapped.length * 42 + 12;
  ctx.fillStyle = '#334560'; ctx.font = `500 26px ${font}`;
  placeWrapped.forEach((l, i) => ctx.fillText(l, 94, placeStartY + i * 38));

  const tagsSuffix = Array.isArray(event.tags) && event.tags.length ? ` · ${event.tags.slice(0, 3).join(' / ')}` : '';
  const summaryMeta = isHelp
    ? `${event.host} 发起${event.reward ? ` · ${event.reward}` : ''}${tagsSuffix}`
    : `${event.host} 发起 · 当前 ${event.count}/${event.capacity} 人${tagsSuffix}`;
  ctx.fillStyle = isHelp ? (isOffer ? '#1F7A5A' : '#A84427') : '#1C4B8F'; ctx.font = `600 25px ${font}`;
  text(ctx, summaryMeta, 60, hostY, 880);
  ctx.fillStyle = '#4B5E78'; ctx.font = `500 24px ${font}`;
  noteWrapped.forEach((l, i) => ctx.fillText(l, 60, noteY + i * 38));

  const qx = 940 - qrSize, qy = footerY + 28;
  ctx.strokeStyle = '#D9E1EE'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(60, footerY); ctx.lineTo(940, footerY); ctx.stroke();
  ctx.fillStyle = '#14386E'; ctx.font = `700 27px ${font}`; ctx.fillText(isOnline ? '扫码查看详情并加入组队' : '扫码查看详情并报名同行', 60, footerY + 64);
  ctx.fillStyle = '#334560'; ctx.font = `600 22px ${font}`; ctx.fillText(`荷包 · ${hostLabel}`, 60, footerY + 110);
  ctx.fillStyle = '#617087'; ctx.font = `500 18px ${font}`; ctx.fillText('实时人数、联络方式与动态以网页为准', 60, footerY + 150);
  drawQrBox(ctx, qr, qx, qy, cell, margin);
  return { canvas, url: shareUrl };
}

export async function createStudyPoster({
  badge = '荷包 · 荷兰语学习打卡',
  title = '荷兰语 A2 练习完成',
  subtitle = '',
  stat = '',
  highlights = [],
  footerHint = '免费每日荷语新闻精读、DUO A2 模拟卷与 AI 写作批改',
  targetPath = '/dutch-a2?from=study_card',
} = {}) {
  const origin = resolveSiteOrigin();
  const shareUrl = `${origin}${targetPath.startsWith('/') ? targetPath : `/${targetPath}`}`;
  const hostLabel = new URL(origin).hostname;
  const rows = (Array.isArray(highlights) ? highlights : []).map(s => String(s || '').replace(/^[\u{1F300}-\u{1FAFF}✦📰\s]+/u, '').trim()).filter(Boolean).slice(0, 5);
  const qr = makeQr(shareUrl);
  const cell = 4, margin = 4;
  const size = (qr.getModuleCount() + margin * 2) * cell;

  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `700 44px ${font}`;
  const titleLines = lines(probe, title, 872, 2);
  const subtitleY = 144 + titleLines.length * 56 + 10;
  const headerH = subtitle ? subtitleY + 42 : 144 + titleLines.length * 56 + 24;

  const contentStartY = headerH + 36;
  const contentEndY = contentStartY + (stat ? 118 : 0) + (rows.length ? (rows.length - 1) * 76 + 68 : 0);
  const footerY = Math.max(headerH + 360, contentEndY + 38);
  const totalHeight = Math.max(980, footerY + Math.max(size + 68, 220));

  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = totalHeight;
  await document.fonts?.ready?.catch?.(() => {});
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F7F6F2';
  ctx.fillRect(0, 0, 1000, totalHeight);
  drawDelftHeader(ctx, 1000, headerH);

  ctx.fillStyle = '#F1D99B';
  ctx.font = `600 22px ${font}`;
  ctx.fillText(badge, 60, 74);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 44px ${font}`;
  titleLines.forEach((l, i) => ctx.fillText(l, 60, 140 + i * 56));

  if (subtitle) {
    ctx.fillStyle = '#D5E4F7';
    ctx.font = `500 24px ${font}`;
    text(ctx, subtitle, 60, subtitleY, 872, 1, 34);
  }

  let y = contentStartY;
  if (stat) {
    rRect(ctx, 60, y, 880, 92, 14);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#DCE4F0'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save();
    rRect(ctx, 60, y, 880, 92, 14);
    ctx.clip();
    ctx.fillStyle = '#D9B566';
    ctx.fillRect(60, y, 880, 4);
    ctx.restore();
    ctx.fillStyle = '#14386E';
    ctx.font = `700 31px ${font}`;
    text(ctx, stat, 90, y + 58, 820, 1, 36);
    y += 118;
  }

  rows.forEach((line, idx) => {
    rRect(ctx, 60, y, 880, 64, 12);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#E4EAF3'; ctx.lineWidth = 1; ctx.stroke();
    // Clean geometric cobalt dot (never blurry Canvas emoji)
    ctx.beginPath();
    ctx.arc(92, y + 32, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1C4B8F';
    ctx.fill();
    ctx.fillStyle = '#111E33';
    ctx.font = `500 24px ${font}`;
    text(ctx, line, 114, y + 41, 804, 1, 32);
    y += idx < rows.length - 1 ? 76 : 68;
  });

  const qx = 940 - size, qy = footerY + 26;
  ctx.strokeStyle = '#D9E1EE';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(60, footerY);
  ctx.lineTo(940, footerY);
  ctx.stroke();

  ctx.fillStyle = '#14386E';
  ctx.font = `700 27px ${font}`;
  ctx.fillText(`荷包 · ${hostLabel}`, 60, footerY + 60);
  ctx.fillStyle = '#3B4F6B';
  ctx.font = `500 22px ${font}`;
  text(ctx, footerHint, 60, footerY + 104, qx - 90, 2, 34);
  ctx.fillStyle = '#6B7D96';
  ctx.font = `500 18px ${font}`;
  ctx.fillText('扫码访问网页即可免费体验', 60, footerY + 186);

  drawQrBox(ctx, qr, qx, qy, cell, margin);
  return { canvas, url: shareUrl };
}

function drawSparkIcon(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawClockIcon(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.55);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + r * 0.45, cy + r * 0.25);
  ctx.stroke();
  ctx.restore();
}

function drawPinIcon(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.22, r * 0.72, Math.PI * 0.88, Math.PI * 0.12, false);
  ctx.lineTo(cx, cy + r * 1.05);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.22, r * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawTicketIcon(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  rRect(ctx, cx - r, cy - r * 0.72, r * 2, r * 1.44, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.25, cy - r * 0.72);
  ctx.lineTo(cx - r * 0.25, cy + r * 0.72);
  ctx.stroke();
  ctx.restore();
}

export function activityShareCopy(event, { wantCount = 0, url, now = new Date() } = {}) {
  const shareUrl = url || activityLink(event.id);
  const safeWant = Math.max(0, Math.floor(Number(wantCount) || 0));
  const started = Date.parse(event.startsAt) <= now.getTime();
  const cityName = cities[event.city] || '荷兰';
  const local = amsterdamInput(event.startsAt);
  const month = Number(local.slice(5, 7));
  const day = Number(local.slice(8, 10));
  const weekday = activityWeekdays.format(new Date(event.startsAt));
  const tag = [cityName, event.category].filter(Boolean).join(' · ');
  const feeLine = String(event.fee || event.price || '').trim();
  const head = started
    ? `【${tag}】${event.title}`
    : `有人一起去吗？【${tag}】${event.title}`;
  const tail = started
    ? `查看活动详情：${shareUrl}`
    : (safeWant > 0
      ? `✨ 已有 ${safeWant} 人标记想去，点这里看详情 / 一起凑搭子：${shareUrl}`
      : `✨ 点这里看详情 / 标记想去一起组队：${shareUrl}`);
  return [
    head,
    `🗓 ${month} 月 ${day} 日 ${weekday} · ${timeRange(event)}（荷兰时间）`,
    `📍 ${eventPlace(event, true)}`,
    feeLine ? `🎫 ${feeLine}` : '',
    tail,
  ].filter(Boolean).join('\n');
}

export async function createActivityPoster(event, { wantCount = 0, now = new Date() } = {}) {
  const shareUrl = activityLink(event.id);
  const hostLabel = new URL(resolveSiteOrigin()).hostname;
  const safeWant = Math.max(0, Math.floor(Number(wantCount) || 0));
  const started = Date.parse(event.startsAt) <= now.getTime();
  const local = amsterdamInput(event.startsAt);
  const month = Number(local.slice(5, 7));
  const day = local.slice(8, 10);
  const weekday = activityWeekdays.format(new Date(event.startsAt));
  const cityName = cities[event.city] || '荷兰';
  const tone = resolveTone(event);
  const palette = tonePalette[tone] || tonePalette.blue;
  const rel = started ? null : relativeDayBadge(event.startsAt, now);
  const free = isFreeActivity(event);

  const dateTimeLine = `${month} 月 ${Number(day)} 日 ${weekday} · ${timeRange(event)}（荷兰时间）`;
  const placeLine = eventPlace(event, true);
  const feeBadge = String(event.fee || event.price || '').trim();
  const extraPrice = String(event.price || '').trim();
  const showExtraPrice = Boolean(extraPrice && extraPrice !== feeBadge);
  const summaryText = String(event.summary || '').trim();
  const descText = String(event.description || '').trim();
  const showDesc = Boolean(descText && descText !== summaryText);

  const coverImg = event.imageUrl && /^https:\/\//.test(event.imageUrl)
    ? await loadImage(event.imageUrl, 2500)
    : null;

  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `700 42px ${font}`;
  const titleLines = lines(probe, event.title, 724, 3);
  probe.font = `500 24px ${font}`;
  const summaryLines = summaryText ? lines(probe, summaryText, 724, 2) : [];

  const titleStartY = 130;
  const summaryStartY = titleStartY + (titleLines.length - 1) * 54 + 44;
  const headerTextBottom = summaryLines.length
    ? summaryStartY + (summaryLines.length - 1) * 34 + 38
    : titleStartY + (titleLines.length - 1) * 54 + 44;
  const headerH = Math.max(242, headerTextBottom);

  let cursorY = headerH + 30;
  const bannerH = started ? 0 : 76;
  const bannerY = cursorY;
  if (!started) cursorY += bannerH + 26;

  const photoY = cursorY;
  const photoH = coverImg ? 300 : 0;
  if (coverImg) cursorY += photoH + 26;

  probe.font = `700 27px ${font}`;
  const timeLines = lines(probe, dateTimeLine, 770, 2);
  probe.font = `500 25px ${font}`;
  const placeLines = lines(probe, placeLine, 770, 2);

  const cardY = cursorY;
  const cardPadTop = 34;
  const rowGap = 24;
  const timeBlockH = timeLines.length * 38;
  const placeBlockH = placeLines.length * 35;
  const feeBlockH = feeBadge ? 44 : 0;
  const cardH = cardPadTop + timeBlockH + rowGap + placeBlockH + (feeBadge ? rowGap + feeBlockH : 0) + 30;
  cursorY = cardY + cardH + 34;

  probe.font = `500 23px ${font}`;
  const descLines = showDesc ? lines(probe, descText, 880, 3) : [];
  const descY = cursorY;
  if (descLines.length) cursorY += descLines.length * 36 + 18;

  const sourceLine = event.sourceName
    ? `信息来源：${event.sourceName}${event.checkedOn ? ` · ${event.checkedOn} 核对` : ''}`
    : '';
  const sourceY = cursorY + 6;
  if (sourceLine) cursorY += 32;

  const qr = makeQr(shareUrl);
  const cell = 4, margin = 4;
  const qrSize = (qr.getModuleCount() + margin * 2) * cell;
  const footerY = Math.max(headerH + 460, cursorY + 24);
  const totalHeight = Math.max(1020, footerY + Math.max(qrSize + 66, 218));

  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = totalHeight;
  await document.fonts?.ready?.catch?.(() => {});
  const ctx = canvas.getContext('2d');

  // Warm paper backdrop
  ctx.fillStyle = '#F7F6F2';
  ctx.fillRect(0, 0, 1000, totalHeight);

  // Delft Cobalt header with canal gold hairline
  drawDelftHeader(ctx, 1000, headerH);

  // Signature calendar date tile
  const calX = 56, calY = Math.round((headerH - 148) / 2), calW = 132, calH = 148;
  ctx.save();
  ctx.shadowColor = 'rgba(6, 18, 38, 0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  rRect(ctx, calX, calY, calW, calH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.save();
  rRect(ctx, calX, calY, calW, calH, 20);
  ctx.clip();
  ctx.fillStyle = palette.accent;
  ctx.fillRect(calX, calY, calW, 44);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 22px ${font}`;
  ctx.fillText(`${month}月`, calX + calW / 2, calY + 30);
  ctx.fillStyle = '#111E33';
  ctx.font = `800 54px ${font}`;
  ctx.fillText(day, calX + calW / 2, calY + 105);
  ctx.fillStyle = '#5F7189';
  ctx.font = `600 18px ${font}`;
  ctx.fillText(weekday, calX + calW / 2, calY + 134);
  ctx.textAlign = 'left';

  // Header right column: eyebrow, optional relative badge, title, summary
  const rx = 216;
  let eyebrowMaxW = 724;
  if (rel) {
    ctx.font = `700 20px ${font}`;
    const pillW = Math.ceil(ctx.measureText(rel.text).width) + 32;
    const pillH = 36;
    const px = 944 - pillW;
    const py = 48;
    rRect(ctx, px, py, pillW, pillH, 18);
    if (rel.urgent) {
      ctx.fillStyle = '#FFE4A3';
      ctx.fill();
      ctx.fillStyle = '#7A4600';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#F3F7FE';
    }
    ctx.textAlign = 'center';
    ctx.fillText(rel.text, px + pillW / 2, py + 25);
    ctx.textAlign = 'left';
    eyebrowMaxW = px - rx - 14;
  }

  ctx.fillStyle = '#F1D99B';
  ctx.font = `600 22px ${font}`;
  text(ctx, `荷包 · ${cityName} 城市活动${event.category ? ` · ${event.category}` : ''}`, rx, 74, eyebrowMaxW, 1);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 42px ${font}`;
  titleLines.forEach((l, i) => ctx.fillText(l, rx, titleStartY + i * 54));

  if (summaryLines.length) {
    ctx.fillStyle = '#D3E2F7';
    ctx.font = `500 24px ${font}`;
    summaryLines.forEach((l, i) => ctx.fillText(l, rx, summaryStartY + i * 34));
  }

  // Social proof / companion callout banner
  if (!started) {
    rRect(ctx, 56, bannerY, 888, bannerH, 16);
    if (safeWant > 0) {
      ctx.fillStyle = '#FFF7E3';
      ctx.fill();
      ctx.strokeStyle = '#E8C97E';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawSparkIcon(ctx, 94, bannerY + bannerH / 2, 13, '#C68A18');
      ctx.fillStyle = '#7C4D07';
      ctx.font = `700 26px ${font}`;
      text(ctx, `已有 ${safeWant} 位在荷朋友标记「想去」 · 扫码一起结伴去`, 122, bannerY + 47, 800, 1);
    } else {
      ctx.fillStyle = '#EDF4FD';
      ctx.fill();
      ctx.strokeStyle = '#C6D8F3';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawSparkIcon(ctx, 94, bannerY + bannerH / 2, 13, '#1C4B8F');
      ctx.fillStyle = '#14386E';
      ctx.font = `700 26px ${font}`;
      text(ctx, '找同城搭子一起去 · 扫码标记「想去」或一键发起约伴', 122, bannerY + 47, 800, 1);
    }
  }

  // Optional CORS-safe official activity image
  if (coverImg) {
    coverRounded(ctx, coverImg, 56, photoY, 888, photoH, 16);
    rRect(ctx, 56, photoY, 888, photoH, 16);
    ctx.strokeStyle = '#DCE4F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Structured event info card with tone-colored left accent stripe
  rRect(ctx, 56, cardY, 888, cardH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DCE4F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  rRect(ctx, 56, cardY, 888, cardH, 16);
  ctx.clip();
  ctx.fillStyle = palette.accent;
  ctx.fillRect(56, cardY, 8, cardH);
  ctx.restore();

  let rowY = cardY + cardPadTop;
  // Time row
  drawClockIcon(ctx, 102, rowY + 14, 12, palette.accent);
  ctx.fillStyle = '#111E33';
  ctx.font = `700 27px ${font}`;
  timeLines.forEach((l, i) => ctx.fillText(l, 132, rowY + 24 + i * 38));
  rowY += timeBlockH + rowGap;

  // Venue row
  drawPinIcon(ctx, 102, rowY + 13, 12, '#4A6282');
  ctx.fillStyle = '#334560';
  ctx.font = `500 25px ${font}`;
  placeLines.forEach((l, i) => ctx.fillText(l, 132, rowY + 22 + i * 35));
  rowY += placeBlockH + rowGap;

  // Fee pill row
  if (feeBadge) {
    drawTicketIcon(ctx, 102, rowY + 20, 12, free ? '#16694D' : '#7D520E');
    ctx.font = `700 22px ${font}`;
    const pillPadX = 20;
    const pillTextW = Math.min(ctx.measureText(feeBadge).width, 680);
    const pillW = Math.ceil(pillTextW) + pillPadX * 2;
    const pillH = 42;
    rRect(ctx, 132, rowY, pillW, pillH, 10);
    ctx.fillStyle = free ? '#E6F5EE' : '#FAF2DF';
    ctx.fill();
    ctx.fillStyle = free ? '#16694D' : '#7D520E';
    text(ctx, feeBadge, 132 + pillPadX, rowY + 29, 680, 1);

    if (showExtraPrice) {
      const extraX = 132 + pillW + 16;
      const availW = 918 - extraX;
      if (availW >= 180) {
        ctx.fillStyle = '#5F7189';
        ctx.font = `500 21px ${font}`;
        text(ctx, extraPrice, extraX, rowY + 28, availW, 1);
      }
    }
  }

  // Editorial description & source attribution
  if (descLines.length) {
    ctx.fillStyle = '#445771';
    ctx.font = `500 23px ${font}`;
    descLines.forEach((l, i) => ctx.fillText(l, 60, descY + 16 + i * 36));
  }
  if (sourceLine) {
    ctx.fillStyle = '#798BA3';
    ctx.font = `500 18px ${font}`;
    text(ctx, sourceLine, 60, sourceY + 14, 880, 1);
  }

  // Footer with scannable QR code
  const qx = 944 - qrSize, qy = footerY + 26;
  ctx.strokeStyle = '#D9E1EE';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, footerY);
  ctx.lineTo(944, footerY);
  ctx.stroke();

  const footerTextW = qx - 84;
  ctx.fillStyle = '#14386E';
  ctx.font = `700 28px ${font}`;
  text(ctx, started ? '扫码查看官方活动详情' : '微信长按识别 / 扫码一起去', 56, footerY + 62, footerTextW, 1);
  ctx.fillStyle = '#334560';
  ctx.font = `600 22px ${font}`;
  text(ctx, `荷包 · ${hostLabel}`, 56, footerY + 108, footerTextW, 1);
  ctx.fillStyle = '#617087';
  ctx.font = `500 19px ${font}`;
  text(ctx, started ? '查看完整日程、地址与官方信息' : '扫码看实时「想去」人数、留言拼伴或一键约伴', 56, footerY + 150, footerTextW, 2, 28);

  drawQrBox(ctx, qr, qx, qy, cell, margin);
  return { canvas, url: shareUrl };
}

export async function createSurvivalPoster({
  seed,
  name = '',
  role,
  days = 1,
  stats = {},
  ending,
  lastCard = null,
  lastChoice = null,
  vsComparison = null,
  unlockedCount = 1,
  totalEndings = 12,
  now = new Date(),
} = {}) {
  const meta = parseSeedMeta(seed, now);
  const playerLabel = sanitizeChallengerName(name) || '在荷幸存者';
  const shareUrl = buildSurvivalChallengeUrl({
    seed: meta.seed,
    name: sanitizeChallengerName(name),
    days,
    endingId: ending?.id,
    role: role?.id,
  });
  const hostLabel = new URL(resolveSiteOrigin()).hostname;
  const isFail = ending?.kind === 'fail';
  const isSecret = ending?.kind === 'secret';
  const accent = isSecret ? '#C68A18' : isFail ? '#C25637' : '#1F7A5A';

  const cleanText = str => String(str || '').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\s]+/u, '').trim();
  const titleStr = `【${ending?.title || '在荷生存报告'}】`;
  const subStr = `${playerLabel} · ${cleanText(role?.name || '在荷新人')} · 存活 ${days} / ${SURVIVAL_DAYS} 天`;
  const epitaphStr = String(ending?.epitaph || '');
  const momentTitle = isFail ? '压死骆驼的最后一根稻草' : isSecret ? '触发隐藏结局的关键一击' : '本局最难忘的在荷瞬间';
  const momentBadge = lastCard ? cleanText(lastCard.badge) : '';
  const momentPrompt = lastCard?.prompt ? String(lastCard.prompt) : '';
  const momentChoice = lastChoice?.label ? `选择：${lastChoice.label}` : '';

  const probe = document.createElement('canvas').getContext('2d');
  probe.font = `800 44px ${font}`;
  const titleLines = lines(probe, titleStr, 650, 2);
  const headerH = Math.max(236, 136 + (titleLines.length - 1) * 56 + 96);

  let cursorY = headerH + 30;
  const pkH = vsComparison ? 78 : 0;
  const pkY = cursorY;
  if (vsComparison) cursorY += pkH + 24;

  probe.font = `500 24px ${font}`;
  const epiLines = lines(probe, epitaphStr, 824, 3);
  const statCardY = cursorY;
  const epiBlockH = epiLines.length * 36;
  const statGridTopOffset = 34 + epiBlockH + 28;
  const statCardH = statGridTopOffset + 2 * 74 + 22;
  cursorY = statCardY + statCardH + 26;

  probe.font = `500 22px ${font}`;
  const promptLines = momentPrompt ? lines(probe, momentPrompt, 824, 2) : [];
  probe.font = `600 21px ${font}`;
  const choiceLines = momentChoice ? lines(probe, momentChoice, 824, 1) : [];
  const momentY = cursorY;
  const hasMoment = promptLines.length > 0;
  const momentH = hasMoment ? (68 + promptLines.length * 33 + (choiceLines.length ? 36 : 0) + 22) : 0;
  if (hasMoment) cursorY += momentH + 24;

  const qr = makeQr(shareUrl);
  const cell = 4, margin = 4;
  const qrSize = (qr.getModuleCount() + margin * 2) * cell;
  const footerY = Math.max(headerH + 540, cursorY + 12);
  const totalHeight = Math.max(1060, footerY + Math.max(qrSize + 64, 218));

  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = totalHeight;
  await document.fonts?.ready?.catch?.(() => {});
  const ctx = canvas.getContext('2d');

  // Warm archive paper backdrop
  ctx.fillStyle = '#F7F6F2';
  ctx.fillRect(0, 0, 1000, totalHeight);

  // Header
  drawDelftHeader(ctx, 1000, headerH);
  ctx.fillStyle = '#F1D99B';
  ctx.font = `600 22px ${font}`;
  text(ctx, `荷包 · 在荷生存结案报告 · ${meta.label}`, 56, 68, 650, 1);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 44px ${font}`;
  titleLines.forEach((l, i) => ctx.fillText(l, 56, 134 + i * 56));

  const subY = 134 + (titleLines.length - 1) * 56 + 48;
  ctx.fillStyle = '#D5E4F7';
  ctx.font = `500 23px ${font}`;
  text(ctx, subStr, 56, subY, 660, 1);

  // Tilted official rubber stamp on top-right
  const stampText = ending?.stamp || (isFail ? '在荷阵亡' : '通关封神');
  ctx.save();
  ctx.translate(838, Math.round(headerH / 2) - 4);
  ctx.rotate(-0.11);
  const sw = 186, sh = 74;
  rRect(ctx, -sw / 2, -sh / 2, sw, sh, 12);
  ctx.fillStyle = isFail ? 'rgba(194, 86, 55, 0.24)' : 'rgba(217, 181, 102, 0.22)';
  ctx.fill();
  ctx.strokeStyle = isFail ? '#FFB49E' : '#F4D582';
  ctx.lineWidth = 3;
  ctx.stroke();
  rRect(ctx, -sw / 2 + 6, -sh / 2 + 6, sw - 12, sh - 12, 8);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = isFail ? '#FFD9CD' : '#FFEAB0';
  ctx.font = `800 28px ${font}`;
  ctx.textAlign = 'center';
  ctx.fillText(stampText, 0, 10);
  ctx.restore();
  ctx.textAlign = 'left';

  // Friend PK verdict banner
  if (vsComparison) {
    rRect(ctx, 56, pkY, 888, pkH, 16);
    if (vsComparison.outcome === 'win') {
      ctx.fillStyle = '#FFF6DF';
      ctx.fill();
      ctx.strokeStyle = '#E8C56E';
    } else if (vsComparison.outcome === 'lose') {
      ctx.fillStyle = '#FCEEE9';
      ctx.fill();
      ctx.strokeStyle = '#E6B2A1';
    } else {
      ctx.fillStyle = '#EEF4FD';
      ctx.fill();
      ctx.strokeStyle = '#C4D7F2';
    }
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawSparkIcon(ctx, 94, pkY + pkH / 2, 12, vsComparison.outcome === 'lose' ? '#C25637' : '#C68A18');
    ctx.fillStyle = vsComparison.outcome === 'lose' ? '#9B3C22' : '#6F4405';
    ctx.font = `700 25px ${font}`;
    text(ctx, `同剧本 PK 战果 · ${vsComparison.headline}`, 120, pkY + 48, 800, 1);
  }

  // Epitaph + 2x2 Final Stats Card
  rRect(ctx, 56, statCardY, 888, statCardH, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DCE4F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  rRect(ctx, 56, statCardY, 888, statCardH, 18);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(56, statCardY, 888, 6);
  ctx.restore();

  ctx.fillStyle = '#1E2F47';
  ctx.font = `500 24px ${font}`;
  epiLines.forEach((l, i) => ctx.fillText(l, 88, statCardY + 48 + i * 36));

  const gridTop = statCardY + statGridTopOffset;
  const colW = 394;
  SURVIVAL_STATS.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = 88 + col * (colW + 36);
    const sy = gridTop + row * 74;
    const val = Math.max(0, Math.min(100, Math.round(Number(stats[st.key]) || 0)));
    const barColor = val <= 15 ? '#C25637' : st.color;

    ctx.fillStyle = '#334560';
    ctx.font = `700 21px ${font}`;
    ctx.fillText(st.label, sx, sy + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = val <= 15 ? '#C25637' : '#111E33';
    ctx.font = `800 22px ${font}`;
    ctx.fillText(`${val}`, sx + colW, sy + 20);
    ctx.textAlign = 'left';

    rRect(ctx, sx, sy + 32, colW, 14, 7);
    ctx.fillStyle = '#EAEFF7';
    ctx.fill();
    if (val > 0) {
      rRect(ctx, sx, sy + 32, Math.max(14, Math.round((colW * val) / 100)), 14, 7);
      ctx.fillStyle = barColor;
      ctx.fill();
    }
  });

  // Key moment quote card
  if (hasMoment) {
    rRect(ctx, 56, momentY, 888, momentH, 16);
    ctx.fillStyle = '#FBF8F1';
    ctx.fill();
    ctx.strokeStyle = '#E6DEC9';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isFail ? '#B04628' : '#1C4B8F';
    ctx.font = `700 21px ${font}`;
    text(ctx, `${momentTitle}${momentBadge ? ` · ${momentBadge}` : ''}`, 88, momentY + 40, 824, 1);

    ctx.fillStyle = '#2B3E58';
    ctx.font = `500 22px ${font}`;
    promptLines.forEach((l, i) => ctx.fillText(l, 88, momentY + 78 + i * 33));

    if (choiceLines.length) {
      const cy = momentY + 78 + promptLines.length * 33 + 6;
      ctx.fillStyle = '#6A7B92';
      ctx.font = `600 20px ${font}`;
      ctx.fillText(choiceLines[0], 88, cy);
    }
  }

  // Footer with PK QR code
  const qx = 944 - qrSize, qy = footerY + 24;
  ctx.strokeStyle = '#D9E1EE';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, footerY);
  ctx.lineTo(944, footerY);
  ctx.stroke();

  const footerTextW = qx - 84;
  ctx.fillStyle = '#14386E';
  ctx.font = `700 28px ${font}`;
  text(ctx, '微信长按识别 · 60秒同剧本 PK', 56, footerY + 60, footerTextW, 1);
  ctx.fillStyle = '#334560';
  ctx.font = `600 22px ${font}`;
  text(ctx, `${playerLabel}活了 ${days} 天，看你在荷兰能撑几天？`, 56, footerY + 106, footerTextW, 1);
  ctx.fillStyle = '#617087';
  ctx.font = `500 18px ${font}`;
  text(ctx, `荷包 · ${hostLabel} · 已解锁 ${unlockedCount}/${totalEndings} 种奇葩结局`, 56, footerY + 148, footerTextW, 1);

  drawQrBox(ctx, qr, qx, qy, cell, margin);
  return { canvas, url: shareUrl };
}


