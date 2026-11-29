import { cities, eventPlace, eventPosterNote } from './city-events.js';
import qrcode from './vendor/qrcode.mjs';
import { eventShareLink, posterDestination, resolveSiteOrigin } from './site-config.js';

const statusNames = { reserved: '已预订', sold: '已售出' };
const font = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif';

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

function lines(ctx, value, maxWidth, maxLines = 1) {
  const result = []; let line = '';
  for (const character of String(value || '').replace(/\s+/g, ' ')) {
    if (ctx.measureText(line + character).width > maxWidth && line) {
      result.push(line); line = '';
      if (result.length === maxLines) {
        let last = result.pop();
        while (last && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
        result.push(last + '…'); return result;
      }
    }
    line += character;
  }
  if (line) result.push(line);
  return result;
}

function text(ctx, value, x, y, width, maxLines = 1, lineHeight = 34) {
  const wrapped = lines(ctx, value, width, maxLines);
  wrapped.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return wrapped.length;
}

function loadImage(src) {
  return new Promise(resolve => {
    if (!src) return resolve(null);
    const image = new Image();
    if (!src.startsWith('data:')) image.crossOrigin = 'anonymous';
    let settled = false;
    const finish = value => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
    const timer = setTimeout(() => finish(null), 8000);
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
