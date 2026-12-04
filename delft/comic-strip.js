// Client-side 1080x1440 (3:4) Delftware Ligne Claire 4-panel Dutch comic strip renderer.
// Turns a completed or in-progress roleplay session into a shareable Xiaohongshu / WeChat comic card.

import { PERSONAS } from './dutch-scenarios.js';

const W = 1080;
const H = 1440;
const INK = '#13294b';
const BLUE = '#1c4b8f';
const PAPER = '#f7f5ee';
const GOLD = '#d99b38';
const GOLD_BG = '#fcf4df';
const SAGE = '#1e7559';
const SAGE_BG = '#ebf7f2';
const CLAY = '#b85334';
const CLAY_BG = '#fdf1ec';

const SANS = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';

function loadImage(src) {
  return new Promise(resolve => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapText(ctx, text, maxW, maxLines = 4) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const lines = [];
  let line = '';
  for (const ch of raw) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxW && line) {
      // Try breaking cleanly on last space for Dutch words
      const lastSp = line.lastIndexOf(' ');
      if (lastSp > Math.floor(line.length * 0.45) && !/[\u4e00-\u9fff]/.test(ch)) {
        lines.push(line.slice(0, lastSp));
        line = line.slice(lastSp + 1) + ch;
      } else {
        lines.push(line);
        line = ch;
      }
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines) {
    const joinedLen = lines.join('').length;
    if (joinedLen < raw.replace(/\s+/g, '').length) {
      let last = lines[maxLines - 1];
      while (last.length > 2 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

function drawCoverImage(ctx, img, x, y, w, h, focusX = 0.25) {
  if (!img) {
    ctx.fillStyle = '#eef3fa';
    ctx.fillRect(x, y, w, h);
    return;
  }
  const ir = img.width / img.height;
  const br = w / h;
  let sx = 0; let sy = 0; let sw = img.width; let sh = img.height;
  if (ir > br) {
    sw = img.height * br;
    sx = Math.max(0, Math.min(img.width - sw, (img.width - sw) * focusX));
  } else {
    sh = img.width / br;
    sy = (img.height - sh) * 0.3;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawPanelFrame(ctx, x, y, w, h, numLabel) {
  // Subtle comic ink offset shadow
  ctx.fillStyle = 'rgba(19, 41, 75, 0.14)';
  roundRect(ctx, x + 6, y + 6, w, h, 14);
  ctx.fill();

  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  return () => {
    ctx.restore();
    // Ink border
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();

    // Panel number tag top-left
    ctx.fillStyle = INK;
    roundRect(ctx, x + 12, y + 12, 42, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 17px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numLabel, x + 33, y + 27);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  };
}

function drawSfxStamp(ctx, text, cx, cy, bg = GOLD_BG, fg = '#8c5f14', border = GOLD) {
  if (!text) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  ctx.font = `900 22px ${SANS}`;
  const tw = ctx.measureText(text).width;
  const pw = tw + 26;
  const ph = 38;
  ctx.fillStyle = bg;
  roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 10);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawBubble(ctx, { x, y, w, text, sub = '', fill = '#fffefb', color = INK, subColor = '#52637a', border = INK, font = SERIF, fontSize = 23 }) {
  ctx.font = `700 ${fontSize}px ${font}`;
  const lines = wrapText(ctx, text, w - 34, 4);
  ctx.font = `500 17px ${SANS}`;
  const subLines = sub ? wrapText(ctx, sub, w - 34, 2) : [];
  const lh = fontSize * 1.35;
  const boxH = 26 + lines.length * lh + (subLines.length ? 10 + subLines.length * 23 : 0);

  ctx.save();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, boxH, 16);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  let cy = y + 14 + fontSize;
  ctx.fillStyle = color;
  ctx.font = `700 ${fontSize}px ${font}`;
  for (const l of lines) {
    ctx.fillText(l, x + 17, cy);
    cy += lh;
  }
  if (subLines.length) {
    cy += 4;
    ctx.fillStyle = subColor;
    ctx.font = `500 17px ${SANS}`;
    for (const sl of subLines) {
      ctx.fillText(sl, x + 17, cy);
      cy += 23;
    }
  }
  ctx.restore();
  return boxH;
}

export async function renderComicStripDataUrl(session) {
  const s = session?.scenario;
  if (!s || typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = await loadImage(s.comic?.image || '');
  const persona = PERSONAS[session.personaId] || PERSONAS.friendly;
  const npcTurns = session.turns.filter(t => t.role === 'npc');
  const userTurns = session.turns.filter(t => t.role === 'user');
  const firstNpc = npcTurns[0] || { nl: s.openings.friendly.nl, zh: s.openings.friendly.zh };
  const highlightUser = userTurns.find(t => t.wasMixedChinese || t.coaching?.needed) || userTurns[0] || null;
  const lastNpc = npcTurns.length > 1 ? npcTurns[npcTurns.length - 1] : firstNpc;

  // Background paper
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Subtle top cobalt wash
  const grad = ctx.createRadialGradient(W * 0.85, 0, 20, W * 0.85, 0, 680);
  grad.addColorStop(0, 'rgba(28, 75, 143, 0.10)');
  grad.addColorStop(1, 'rgba(28, 75, 143, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 520);

  // Header masthead
  ctx.fillStyle = '#e8f0fb';
  roundRect(ctx, 54, 46, 290, 42, 999);
  ctx.fill();
  ctx.strokeStyle = '#bdd3f1';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = BLUE;
  ctx.font = `800 20px ${SANS}`;
  ctx.fillText('🇳🇱 荷包 · 荷语实景四格漫画', 74, 74);

  // Persona badge top right
  const pLabel = `${persona.label} · ${session.completedGoals.length}/${s.goals.length} 目标`;
  ctx.font = `700 20px ${SANS}`;
  const pW = ctx.measureText(pLabel).width + 34;
  ctx.fillStyle = session.personaId === 'tough' ? CLAY_BG : GOLD_BG;
  roundRect(ctx, W - 54 - pW, 46, pW, 42, 999);
  ctx.fill();
  ctx.strokeStyle = session.personaId === 'tough' ? CLAY : GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = session.personaId === 'tough' ? CLAY : '#8c5f14';
  ctx.fillText(pLabel, W - 54 - pW + 17, 74);

  // Scenario title
  ctx.fillStyle = INK;
  ctx.font = `900 44px ${SANS}`;
  const titleLines = wrapText(ctx, s.title, W - 108, 1);
  ctx.fillText(titleLines[0] || s.title, 54, 144);
  ctx.fillStyle = '#52637a';
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText(`${s.place} · ${s.npcName}`, 54, 180);

  // 2x2 Comic Grid coordinates
  const padX = 54;
  const topY = 208;
  const gap = 24;
  const pw = (W - padX * 2 - gap) / 2; // 474
  const ph = 542;

  // --- PANEL 01: Opening ---
  let finish = drawPanelFrame(ctx, padX, topY, pw, ph, '01');
  drawCoverImage(ctx, img, padX, topY, pw, 310, 0.08);
  const fade1 = ctx.createLinearGradient(0, topY + 230, 0, topY + 314);
  fade1.addColorStop(0, 'rgba(255,255,255,0)');
  fade1.addColorStop(1, '#ffffff');
  ctx.fillStyle = fade1;
  ctx.fillRect(padX, topY + 230, pw, 86);
  drawSfxStamp(ctx, s.comic?.openSfx || 'HOI!', padX + pw - 90, topY + 46);
  drawBubble(ctx, {
    x: padX + 18,
    y: topY + 296,
    w: pw - 36,
    text: firstNpc.nl,
    sub: firstNpc.zh,
    font: SERIF,
    fontSize: 22,
  });
  finish();

  // --- PANEL 02: Learner's Reply ---
  const p2x = padX + pw + gap;
  finish = drawPanelFrame(ctx, p2x, topY, pw, ph, '02');
  drawCoverImage(ctx, img, p2x, topY, pw, 225, 0.72);
  const fade2 = ctx.createLinearGradient(0, topY + 150, 0, topY + 230);
  fade2.addColorStop(0, 'rgba(255,255,255,0)');
  fade2.addColorStop(1, '#ffffff');
  ctx.fillStyle = fade2;
  ctx.fillRect(p2x, topY + 150, pw, 82);
  ctx.fillStyle = BLUE;
  ctx.font = `800 18px ${SANS}`;
  ctx.fillText('我的开口回复', p2x + 22, topY + 242);
  const userSay = highlightUser?.text || 'Ik wil graag even oefenen!';
  const ubH = drawBubble(ctx, {
    x: p2x + 24,
    y: topY + 258,
    w: pw - 42,
    text: userSay,
    fill: BLUE,
    color: '#ffffff',
    border: INK,
    font: SANS,
    fontSize: 22,
  });
  if (highlightUser?.wasMixedChinese && highlightUser?.understoodUserNl) {
    drawBubble(ctx, {
      x: p2x + 18,
      y: Math.min(topY + ph - 134, topY + 272 + ubH),
      w: pw - 36,
      text: highlightUser.understoodUserNl,
      sub: '中荷混说救场 · 自然荷语表达',
      fill: SAGE_BG,
      color: INK,
      subColor: SAGE,
      border: SAGE,
      font: SERIF,
      fontSize: 19,
    });
  } else if (highlightUser?.coaching?.needed) {
    drawBubble(ctx, {
      x: p2x + 18,
      y: Math.min(topY + ph - 134, topY + 272 + ubH),
      w: pw - 36,
      text: `✓ ${highlightUser.coaching.better}`,
      sub: highlightUser.coaching.reasonZh,
      fill: CLAY_BG,
      color: INK,
      subColor: CLAY,
      border: CLAY,
      font: SERIF,
      fontSize: 19,
    });
  }
  finish();

  // --- PANEL 03: Climax / NPC Reaction ---
  const p3y = topY + ph + gap;
  finish = drawPanelFrame(ctx, padX, p3y, pw, ph, '03');
  drawCoverImage(ctx, img, padX, p3y, pw, 290, 0.16);
  const fade3 = ctx.createLinearGradient(0, p3y + 215, 0, p3y + 294);
  fade3.addColorStop(0, 'rgba(255,255,255,0)');
  fade3.addColorStop(1, '#ffffff');
  ctx.fillStyle = fade3;
  ctx.fillRect(padX, p3y + 215, pw, 82);
  drawSfxStamp(
    ctx,
    lastNpc.comicSfx || (session.done ? 'TOP!' : 'PRIMA!'),
    padX + pw - 96,
    p3y + 46,
    lastNpc.npcMood === 'impatient' ? CLAY_BG : SAGE_BG,
    lastNpc.npcMood === 'impatient' ? CLAY : SAGE,
    lastNpc.npcMood === 'impatient' ? CLAY : SAGE
  );
  drawBubble(ctx, {
    x: padX + 18,
    y: p3y + 286,
    w: pw - 36,
    text: lastNpc.spokenNl || lastNpc.nl,
    sub: lastNpc.zh,
    font: SERIF,
    fontSize: 21,
  });
  finish();

  // --- PANEL 04: Victory & Pocket Takeaways ---
  finish = drawPanelFrame(ctx, p2x, p3y, pw, ph, '04');
  ctx.fillStyle = '#fcfaf3';
  ctx.fillRect(p2x, p3y, pw, ph);

  // Top gold ribbon
  ctx.fillStyle = SAGE_BG;
  roundRect(ctx, p2x + 70, p3y + 18, pw - 90, 42, 12);
  ctx.fill();
  ctx.strokeStyle = SAGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = SAGE;
  ctx.font = `800 20px ${SANS}`;
  ctx.fillText(`✓ 场景实战演练达成 ${session.completedGoals.length}/${s.goals.length}`, p2x + 90, p3y + 46);

  const headline = session.closingSummary?.headlineZh || `搞定「${s.title}」，出门开口不切英语！`;
  ctx.fillStyle = INK;
  ctx.font = `800 25px ${SANS}`;
  const hlLines = wrapText(ctx, headline, pw - 44, 2);
  let y4 = p3y + 104;
  for (const l of hlLines) {
    ctx.fillText(l, p2x + 22, y4);
    y4 += 34;
  }

  ctx.fillStyle = '#8c5f14';
  ctx.font = `800 18px ${SANS}`;
  ctx.fillText('本场带出门的荷语金句：', p2x + 22, y4 + 18);
  y4 += 36;

  const takeaways = (session.closingSummary?.takeaways?.length
    ? session.closingSummary.takeaways
    : [
        { nl: firstNpc.spokenNl || firstNpc.nl, zh: firstNpc.zh },
        ...(highlightUser?.nativeUpgrade?.nl ? [{ nl: highlightUser.nativeUpgrade.nl, zh: highlightUser.nativeUpgrade.noteZh || '地道口语升级' }] : []),
      ]).slice(0, 2);

  for (const tk of takeaways) {
    const bh = drawBubble(ctx, {
      x: p2x + 20,
      y: y4,
      w: pw - 40,
      text: tk.nl,
      sub: tk.zh,
      fill: '#ffffff',
      color: BLUE,
      subColor: '#52637a',
      border: '#cbd6e6',
      font: SERIF,
      fontSize: 20,
    });
    y4 += bh + 16;
  }
  finish();

  // Footer strip
  ctx.strokeStyle = '#dde3ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(54, H - 84);
  ctx.lineTo(W - 54, H - 84);
  ctx.stroke();

  ctx.fillStyle = BLUE;
  roundRect(ctx, 54, H - 66, 36, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 20px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('荷', 72, H - 47);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = INK;
  ctx.font = `800 23px ${SANS}`;
  ctx.fillText('荷包 · 荷语实景对话', 102, H - 40);
  ctx.fillStyle = '#52637a';
  ctx.font = `600 20px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText('在荷生活先演练一遍，出门不切英语', W - 54, H - 40);

  return canvas.toDataURL('image/jpeg', 0.9);
}
