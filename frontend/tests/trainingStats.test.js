import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesSearch, methodColors } from '../src/data/catalog.js';
import { importSeries, plannedExercises } from '../src/data/workoutFormat.js';
import {
  adjustValue, analyzeHistory, bucket, compareSets, dayKey, exerciseSeriesIndex, groupWork,
  lastExerciseSession, lastMatchingSession, liveProgression, periodBounds, progression, suggestedRest, trainingDay,
} from '../src/data/trainingStats.js';

const set = (rep, load, effort = null) => ({ rep, load, effort });
const exercise = (name, sets, groups = ['Peitoral', 'Tríceps']) => ({ name, sets, groups });
const workout = (id, date, workoutName, exercises, athlete = 'Ana') => ({ id, date, workoutName, athlete, exercises });

test('the live reference requires athlete, name and exercise, unlike the dashboard', () => {
  const history = [
    workout(5, '15/12/2026', 'Push A', [exercise('Supino com barra', [set(20, 99)])], 'Bruno'),
    workout(4, '14/12/2026', 'Full Body B', [exercise('Supino com barra', [set(10, 30)])]),
    workout(3, '13/12/2026', 'Push A', [exercise('Supino com halteres', [set(10, 15)])]),
    workout(1, '11/12/2026', ' Push  A ', [exercise('Supino com barra', [set(10, 20)])]),
  ];
  const form = { date: '2026-12-16', athlete: 'ana', workoutName: 'Push a' };
  const reference = lastMatchingSession(history, form, undefined, 'Supino com barra');
  assert.equal(reference.workout.id, 1);
  assert.equal(reference.sets[1], undefined);
  const newForm = { ...form, workoutName: 'Minha ficha nova' };
  assert.equal(lastMatchingSession(history, newForm, undefined, 'Supino com barra'), null);
  assert.equal(lastExerciseSession(history, newForm, undefined, 'Supino com barra').workout.id, 4);
  assert.equal(lastMatchingSession(history, { ...form, date: '2026-12-11' }, 1, 'Supino com barra'), null);
  const bounds = periodBounds({ end: form.date, days: 7 });
  const report = analyzeHistory(history, bounds, { athlete: 'Ana', exercise: 'Supino com barra', group: 'Peitoral' }, new Map());
  assert.deepEqual(report.summary, { sessions: 2, sets: 2, reps: 20, volume: 500, average: 250 });
  assert.match(liveProgression(history, form, undefined, 'Supino com barra').message, /20 kg/);
});

test('exercise search filters by the typed words without requiring accents', () => {
  assert(matchesSearch('Puxada na frente', 'frente pux'));
  assert(matchesSearch('Agachamento búlgaro', 'bulg aga'));
  assert(!matchesSearch('Agachamento livre', 'bulg aga'));
});

test('dates cross calendar boundaries and same-day edits use earlier records only', () => {
  const bounds = periodBounds({ end: '2027-01-03', days: 7 });
  assert.deepEqual([bounds.first, bounds.last, bounds.previousFirst, bounds.previousLast].map(dayKey),
    ['2026-12-28', '2027-01-03', '2026-12-21', '2026-12-27']);
  assert.equal(periodBounds({ start: '2026-02-30', end: '2026-03-01' }), null);
  assert.equal(analyzeHistory([], periodBounds({ end: '2027-01-03', days: 365 }), { athlete: null }, new Map()).buckets.length, 13);
  const pattern = exercise('Flexão', [set(10, 0)]);
  const history = [3, 2, 1].map(id => workout(id, '2026-12-01', 'A', [pattern]));
  assert.equal(lastMatchingSession(history, history[1], 2, pattern.name).workout.id, 1);
  assert.equal(exerciseSeriesIndex([pattern, exercise('Agachamento', [set(10, 10)]), pattern], 2, 0), 1);
});

test('same load with fewer reps changes volume but not load, and guides preserve decimals', () => {
  const change = compareSets(set(8, 10), set(10, 10));
  assert.deepEqual(change.load, { difference: 0, percent: 0 });
  assert.equal(change.rep.percent, -20);
  assert.equal(change.volume.percent, -20);
  assert.equal(compareSets(set(10, 10), set(10, 0)).load.percent, null);
  assert.deepEqual(adjustValue(25, -10, 0.5), { exact: 22.5, applied: 22.5, percent: -10 });
  assert.deepEqual(adjustValue(10, -10, 1), { exact: 9, applied: 9, percent: -10 });
  assert.equal(suggestedRest(5, set(8, 10), set(10, 10)).seconds, 180);
  assert.equal(suggestedRest(null, set(10, 10)).seconds, 120);
});

test('progression stays flat for stable or high-effort sessions and limits load increments', () => {
  const history = sets => sets.map(item => ({ sets: [item] }));
  assert.match(progression(history([set(10, 20), set(9, 20), set(8, 20)])).message, /11 reps/);
  assert.match(progression(history([set(10, 20), set(10, 19), set(10, 18)])).message, /20,5 kg/);
  assert.match(progression(history([set(10, 20), set(10, 19), set(10, 18)]), { increment: 2.5 }).message, /manter/);
  assert.match(progression(history([set(10, 20, 9), set(9, 20), set(8, 20)])).message, /manter/);
  assert.match(progression(history([set(10, 20), set(10, 20), set(10, 20)])).message, /manter/);
  assert.match(progression(history([set(10, 20)])).message, /Faltam 2/);
});

