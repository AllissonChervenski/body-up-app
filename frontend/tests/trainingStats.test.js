import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesSearch } from '../src/data/catalog.js';
import {
  adjustValue, analyzeHistory, compareSets, dayKey, exerciseSeriesIndex,
  lastExerciseSession, lastMatchingSession, liveProgression, periodBounds, progression, suggestedRest,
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
