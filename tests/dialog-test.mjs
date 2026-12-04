import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
  DIALOG_CATEGORIES,
  PERSONAS,
  SCENARIOS,
  getScenarioById,
  buildRoleplayPrompt,
  sanitizeRoleplayTurn,
} from '../delft/dutch-scenarios.js';
import {
  DIALOG_KEY,
  freshDialogStore,
  loadDialogStore,
  saveDialogStore,
  addPocketPhrase,
  recordWeakSpot,
  recordScenarioDone,
  topWeakSpots,
  dialogStats,
} from '../delft/dutch-dialog.js';
import { pageFromLocation } from '../delft/site-config.js';
import { resolveShareMeta } from '../api/share-page.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

test('all ten Dutch roleplay scenarios have valid personas, goals, openings, initial hints, and comic art + hotspots', () => {
  assert.equal(SCENARIOS.length, 10);
  const validCats = new Set(DIALOG_CATEGORIES.filter(c => c.id !== 'all').map(c => c.id));
  const ids = new Set();
  for (const s of SCENARIOS) {
    assert.ok(!ids.has(s.id), `duplicate scenario id ${s.id}`);
    ids.add(s.id);
    assert.ok(validCats.has(s.category), `invalid category for ${s.id}`);
    assert.ok(s.goals.length >= 3, `scenario ${s.id} should have at least 3 goals`);
    for (const pid of Object.keys(PERSONAS)) {
      const op = s.openings[pid];
      assert.ok(op?.nl && op?.spokenNl && op?.zh, `missing opening for ${s.id}/${pid}`);
    }
    assert.ok(s.initialHints.length >= 2, `scenario ${s.id} should have >=2 initial hint branches`);
    for (const h of s.initialHints) {
      assert.ok(h.intent && h.starter && h.keywords.length >= 1);
    }
    assert.ok(s.comic?.image?.startsWith('/delft/comic-scenes/'), `missing comic image path for ${s.id}`);
    const absImg = path.join(process.cwd(), s.comic.image.slice(1));
    assert.ok(fs.existsSync(absImg), `comic webp asset missing on disk: ${absImg}`);
    assert.ok(Array.isArray(s.comic.hotspots) && s.comic.hotspots.length >= 3, `expected >=3 hotspots for ${s.id}`);
    for (const sp of s.comic.hotspots) {
      assert.ok(sp.x >= 5 && sp.x <= 95 && sp.y >= 5 && sp.y <= 95 && sp.nl && sp.zh);
    }
  }
});

test('buildRoleplayPrompt embeds scenario goals, persona rules, and learner weak spots', () => {
  const sc = getScenarioById('huisarts_appt');
  const prompt = buildRoleplayPrompt({
    scenario: sc,
    personaId: 'tough',
    level: 'a1',
    history: [{ role: 'npc', text: sc.openings.tough.nl }],
    userMessage: 'Ik wil afspraak maken, 我咳嗽三天了',
    completedGoals: ['symptom'],
    weakSpots: ['V2 语序', '时间表达'],
  });
  assert.match(prompt, /硬核挑战/);
  assert.match(prompt, /\[已完成\] 说明症状/);
  assert.match(prompt, /\[未完成\] 回答核验信息/);
  assert.match(prompt, /V2 语序/);
  assert.match(prompt, /克制纠错/);
  assert.match(prompt, /中荷混说救场/);
  assert.match(prompt, /npcMood/);
  assert.match(prompt, /comicSfx/);
});