test('unweighted and assisted sets count towards reps without inflating total load', () => {
  const history = [workout(1, '2026-12-01', 'A', [exercise('Flexão', [set(10, 0), set(12, -10), set(10, 10.125)])])];
  const bounds = periodBounds({ end: '2026-12-01', days: 7 });
  const report = analyzeHistory(history, bounds, { athlete: null, group: 'Tríceps' }, new Map());
  assert.deepEqual(report.summary, { sessions: 1, sets: 3, reps: 32, volume: 101.25, average: 101.25 });
});

test('drops contribute volume and reps without adding sets, and warmups stay out of progress', () => {
  const a = { ...workout(1, '14/12/2026', 'Push', [exercise('Supino', [
    { ...set(12, 100), warmup: true },
    { ...set(10, 50), drops: [set(6, 35), set(4, 20)] },
  ])]), methodology: 'PPL' };
  const b = { ...workout(2, '15/12/2026', 'Push', [exercise('Supino', [set(7, 30)])]), methodology: 'PPL' };
  const c = { ...workout(3, '16/12/2026', 'Full', [exercise('Supino', [set(10, 90)])]), methodology: 'Full Body' };
  const bounds = periodBounds({ end: '2026-12-16', days: 7 });
  const catalog = new Map();
  const analyze = (history, filters = {}) => analyzeHistory(history, bounds, { athlete: 'Ana', ...filters }, catalog);
  assert.deepEqual(analyze([a]).summary, { sessions: 1, sets: 1, reps: 20, volume: 790, average: 790 });
  const [drop] = groupWork(analyze([a]).current, 'exercise', catalog);
  assert.deepEqual([drop.dropsets, drop.base, drop.extra], [1, 500, 290]);
  const warmupOnly = { ...a, exercises: [exercise('Supino', [a.exercises[0].sets[0]])] };
  assert.equal(analyze([warmupOnly]).summary.sets, 0);
  assert.equal(analyze([warmupOnly]).summary.volume, 0);
  assert.equal(exerciseSeriesIndex(a.exercises, 0, 1), 0);
  assert.deepEqual(groupWork(analyze([a]).current, 'group', catalog).map(row => row.volume), [790, 790]);
  for (const dimension of ['exercise', 'group']) {
    const [ppl] = groupWork(analyze([a, b, c], { method: 'PPL', group: 'Peitoral' }).current, dimension, catalog, 'Peitoral');
    const [full] = groupWork(analyze([a, b, c], { method: 'Full Body', group: 'Peitoral' }).current, dimension, catalog, 'Peitoral');
    assert.deepEqual([full.volume - ppl.volume, full.average - ppl.average, ppl.sessions, full.sessions], [-100, 400, 2, 1]);
  }
  const [plan] = plannedExercises(a);
  assert.deepEqual(plan.series, [{ warmup: true, dropCount: 0 }, { warmup: false, dropCount: 2 }]);
  const imported = importSeries(plan);
  assert.equal(imported[0].warmup, true);
  assert.deepEqual(imported[1].drops, [{ rep: '', load: '' }, { rep: '', load: '' }]);
  assert(imported.every(series => series.rep === '' && series.load === ''));
  assert.equal(importSeries({ sets: 3 }).length, 3);
});

test('today maps to the same daily, weekly and monthly keys used by charts', () => {
  const today = trainingDay('2026-12-02');
  assert.equal(bucket(today, 7), '2026-12-02');
  assert.equal(bucket(today, 90), '2026-11-30');
  assert.equal(bucket(today, 365), '2026-12');
});

test('method colors follow creation order and survive archiving', () => {
  const legacy = { kind: 'method', name: 'Legado' };
  const earlier = { kind: 'method', name: 'Zeta', createdAt: '2026-12-01T22:00:00.000Z' };
  const later = { kind: 'method', name: 'Alfa', createdAt: '2026-12-02T22:00:00.000Z' };
  const colors = methodColors([later, earlier, legacy], []);
  assert.deepEqual([...colors.keys()].slice(5), ['legado', 'zeta', 'alfa', 'sem metodologia']);
  assert.deepEqual(methodColors([legacy, { ...earlier, archived: true }, later], []), colors);
  const overflow = Array.from({ length: 25 }, (_, index) => ({ kind: 'method', name: `Método ${index}` }));
  assert.equal(new Set(methodColors(overflow, []).values()).size, 31);
});

test('warmup rest defaults to 30 seconds even with high effort and dropped reps', () => {
  const work = set(4, 50, 10);
  const previous = set(10, 50);
  assert.equal(suggestedRest(10, work, previous).seconds, 180);
  assert.equal(suggestedRest(10, { ...work, warmup: true, drops: [set(2, 30)] }, previous).seconds, 30);
});
