import {escapeHtml as esc} from './activity-view.js';
import {A2_GUIDE as GUIDE} from './a2-guide.js';
import {BANK, MOCK_FORMS, MOCK_MINUTES, activeMistakes, attempted, productive, readiness, summarize} from './a2-progress.js';
import {
  ICON_CHAT, fetchEngagementBatch, getCachedEngagement,
  recordQuizStat, getCachedQuizStat, formatQuizStatHint, mountCommentThread,
} from './engage.js';

const act = (key,text,style='outline-btn') => `<button type="button" class="${style}" data-a2-act="${key}">${esc(text)}</button>`;
const textLink = (url,label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const nl = text => `<span lang="nl">${esc(text)}</span>`;
const clock = seconds => Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
const typeName = (subject,type) => GUIDE[subject]?.types.find(t=>t.id===type)?.label || '';

const ICON_PLAY = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/></svg>';
const ICON_PAUSE = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/></svg>';
const ICON_REPLAY = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
const ICON_SPEAK = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
const ICON_MIC = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></svg>';
const ICON_STOP = '<svg class="ui-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/></svg>';

const SESSION_DRAFT_KEY = 'hebao_a2_session_v1';
const VERDICT_META = {
  pass: { cls: 'pass', label: '✓ 达到 A2 要点要求' },
  almost: { cls: 'almost', label: '接近达标 · 小改即可' },
  needs_work: { cls: 'needs-work', label: '还需补全要点或修正语病' },
};

function renderAiGradeCard(grade, qid = '', canShare = false) {
  if (!grade) return '';
  const meta = VERDICT_META[grade.verdict] || VERDICT_META.almost;
  const checksHtml = (grade.checks || []).map(c =>
    `<li class="${c.met ? 'met' : 'miss'}"><span>${c.met ? '✓' : '✗'}</span><div><strong>${esc(c.check)}</strong>${c.note ? `<small>${esc(c.note)}</small>` : ''}</div></li>`
  ).join('');
  const corrHtml = (grade.corrections || []).length
    ? `<div class="ai-grade-section"><h5>语法与表达修改建议</h5><ul class="ai-corr-list">${grade.corrections.map(c =>
        `<li><div class="ai-corr-stack">${c.original ? `<del lang="nl">${esc(c.original)}</del>` : ''}<ins lang="nl">${esc(c.better)}</ins></div>${c.reason ? `<p>${esc(c.reason)}</p>` : ''}</li>`
      ).join('')}</ul></div>`
    : '';
  const rewriteHtml = grade.rewrite
    ? `<div class="ai-grade-section"><h5>A2 水平参考改写</h5><p class="a2-model a2-rewrite-text" lang="nl">${esc(grade.rewrite)}</p></div>`
    : '';
  return `<div class="ai-grade-card">
    <div class="ai-grade-head"><span class="ai-verdict ${meta.cls}">${meta.label}</span><small>AI 备考辅导参考 · 正式评分以 DUO 为准</small></div>
    <p class="ai-grade-summary">${esc(grade.summary)}</p>
    <ul class="ai-check-list">${checksHtml}</ul>
    ${corrHtml}
    ${rewriteHtml}
    ${canShare && qid ? `<div class="ai-grade-foot"><button type="button" class="outline-btn" data-a2-act="share-ai-grade" data-qid="${esc(qid)}">生成写作批改打卡图</button></div>` : ''}
  </div>`;
}

export function createExamSession(root, ledger, hooks, storage) {
  let run=null, timer=null, epoch=0, recording=null, recTicker=null, saveDraftTimer=null, playbackRate=1;
  const openNotes = new Set();
  const by = id => root.querySelector('#'+id);
  const current = () => run.items[run.index];
  const itemSubject = item => item?._subject || run.subject;
  const entry = () => run.answers[current().id] ||= {};
  const mock = () => MOCK_FORMS.includes(run.form);
  const isMistakes = () => run.form === 'mistakes';
  const left = () => Math.max(0, Math.ceil((run.deadline-Date.now())/1000));

  function clearRunDraft() {
    clearTimeout(saveDraftTimer);
    try { storage?.setItem(SESSION_DRAFT_KEY, ''); } catch {}
  }
  function saveRunDraft() {
    if (!storage || !run || run.finished || isMistakes()) return;
    try {
      const cleanAnswers = {};
      for (const [qid, val] of Object.entries(run.answers || {})) {
        if (!val || typeof val !== 'object') continue;
        const { clip: _clip, grading: _grading, ...rest } = val;
        cleanAnswers[qid] = rest;
      }
      storage.setItem(SESSION_DRAFT_KEY, JSON.stringify({
        version: 1,
        subject: run.subject,
        form: run.form,
        type: run.type || null,
        token: run.token,
        index: run.index,
        answers: cleanAnswers,
        began: run.began,
        deadline: run.deadline,
        fresh: Boolean(run.fresh),
      }));
    } catch {}
  }
  function saveRunDraftSoon() {
    clearTimeout(saveDraftTimer);
    saveDraftTimer = setTimeout(saveRunDraft, 250);
  }
  function restoreRunDraft() {
    if (!storage) return;
    try {
      const raw = storage.getItem(SESSION_DRAFT_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.version !== 1 || !Object.hasOwn(GUIDE, saved.subject)) { clearRunDraft(); return; }
      const isPractice = saved.form === 'practice';
      if (!isPractice && !MOCK_FORMS.includes(saved.form)) { clearRunDraft(); return; }
      if (isPractice && !GUIDE[saved.subject].types.some(t => t.id === saved.type)) { clearRunDraft(); return; }
      const now = Date.now();
      if (!isPractice && (!Number.isFinite(saved.deadline) || saved.deadline <= now)) { clearRunDraft(); return; }
      if (isPractice && (!Number.isFinite(saved.began) || now - saved.began > 86400000)) { clearRunDraft(); return; }
      const pool = BANK[saved.subject][saved.form];
      const items = isPractice ? pool.filter(item => item.type === saved.type) : pool;
      if (!items.length) { clearRunDraft(); return; }
      const index = Math.min(items.length - 1, Math.max(0, Number(saved.index) || 0));
      run = {
        subject: saved.subject,
        form: saved.form,
        type: saved.type,
        token: String(saved.token || ''),
        items,
        index,
        answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
        began: Number(saved.began) || now,
        deadline: Number(saved.deadline) || (now + MOCK_MINUTES[saved.subject] * 60000),
        finished: false,
        fresh: Boolean(saved.fresh),
        title: isPractice ? typeName(saved.subject, saved.type) : '模拟 ' + saved.form.toUpperCase() + ' 卷',
      };
      if (!isPractice) timer = setInterval(tick, 500);
    } catch { clearRunDraft(); }
  }

  function stopMic() {
    epoch++;
    clearInterval(recTicker);
    recTicker = null;
    const button=root.querySelector('[data-a2-act="record"]');
    if(button?.disabled)button.disabled=false;
    if(recording) {
      clearTimeout(recording.limit);
      if(recording.media.state!=='inactive') recording.media.stop();
      recording.stream.getTracks().forEach(track=>track.stop());
      recording=null;
    }
  }
  function pauseMedia() {
    stopMic();
    window.speechSynthesis?.cancel();
    root.querySelectorAll('audio').forEach(audio=>audio.pause());
  }
  function clear() {
    pauseMedia(); clearInterval(timer); clearRunDraft();
    for(const e of Object.values(run?.answers||{})) if(e.clip) URL.revokeObjectURL(e.clip);
    run=null;
  }
  function start(subject, form, type) {
    clear();
    if (form === 'mistakes') {
      const list = activeMistakes(ledger.read(), subject === 'all' ? null : subject);
      if (!list.length) return false;
      const items = list.map(m => ({ ...m.item, _subject: m.subject, _form: m.form }));
      const began = Date.now();
      run = {
        subject: subject === 'all' ? items[0]._subject : subject,
        scope: subject,
        form: 'mistakes',
        type: null,
        token: 'mistakes-' + began,
        items,
        index: 0,
        answers: {},
        began,
        deadline: began + 3600000,
        finished: false,
        fresh: false,
        title: subject === 'all' ? '全科错题重练' : `${GUIDE[subject].zh}错题重练`,
      };
      render();
      return true;
    }
    const practice=form==='practice';
    const pool=BANK[subject][form];
    const items=practice?pool.filter(item=>item.type===type):pool;
    const token=globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random();
    const began=Date.now();
    run={subject,form,type,token,items,index:0,answers:{},began,deadline:began+MOCK_MINUTES[subject]*60000,finished:false,
      fresh:!practice&&ledger.start(subject,form,token),title:practice?typeName(subject,type):'模拟 '+form.toUpperCase()+' 卷'};
    if(!practice) timer=setInterval(tick,500);
    saveRunDraft();
    render();
    return true;
  }
  function tick() {
    if(!run||run.finished||!mock())return false;
    const remaining=left();
    if(!remaining){finish(true);return true;}
    if(hooks.isVisible()&&by('a2Clock'))by('a2Clock').textContent=clock(remaining);
    return false;
  }
  function audio(item, response) {
    const audioSrc = `${new URL(`./a2-audio/${encodeURIComponent(item.id)}.mp3`, import.meta.url).pathname}?v=20261128g`;
    return `<div class="a2-listening"><div class="a2-audio-top"><span>听力材料 · 荷兰语录音</span>
      <div class="a2-speed-group" role="group" aria-label="语速切换">
        <button type="button" class="a2-speed-btn ${playbackRate===0.85?'active':''}" data-a2-speed="0.85" aria-pressed="${playbackRate===0.85}">0.85x 慢速</button>
        <button type="button" class="a2-speed-btn ${playbackRate===1?'active':''}" data-a2-speed="1" aria-pressed="${playbackRate===1}">1.0x 原速</button>
      </div></div>
      <div class="a2-audio-player">
        <button type="button" class="a2-play-btn" id="a2PlayToggle" aria-label="播放录音">${ICON_PLAY}</button>
        <button type="button" class="a2-replay-btn" id="a2ReplayBack" aria-label="后退 5 秒" title="后退 5 秒">${ICON_REPLAY}<span>5s</span></button>
        <div class="a2-audio-track">
          <input type="range" id="a2AudioSeek" min="0" max="100" value="0" step="0.5" aria-label="播放进度" />
          <div class="a2-audio-times"><span id="a2AudioCur">0:00</span><span id="a2AudioDur">--:--</span></div>
        </div>
      </div>
      <audio id="a2Audio" preload="metadata" aria-label="播放本题荷兰语录音" src="${audioSrc}" hidden></audio>
      <p class="a2-meta" id="a2AudioState" role="status">${response.heard?'✓ 已听完，可作答。':'先听完整段录音，再选择答案。'}</p>
      ${!mock()?`<details id="a2Transcript" ${response.transcript?'open':''}><summary>借助原文练习</summary><p lang="nl">${esc(item.text)}</p></details>`:''}</div>`;
  }
  function responseFields(item, response) {
    const subj = itemSubject(item);
    const letters = ['A', 'B', 'C', 'D'];
    if(item.options) {
      const allowed=subj!=='listen'||response.heard||response.transcript;
      const lockedCls = !allowed && !response.locked ? 'is-locked' : '';
      return `${!allowed && !response.locked ? '<p class="a2-lock-hint">听完录音或展开原文后，下方选项自动解锁</p>' : ''}<fieldset id="a2Choices" class="study-options ${lockedCls}" ${!allowed||response.locked?'disabled':''}><legend class="sr-only">选择一个荷语答案</legend>${item.options.map((option,i)=>{
        const isChecked = response.choice === i;
        let stateCls = '';
        if (!mock() && response.locked) {
          if (i === item.answer) stateCls = 'is-correct';
          else if (isChecked && i !== item.answer) stateCls = 'is-wrong';
        }
        return `<label class="study-option ${stateCls}"><input type="radio" name="a2Choice" value="${i}" ${isChecked?'checked':''}><b class="opt-letter" aria-hidden="true">${letters[i] || i + 1}</b>${nl(option)}</label>`;
      }).join('')}</fieldset>`;
    }
    if(subj==='write'){
      const aiHint = hooks.gradeWriting && !response.locked
        ? '<div class="a2-ai-hint-banner"><strong>✦ 支持 AI 批改</strong><span>提交作答后，可免费按 DUO A2 评分要点逐条批改语法并给出参考改写</span></div>'
        : '';
      return `${aiHint}${(item.fields||['你的荷语答复']).map((field,i)=>`<label class="a2-response" for="a2Field${i}"><span${item.fields?' lang="nl"':''}>${esc(field)}</span><textarea id="a2Field${i}" data-a2-field="${i}" rows="${item.fields?2:5}" lang="nl" maxlength="1800" placeholder="请用荷兰语作答…" ${response.locked?'readonly':''}>${esc(response.text?.[i]||'')}</textarea></label>`).join('')}`;
    }
    return `<div class="a2-speaking">
      <div class="a2-speak-controls">
        ${response.locked?'':`<button type="button" class="primary-btn a2-mic-btn" data-a2-act="record">${ICON_MIC}<span>录音并回听</span></button>`}
        <button type="button" class="outline-btn a2-tts-prompt-btn" data-a2-act="speak-prompt">${ICON_SPEAK}<span>听题目朗读</span></button>
      </div>
      <span id="a2RecordingStatus" role="status">录音仅在当前页面回放，也可以直接开口作答。</span>
      <audio id="a2MyClip" controls ${response.clip?`src="${esc(response.clip)}"`:'hidden'} aria-label="回听我的作答"></audio>
      <label class="a2-check"><input type="checkbox" id="a2Spoken" ${response.spoken?'checked':''} ${response.locked?'disabled':''}>我已用荷兰语口头作答</label></div>`;
  }
  function selfChecks(item, response) {
    return `<fieldset class="a2-rubric"><legend>对照要点自查</legend>${item.checks.map((check,i)=>`<label><input type="checkbox" data-a2-rubric="${i}" data-qid="${esc(item.id)}" ${response.checks?.[i]?'checked':''}>${esc(check)}</label>`).join('')}</fieldset>`;
  }
  function formatWrittenAnswer(item, response) {
    const parts = response?.text || [];
    if (item.fields) {
      return item.fields.map((f, idx) => `${f}: ${String(parts[idx] || '').trim()}`).filter(Boolean).join('\n');
    }
    return String(parts[0] || '').trim();
  }
  function aiGradeBlock(item, response) {
    if (itemSubject(item) !== 'write' || !hooks.gradeWriting) return '';
    const answer = formatWrittenAnswer(item, response);
    if (!answer) return '';
    if (response.aiGrade) return renderAiGradeCard(response.aiGrade, item.id, Boolean(hooks.onSharePoster));
    return `<div class="ai-grade-trigger"><button type="button" class="primary-btn" data-a2-act="ai-grade" data-qid="${esc(item.id)}" ${response.grading?'disabled':''}>${response.grading?'✦ AI 正在按 DUO A2 标准批改…':'✦ AI 按 DUO A2 要点批改'}</button>${response.aiError?`<span class="ai-grade-err">${esc(response.aiError)}</span>`:'<span class="a2-meta">检查 3 条得分要点、词序与语法，并给出 A2 水平改写</span>'}</div>`;
  }
  function mountQuestionNotes(item) {
    const slot = root.querySelector(`[data-a2-notes-slot="${CSS.escape(item.id)}"]`);
    if (!slot) return;
    mountCommentThread(slot, {
      targetType: 'a2_note',
      targetId: item.id,
      engagementType: 'a2_q',
      targetLabel: `A2 题目 ${item.id}`,
      emptyText: '还没有考友笔记，分享你的记忆口诀或踩坑提醒吧',
      placeholder: '写一句记忆口诀或解题心得…',
      submitLabel: '分享笔记',
      variant: 'compact',
      requireAuth: hooks.requireAuth,
      onReport: hooks.onReport,
      toast: hooks.toast,
      onCountChange: count => {
        const btn = root.querySelector(`[data-a2-act="toggle-notes"][data-qid="${CSS.escape(item.id)}"]`);
        if (btn) btn.innerHTML = `${ICON_CHAT}<span>考友笔记${count > 0 ? ` (${count})` : ''}</span>`;
      },
    });
  }
  function answerUtilityBar(item) {
    const noteCount = Number(getCachedEngagement('a2_q', item.id).comments || 0);
    const notesOpen = openNotes.has(item.id);
    return `<div class="a2-answer-tools">
      <button type="button" class="text-btn a2-notes-toggle ${notesOpen ? 'active' : ''}" data-a2-act="toggle-notes" data-qid="${esc(item.id)}" aria-expanded="${notesOpen}">${ICON_CHAT}<span>考友笔记${noteCount > 0 ? ` (${noteCount})` : ''}</span></button>
      <button type="button" class="text-btn a2-q-feedback" data-a2-act="q-feedback" data-qid="${esc(item.id)}">反馈题目问题</button>
    </div>
    ${notesOpen ? `<div class="a2-notes-slot" data-a2-notes-slot="${esc(item.id)}"></div>` : ''}`;
  }
  function explanation(item,response) {
    const subj = itemSubject(item);
    if(item.options) {
      const statHint = formatQuizStatHint(getCachedQuizStat('a2_q', item.id), {
        userChoice: response.choice,
        userCorrect: response.choice === item.answer && !response.transcript,
        noun: '考友',
      });
      return `<p><strong>参考答案</strong> ${nl(item.options[item.answer])}</p><p>${esc(item.why)}</p>
      ${statHint ? `<p class="a2-q-stat" id="a2QStat">${esc(statHint)}</p>` : '<p class="a2-q-stat" id="a2QStat" hidden></p>'}
      ${item.source?textLink(item.source,'核对这项社会知识'):''}
      ${answerUtilityBar(item)}`;
    }
    const buddyNudge = (subj === 'speak' || subj === 'write') && hooks.onOpenStudyBuddy
      ? `<div class="a2-buddy-nudge"><div><strong>找同月考友 15 分钟线上对练？</strong><span>模拟口语问答或互相看作文，比一个人刷更有动力</span></div><button type="button" class="outline-btn" data-a2-act="study-buddy" data-subj="${esc(subj)}">约 A2 备考搭子 →</button></div>`
      : '';
    return `${aiGradeBlock(item,response)}<p class="a2-model-head"><strong>参考表达</strong></p><p lang="nl" class="a2-model">${esc(item.model)}</p>${selfChecks(item,response)}${buddyNudge}${answerUtilityBar(item)}`;
  }
  function refreshControls() {
    if(!run||run.finished||!hooks.isVisible())return;
    const item=current(), r=entry(), subj=itemSubject(item);
    if(by('a2Advance'))by('a2Advance').disabled=!attempted(subj,item,r);
    const allowed = subj!=='listen'||r.heard||r.transcript;
    const choices = by('a2Choices');
    if(choices){
      choices.disabled=Boolean(r.locked)||!allowed;
      choices.classList.toggle('is-locked', !allowed && !r.locked);
    }
    const hint = root.querySelector('.a2-lock-hint');
    if (hint) hint.hidden = allowed || Boolean(r.locked);
  }
  function bindAudioPlayer(session, item, r) {
    const audioEl = by('a2Audio');
    const playBtn = by('a2PlayToggle');
    const replayBtn = by('a2ReplayBack');
    const seekEl = by('a2AudioSeek');
    const curEl = by('a2AudioCur');
    const durEl = by('a2AudioDur');
    if (!audioEl) return;
    audioEl.playbackRate = playbackRate;

    const syncPlayIcon = () => {
      if (!playBtn) return;
      const playing = !audioEl.paused && !audioEl.ended;
      playBtn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
      playBtn.setAttribute('aria-label', playing ? '暂停录音' : '播放录音');
      playBtn.classList.toggle('is-playing', playing);
    };
    const syncTime = () => {
      if (!audioEl.isConnected) return;
      if (curEl) curEl.textContent = clock(Math.floor(audioEl.currentTime || 0));
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        if (durEl) durEl.textContent = clock(Math.ceil(audioEl.duration));
        if (seekEl) seekEl.value = String((audioEl.currentTime / audioEl.duration) * 100);
      }
    };
    audioEl.addEventListener('loadedmetadata', syncTime);
    audioEl.addEventListener('timeupdate', syncTime);
    audioEl.addEventListener('play', syncPlayIcon);
    audioEl.addEventListener('pause', syncPlayIcon);
    audioEl.addEventListener('ended', () => {
      syncPlayIcon();
      if(run!==session||run.finished||current()!==item||!audioEl.isConnected||tick())return;
      r.heard=true;saveRunDraft();
      if(by('a2AudioState'))by('a2AudioState').textContent='✓ 已听完，可作答。';
      refreshControls();
    });
    audioEl.addEventListener('error', () => {
      if(!audioEl.isConnected)return;
      if(by('a2AudioState'))by('a2AudioState').textContent=mock()?'录音暂时无法播放，可重试或跳过。':'录音暂时无法播放，可重试或展开原文练习。';
    });
    playBtn?.addEventListener('click', () => {
      if (audioEl.paused) audioEl.play().catch(() => {});
      else audioEl.pause();
    });
    replayBtn?.addEventListener('click', () => {
      audioEl.currentTime = Math.max(0, (audioEl.currentTime || 0) - 5);
      syncTime();
      if (audioEl.paused) audioEl.play().catch(() => {});
    });
    seekEl?.addEventListener('input', () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = (Number(seekEl.value) / 100) * audioEl.duration;
        syncTime();
      }
    });
    by('a2Transcript')?.addEventListener('toggle', event => {
      if(event.target.open&&!run?.finished&&run===session&&current()===item&&event.target.isConnected){r.transcript=true;saveRunDraft();refreshControls();}
    });
  }
  function render(message='', scrollToAnswer = false) {
    if(!run)return;
    if(run.finished){renderResult();return;}
    if(tick())return;
    pauseMedia();
    const item=current(),r=entry(),last=run.index===run.items.length-1,subj=itemSubject(item);
    const prompt=subj==='listen'?audio(item,r):`<div class="a2-passage" lang="nl">${esc(item.text)}</div>`;
    const btn=mock()?(last?'交卷并看解析':'下一题'):(r.locked?(last?'查看本轮结果':'下一题'):'核对本题');
    const source=mock()?(run.fresh?'初见卷':'复做卷'):(isMistakes()?'错题重练':'专项练习');
    const headSubject = isMistakes() && run.scope === 'all' ? `${GUIDE[subj].zh} · 错题本` : `${GUIDE[subj].zh} · ${run.title}`;
    const pct = Math.round(((run.index + 1) / run.items.length) * 100);
    const isCorrect = item.options && r.choice === item.answer && !r.transcript;
    const answerTone = !item.options ? '' : (isCorrect ? 'is-ok' : 'is-miss');
    root.innerHTML=`<div class="a2-content a2-task">
      <div class="a2-focus-bar a2-session-head">
        <button type="button" class="text-btn a2-focus-back" data-a2-act="leave">← 退出</button>
        <span class="a2-focus-title">${esc(headSubject)}</span>
        ${mock()?`<strong id="a2Clock" class="a2-focus-clock" aria-label="剩余时间">${clock(left())}</strong>`:`<span class="a2-focus-count">${run.index+1} / ${run.items.length}</span>`}
      </div>
      <div class="a2-focus-meter" role="progressbar" aria-label="本轮进度" aria-valuenow="${run.index+1}" aria-valuemin="1" aria-valuemax="${run.items.length}"><b style="width:${pct}%"></b></div>
      <p class="a2-meta a2-q-subline">第 ${run.index+1} / ${run.items.length} 题 · ${esc(typeName(subj,item.type))} · ${source}</p>
      ${prompt}
      <h2 lang="nl">${esc(item.prompt)}</h2>${responseFields(item,r)}
      ${!mock()&&r.locked?`<div class="a2-answer ${answerTone}" id="a2AnswerBox">${item.options?'<h3>'+(r.transcript?'已借助原文练习（保留在错题本）':r.choice===item.answer?(isMistakes()?'✓ 答对了，已移出错题本':'✓ 答对了'):'✗ 答错了 · 已记入错题本')+'</h3>':''}${explanation(item,r)}</div>`:''}
      <div class="a2-actions">${mock()&&run.index?act('prev','上一题'):''}<button class="primary-btn" type="button" id="a2Advance" data-a2-act="next">${btn}</button>
      ${!r.locked?act('skip',last?'跳过并交卷':'跳过本题','text-btn'):''}</div>
      <p id="a2TaskNotice" class="a2-meta" role="status">${esc(message)}</p>
      <div class="a2-taskfoot">${!mock()?act('end-practice',isMistakes()?'提前结束复习':'提前结算本轮','text-btn'):act('submit-now','提前交卷','text-btn')}</div></div>`;
    if(subj==='listen') bindAudioPlayer(run, item, r);
    refreshControls();
    if (!mock() && r.locked) {
      if (openNotes.has(item.id)) mountQuestionNotes(item);
      fetchEngagementBatch('a2_q', [item.id]).then(() => {
        const count = Number(getCachedEngagement('a2_q', item.id).comments || 0);
        const btn = root.querySelector(`[data-a2-act="toggle-notes"][data-qid="${CSS.escape(item.id)}"]`);
        if (btn && count > 0) btn.innerHTML = `${ICON_CHAT}<span>考友笔记 (${count})</span>`;
      });
    }
    if (scrollToAnswer) {
      by('a2AnswerBox')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
  function changeItem(index) {pauseMedia();run.index=index;saveRunDraft();render();window.scrollTo({top:0,behavior:'auto'});}
  function advance(skip=false) {
    if(!run||run.finished||tick())return;
    const item=current(),r=entry(),subj=itemSubject(item);
    if(!skip&&!attempted(subj,item,r))return;
    if(!skip&&!mock()&&!r.locked){
      r.locked=true;
      if (!productive(subj)) {
        ledger.recordMistakes([item], { [item.id]: r });
        hooks.onLedgerChange?.();
      }
      saveRunDraft();
      render('', true);
      if (item.options) {
        const ok = r.choice === item.answer && !r.transcript;
        recordQuizStat('a2_q', item.id, ok, r.choice).then(stat => {
          const text = formatQuizStatHint(stat, { userChoice: r.choice, userCorrect: ok, noun: '考友' });
          const el = by('a2QStat');
          if (el && text) { el.textContent = text; el.hidden = false; }
        });
      }
      return;
    }
    if(run.index+1<run.items.length)changeItem(run.index+1);
    else finish(false);
  }
  function finish(expired) {
    if(!run||run.finished)return;
    pauseMedia();clearInterval(timer);clearRunDraft();run.finished=true;run.expired=expired;
    if (isMistakes()) {
      let attemptedCount = 0, correctCount = 0;
      const byType = {};
      for (const item of run.items) {
        const subj = itemSubject(item);
        const r = run.answers[item.id] || {};
        const key = `${GUIDE[subj].zh} · ${typeName(subj, item.type)}`;
        const g = byType[key] ||= { total: 0, attempted: 0, correct: 0 };
        g.total++;
        if (!attempted(subj, item, r)) continue;
        attemptedCount++; g.attempted++;
        if (r.choice === item.answer && !r.transcript) { correctCount++; g.correct++; }
      }
      run.stats = { total: run.items.length, attempted: attemptedCount, correct: correctCount, byType };
      ledger.recordMistakes(run.items, run.answers);
    } else {
      run.stats=summarize(run.subject,run.items,run.answers);
      if(mock())ledger.finish(run.subject,run.form,run.token,run.stats);
      else if(run.type)ledger.recordDrill(run.subject,run.type,run.stats);
      if(!productive(run.subject))ledger.recordMistakes(run.items,run.answers);
    }
    hooks.onFinish?.(run);
    if(hooks.isVisible())renderResult();
  }
  function resultItem(item,i) {
    const subj=itemSubject(item), r=run.answers[item.id]||{}, output=productive(subj), ok=attempted(subj,item,r);
    let status=ok?'已作答':'未作答';
    if(!output&&ok)status=r.transcript?'借助原文':r.choice===item.answer?'✓ 答对':'✗ 答错';
    const mine=output?(subj==='write'?(r.text||[]).map((v,n)=>(item.fields?item.fields[n]+' · ':'')+v).join('\n'):''):item.options[r.choice];
    return `<details class="a2-review" ${(output&&i===0)||r.aiGrade?'open':''}><summary>${i+1}. ${isMistakes()?esc(GUIDE[subj].zh)+' · ':''}${esc(typeName(subj,item.type))} · ${status}</summary>
      <p lang="nl">${esc(item.text)}</p><p lang="nl"><strong>${esc(item.prompt)}</strong></p>
      ${mine?`<p>你的作答</p><p class="a2-model" lang="nl">${esc(mine)}</p>`:''}
      ${r.clip?`<audio controls src="${esc(r.clip)}" aria-label="回听第 ${i+1} 题"></audio>`:''}${explanation(item,r)}</details>`;
  }
  function resultActions(data, weakest) {
    const {subject,stats}=run, output=productive(subject), zh=GUIDE[subject].zh;
    if (isMistakes()) {
      const remaining = activeMistakes(data, run.scope === 'all' ? null : run.scope).length;
      return remaining
        ? `<button class="primary-btn" type="button" data-a2-act="retry-mistakes">继续攻克剩余 ${remaining} 道错题 →</button>${act('leave','返回备考主页')}`
        : `${act('leave','✓ 错题已清空 · 返回备考主页','primary-btn')}`;
    }
    if(!mock()) {
      const nextUnpracticed=GUIDE[subject].types.find(t=>t.id!==run.type&&!data.drills?.[subject+'/'+t.id]);
      const missed=!output&&stats.correct<stats.total;
      if(missed) {
        return `<button class="primary-btn" type="button" data-a2-act="practice-type" data-type="${esc(run.type)}">再练一次「${esc(run.title)}」</button>${nextUnpracticed?`<button class="outline-btn" type="button" data-a2-act="practice-type" data-type="${esc(nextUnpracticed.id)}">下一题型：${esc(nextUnpracticed.label)} →</button>${act('leave','返回'+zh+'备考','text-btn')}`:act('leave','返回'+zh+'备考')}`;
      }
      if(nextUnpracticed) {
        return `<button class="primary-btn" type="button" data-a2-act="practice-type" data-type="${esc(nextUnpracticed.id)}">继续练：${esc(nextUnpracticed.label)} →</button>${act('leave','返回'+zh+'备考')}`;
      }
      const nextForm=MOCK_FORMS.find(f=>!data.forms[subject+'/'+f]?.first);
      if(nextForm) {
        return `<button class="primary-btn" type="button" data-a2-act="start-mock" data-form="${nextForm}">专项已全通 · 开始 ${nextForm.toUpperCase()} 卷限时自测 →</button>${act('leave','返回'+zh+'备考')}`;
      }
      return `${act('leave','返回'+zh+'备考','primary-btn')}${act('subject','查看 DUO 官方样卷')}`;
    }
    const otherForm=MOCK_FORMS.find(f=>f!==run.form&&!data.forms[subject+'/'+f]?.first), otherDone=!otherForm;
    if(weakest) {
      return `<button class="primary-btn" type="button" data-a2-act="practice-type" data-type="${esc(weakest)}">补强薄弱题型：${esc(typeName(subject,weakest))} →</button>${!otherDone?`<button class="outline-btn" type="button" data-a2-act="start-mock" data-form="${otherForm}">挑战 ${otherForm.toUpperCase()} 卷</button>`:act('subject','查看 DUO 官方样卷')}${act('leave','返回'+zh+'备考','text-btn')}`;
    }
    if(!otherDone) {
      return `<button class="primary-btn" type="button" data-a2-act="start-mock" data-form="${otherForm}">挑战 ${otherForm.toUpperCase()} 卷确认稳定度 →</button>${act('subject','查看 DUO 官方样卷')}${act('leave','返回'+zh+'备考','text-btn')}`;
    }
    return `${act('subject','前往 DUO 官方整套样卷 →','primary-btn')}${act('leave','返回'+zh+'备考')}`;
  }
  function renderResult() {
    const {subject,stats}=run,output=!isMistakes()&&productive(subject),data=ledger.read(),signal=readiness(subject,data);
    const groups=Object.entries(stats.byType);
    const weakest=isMistakes()?null:groups.filter(([,g])=>(output?g.attempted:g.correct)<g.total).sort(([,a],[,b])=>(output?a.attempted:a.correct)/a.total-(output?b.attempted:b.correct)/b.total)[0]?.[0];
    const split=groups.map(([key,g])=>`<li><span>${esc(isMistakes()?key:typeName(subject,key))}</span><strong>${output?g.attempted:g.correct} / ${g.total} ${output?'已作答':'独立答对'}${g.attempted<g.total?' · '+(g.total-g.attempted)+' 未答':''}</strong></li>`).join('');
    root.innerHTML=`<div class="a2-content a2-task">
      <div class="a2-focus-bar"><button type="button" class="text-btn a2-focus-back" data-a2-act="leave">← 返回科目页</button><span class="a2-focus-title">${isMistakes()?'错题重练':GUIDE[subject].zh} · 结果</span></div>
      <p class="a2-meta">${isMistakes()?'统一错题本':GUIDE[subject].zh} · ${esc(run.title)}${mock()?' · '+(run.fresh?'首次作答':'复做') : ''}${run.expired?' · 时间已到':''}</p>
      <h2>${output?'完成 '+stats.attempted+' / '+stats.total+' 项表达任务':(isMistakes()?`本轮独立答对 ${stats.correct} / ${stats.total} 道错题`:'独立答对 '+stats.correct+' / '+stats.total+' 题')}</h2>
      <p>${output?'可点每题下方「✦ AI 按 DUO A2 要点批改」获取语法与要点反馈，也可对照范文自查。':(isMistakes()?'独立答对的题目已自动移出错题本；仍答错或借助原文的题目会继续保留。':(stats.total===stats.attempted?'全部题目已作答；答错的题目已自动收入错题本。':(stats.total-stats.attempted)+' 题未作答。')+'展开题目可查看答案依据。')}</p>
      <ul class="a2-breakdown">${split}</ul>
      ${mock()?`<div class="a2-assess-note"><h3>${esc(signal.title)}</h3><p>${esc(signal.detail)}</p>${!run.fresh?'<p>本次为复做，备考建议保留初见卷表现。</p>':''}</div>`:''}
      <div class="a2-actions">${resultActions(data,weakest)}${hooks.onSharePoster?`<button class="outline-btn" type="button" data-a2-act="share-result">生成备考战报图</button>`:''}</div>
      <h3 class="a2-review-title">逐题解析</h3>${run.items.map(resultItem).join('')}</div>`;
  }
  async function runAiGrade(qid) {
    if (!run || !hooks.gradeWriting) return;
    const item = run.items.find(q => q.id === qid);
    if (!item) return;
    const r = run.answers[item.id] ||= {};
    const answer = formatWrittenAnswer(item, r);
    if (!answer) return;
    const captured = run;
    r.grading = true;
    r.aiError = '';
    if (run.finished) renderResult(); else render();
    try {
      const grade = await hooks.gradeWriting({
        context: item.text,
        prompt: item.prompt,
        checks: item.checks || [],
        model: item.model || '',
        answer,
      });
      if (run !== captured) return;
      if (grade) {
        r.aiGrade = grade;
        r.aiError = '';
        saveRunDraft();
      }
    } catch (error) {
      if (run !== captured) return;
      r.aiError = error?.message || 'AI 批改暂时不可用，可先对照范文自查';
    } finally {
      if (run === captured) {
        r.grading = false;
        if (hooks.isVisible()) {
          if (run.finished) renderResult(); else render('', true);
        }
      }
    }
  }
  function speakPrompt() {
    const item = current();
    if (!item) return;
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find(v => /^nl(?:[-_]|$)/i.test(v.lang));
    if (!synth || !window.SpeechSynthesisUtterance || !voice) {
      if (by('a2RecordingStatus')) by('a2RecordingStatus').textContent = '当前设备未检测到荷兰语语音包，可直接看文字题目作答。';
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(`${item.text} ${item.prompt}`);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    synth.speak(u);
  }
  async function record() {
    const button=root.querySelector('[data-a2-act="record"]');
    if(recording){stopMic();return;}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){by('a2RecordingStatus').textContent='设备不支持录音。可直接开口，完成后勾选已作答。';return;}
    const captured=run, item=current(), r=entry(), token=++epoch;
    button.disabled=true;
    let input;
    try {
      input=await navigator.mediaDevices.getUserMedia({audio:true});
      if(token!==epoch || run!==captured || run.finished || current()!==item || !button.isConnected){
        input.getTracks().forEach(track=>track.stop());return;
      }
      const chunks=[],media=new MediaRecorder(input);
      const slot={media,stream:input,limit:null};
      media.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      media.onstop=()=>{
        clearTimeout(slot.limit);clearInterval(recTicker);recTicker=null;
        input.getTracks().forEach(track=>track.stop());
        if(recording===slot)recording=null;
        if(run===captured&&chunks.length) {
          if(r.clip)URL.revokeObjectURL(r.clip);
          r.clip=URL.createObjectURL(new Blob(chunks,{type:media.mimeType}));
          if(!run.finished)r.spoken=true;
          if(button.isConnected){
            const audio=by('a2MyClip'); audio.src=r.clip;audio.hidden=false;
            by('a2Spoken').checked=r.spoken;by('a2RecordingStatus').textContent='✓ 录音完成，可点击下方回听。';refreshControls();
          }
        }
        if(button.isConnected){button.disabled=false;button.classList.remove('is-recording');button.innerHTML=`${ICON_MIC}<span>重新录音</span>`;}
      };
      const startedAt = Date.now();
      media.start();recording=slot;slot.limit=setTimeout(stopMic,90000);
      button.disabled=false;button.classList.add('is-recording');button.innerHTML=`${ICON_STOP}<span>停止录音</span>`;
      by('a2RecordingStatus').textContent='● 正在录音 0:00 / 1:30…';
      recTicker = setInterval(() => {
        if (!by('a2RecordingStatus')) return;
        const sec = Math.floor((Date.now() - startedAt) / 1000);
        by('a2RecordingStatus').textContent = `● 正在录音 ${clock(sec)} / 1:30…`;
      }, 500);
    } catch {
      input?.getTracks().forEach(track=>track.stop());
      if(token===epoch&&button.isConnected){button.disabled=false;by('a2RecordingStatus').textContent='未能使用麦克风。可直接开口作答并勾选完成。';}
    }
  }
  root.addEventListener('input',event=>{
    if(!run||run.finished||tick())return;
    const field=event.target.dataset.a2Field;
    if(field!==undefined&&!entry().locked){
      const r=entry();r.text||=[];r.text[Number(field)]=event.target.value;delete r.aiGrade;saveRunDraftSoon();refreshControls();
    }
  });
  root.addEventListener('change',event=>{
    if(!run)return;
    const input=event.target;
    if(input.dataset.a2Rubric!==undefined){
      const id=input.dataset.qid,r=run.answers[id]||={};
      r.checks||=[];r.checks[Number(input.dataset.a2Rubric)]=input.checked;saveRunDraft();return;
    }
    if(run.finished||tick())return;
    const r=entry();if(r.locked)return;
    if(input.name==='a2Choice')r.choice=Number(input.value);
    if(input.id==='a2Spoken')r.spoken=input.checked;
    saveRunDraft();
    refreshControls();
  });
  root.addEventListener('click',event=>{
    const speedBtn = event.target.closest('[data-a2-speed]');
    if (speedBtn && run && !run.finished) {
      playbackRate = Number(speedBtn.dataset.a2Speed) === 0.85 ? 0.85 : 1;
      const audioEl = by('a2Audio');
      if (audioEl) audioEl.playbackRate = playbackRate;
      root.querySelectorAll('[data-a2-speed]').forEach(btn => {
        const active = Number(btn.dataset.a2Speed) === playbackRate;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      return;
    }
    const b=event.target.closest('button[data-a2-act]');
    if(!b||b.disabled||!run)return;
    const a=b.dataset.a2Act;
    if(!run.finished&&tick())return;
    if(a==='ai-grade'){runAiGrade(b.dataset.qid);return;}
    if(a==='speak-prompt'){speakPrompt();return;}
    if(a==='toggle-notes'){
      const qid = b.dataset.qid;
      if (!qid) return;
      if (openNotes.has(qid)) openNotes.delete(qid);
      else openNotes.add(qid);
      render();
      if (openNotes.has(qid)) {
        root.querySelector(`[data-a2-notes-slot="${CSS.escape(qid)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }
    if(a==='q-feedback'){
      const item = run.items.find(q => q.id === b.dataset.qid) || current();
      hooks.onFeedbackQuestion?.({
        id: item?.id || b.dataset.qid || '',
        prompt: item?.prompt || '',
        subject: GUIDE[itemSubject(item)]?.zh || run.subject,
      });
      return;
    }
    if(a==='study-buddy'){
      hooks.onOpenStudyBuddy?.(b.dataset.subj || run.subject);
      return;
    }
    if(a==='share-ai-grade'&&hooks.onSharePoster){
      const item=run.items.find(q=>q.id===b.dataset.qid);
      const grade=item&&run.answers[item.id]?.aiGrade;
      if(grade){
        const meta=VERDICT_META[grade.verdict]||VERDICT_META.almost;
        const metCount=(grade.checks||[]).filter(c=>c.met).length;
        hooks.onSharePoster({
          badge:'荷包 · 荷兰语 A2 写作 AI 批改',
          title:`DUO A2 写作 · ${typeName('write',item.type)}`,
          subtitle:grade.summary,
          stat:`${meta.label} · 得分要点命中 ${metCount}/${(grade.checks||[]).length}`,
          highlights:(grade.checks||[]).map(c=>`${c.met?'✓':'✗'} ${c.check}`),
          footerHint:'免费练 DUO A2 五科模拟卷、写作 AI 批改与每日荷语新闻',
          targetPath:'/dutch-a2?view=a2&from=study_card',
          fileName:'荷包-A2写作AI批改打卡.jpg',
          shareCopy:`荷兰语 A2 写作（${typeName('write',item.type)}）AI 批改：${meta.label}（命中 ${metCount}/${(grade.checks||[]).length} 条）\nhttps://hebaogj.xyz/dutch-a2?view=a2&from=study_card`,
        });
      }
      return;
    }
    if(a==='share-result'&&run.finished&&hooks.onSharePoster){
      const {subject,stats}=run, output=!isMistakes()&&productive(subject), zh=GUIDE[subject].zh;
      const statLine=output?`完成 ${stats.attempted} / ${stats.total} 项表达任务`:`独立答对 ${stats.correct} / ${stats.total} 题`;
      const rows=Object.entries(stats.byType).slice(0,4).map(([k,g])=>`${isMistakes()?k:typeName(subject,k)}：${output?g.attempted:g.correct}/${g.total}`);
      hooks.onSharePoster({
        badge:'荷包 · 荷兰语 A2 备考战报',
        title:`${isMistakes()?'统一错题本':zh} · ${run.title}`,
        subtitle:'DUO Inburgering A2 自测打卡 · 坚持每天进步一点点',
        stat:statLine,
        highlights:rows,
        footerHint:'免费刷 DUO A2 五科专项、模拟卷与每日荷语新闻',
        targetPath:'/dutch-a2?view=a2&from=study_card',
        fileName:`荷包-A2备考战报-${subject}.jpg`,
        shareCopy:`荷兰语 A2 备考打卡：${isMistakes()?'错题本重练':`${zh} ${run.title}`} — ${statLine}\nhttps://hebaogj.xyz/dutch-a2?view=a2&from=study_card`,
      });
      return;
    }
    if(a==='record')record();
    if(a==='prev'&&run.index>0)changeItem(run.index-1);
    if(a==='next')advance();
    if(a==='skip')advance(true);
    if(a==='end-practice'||a==='submit-confirm')finish(false);
    if(a==='submit-now'){
      const foot = root.querySelector('.a2-taskfoot');
      if (foot) foot.innerHTML = `<span class="a2-meta">确认提前交卷并查看解析？</span><div class="a2-confirm-pair">${act('submit-cancel','继续作答','text-btn')}${act('submit-confirm','确认交卷','primary-btn')}</div>`;
      return;
    }
    if(a==='submit-cancel'){
      const foot = root.querySelector('.a2-taskfoot');
      if (foot) foot.innerHTML = act('submit-now','提前交卷','text-btn');
      return;
    }
    if(a==='leave'||a==='subject'){const subj=run.subject;if(isMistakes()&&!run.finished)clear();else{pauseMedia();saveRunDraft();}hooks.subjectHome(subj,a==='subject');}
    if(a==='practice-type'&&run.finished)hooks.drill(run.subject,b.dataset.type);
    if(a==='start-mock'&&run.finished)hooks.mock(run.subject,b.dataset.form);
    if(a==='retry-mistakes'&&run.finished)hooks.mistakes?.(run.scope||'all');
  });
  restoreRunDraft();
  return {current:()=>run,start,render,pauseMedia,clear};
}