test('sanitizeRoleplayTurn filters invalid goals/tags/moods and respects restrained coaching', () => {
  const sc = getScenarioById('ah_kassa');
  const turn1 = sanitizeRoleplayTurn({
    understoodUserNl: 'Nee, ik heb geen Bonuskaart.',
    wasMixedChinese: true,
    npcReply: {
      nl: 'Geen probleem! Het is elf euro vijftig. Wilt u pinnen?',
      spokenNl: 'Geeft niks! Elf vijftig. Pinnen?',
      zh: '没关系！一共 11.5 欧，刷卡吗？',
    },
    npcMood: 'invalid_mood',
    comicSfx: 'BEEP!',
    newlyCompletedGoalIds: ['bonus', 'injected_fake_goal'],
    allGoalsDone: false,
    coaching: {
      needed: true,
      severity: 'none',
      original: 'niet Bonuskaart',
      better: 'geen Bonuskaart',
      reasonZh: 'should be suppressed when severity is none',
      weakSpotTag: 'arbitrary_tag',
    },
    nativeUpgrade: { nl: 'Nee hoor, geen Bonuskaart!', noteZh: '加 hoor 语气更柔和' },
    nextHints: [
      { intent: '确认刷卡', starter: 'Ja, ik wil graag pinnen.', keywords: [{ nl: 'pinnen', zh: '刷卡', phon: '皮嫩' }] },
    ],
  }, sc, []);

  assert.deepEqual(turn1.completedGoalIds, ['bonus']);
  assert.equal(turn1.allGoalsDone, false);
  assert.equal(turn1.npcMood, 'friendly');
  assert.equal(turn1.comicSfx, 'BEEP!');
  assert.equal(turn1.coaching.needed, false);
  assert.equal(turn1.coaching.better, '');
  assert.equal(turn1.nativeUpgrade.nl, 'Nee hoor, geen Bonuskaart!');
  assert.equal(turn1.nextHints.length, 1);

  const turn2 = sanitizeRoleplayTurn({
    npcReply: { nl: 'Fijne dag nog!', spokenNl: 'Fijne dag hè!', zh: '祝你今天愉快！' },
    npcMood: 'happy',
    comicSfx: 'TOP!',
    newlyCompletedGoalIds: ['pay', 'receipt'],
    allGoalsDone: true,
    coaching: {
      needed: true,
      severity: 'fix',
      original: 'Morgen ik ga',
      better: 'Morgen ga ik',
      reasonZh: '时间放句首时动词在第二位',
      weakSpotTag: 'V2 语序',
    },
    closingSummary: {
      headlineZh: '太顺了！收银台三连问一次过！',
      takeaways: [{ nl: 'Nee hoor, bonnetje hoeft niet!', zh: '不用了，不需要小票！' }],
    },
  }, sc, ['bonus']);

  assert.equal(turn2.allGoalsDone, true);
  assert.equal(turn2.npcMood, 'happy');
  assert.equal(turn2.comicSfx, 'TOP!');
  assert.equal(turn2.coaching.needed, true);
  assert.equal(turn2.coaching.weakSpotTag, 'V2 语序');
  assert.deepEqual(turn2.nextHints, []);
  assert.equal(turn2.closingSummary.takeaways.length, 1);
});

test('dialog local store persists completions, deduplicates pocket phrases, tracks weak spots, and tolerates corrupt storage', () => {
  const storage = memoryStorage();
  const store = freshDialogStore();
  assert.equal(addPocketPhrase(store, { nl: 'Nee hoor, hoeft niet!', zh: '不用了谢谢', scenarioTitle: 'AH 收银台' }), true);
  assert.equal(addPocketPhrase(store, { nl: 'nee hoor, hoeft niet!', zh: '重复句', scenarioTitle: 'AH 收银台' }), false);
  recordWeakSpot(store, 'V2 语序');
  recordWeakSpot(store, 'V2 语序');
  recordWeakSpot(store, 'niet/geen 否定');
  recordScenarioDone(store, 'ah_kassa', 'tough');
  recordScenarioDone(store, 'nonexistent_id', 'friendly');
  store.lastScenarioId = 'cafe_order';
  store.lastPersonaId = 'normal';
  assert.equal(saveDialogStore(storage, store), true);

  const loaded = loadDialogStore(storage);
  assert.equal(loaded.lastScenarioId, 'cafe_order');
  assert.equal(loaded.lastPersonaId, 'normal');
  assert.equal(loaded.pocket.length, 1);
  assert.deepEqual(topWeakSpots(loaded, 2), [
    { tag: 'V2 语序', count: 2 },
    { tag: 'niet/geen 否定', count: 1 },
  ]);
  assert.equal(dialogStats(loaded).doneCount, 1);
  assert.equal(dialogStats(loaded).toughCount, 1);

  storage.setItem(DIALOG_KEY, JSON.stringify({ lastScenarioId: 'invalid', lastPersonaId: 'evil' }));
  const sanitized = loadDialogStore(storage);
  assert.equal(sanitized.lastScenarioId, 'ah_kassa');
  assert.equal(sanitized.lastPersonaId, 'friendly');

  storage.setItem(DIALOG_KEY, '{broken json');
  const recovered = loadDialogStore(storage);
  assert.equal(recovered.level, 'a1');
  assert.equal(recovered.lastScenarioId, 'ah_kassa');
  assert.deepEqual(recovered.pocket, []);
});

test('/speak route maps to dutch channel and resolves dedicated Open Graph metadata', async () => {
  assert.equal(pageFromLocation({ pathname: '/speak' }), 'dutch');
  assert.equal(pageFromLocation({ pathname: '/speak/' }), 'dutch');
  const meta = await resolveShareMeta({ pathname: '/speak', origin: 'https://hebaogj.xyz' });
  assert.match(meta.title, /情景模拟对话/);
  assert.equal(meta.url, 'https://hebaogj.xyz/speak');
});
