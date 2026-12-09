import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSession, exerciseRecords, goalAwards, goalTrajectory, MASCOT_STATES, periodWeeks, periodWork, postWorkoutFocus, selectMascotState, sessionPercentTrend, sessionWork, summarizeSessionInsight, workTotals } from '../src/data/postWorkout.js';
import { buildStoryModel } from '../src/data/storyExport.js';

const resistance = (load, rep, extra = {}) => ({ load, rep, ...extra });
const session = (id, date, sets, workoutName = 'Ficha A', athlete = 'Ana') => ({
  id, date, workoutName, athlete, exercises: [{ name: 'Terra', sets }],
});

test('excludes warmups and includes drops without counting them as sets', () => {
  const workout = session(1, '2026-12-01', [
    resistance(10, 20, { warmup: true }), resistance(20, 5, { drops: [resistance(10, 3)] }),
    resistance(0, 2),
  ]);
  assert.deepEqual(workTotals(sessionWork(workout)), {
    volume: 130, load: 16.25, reps: 10, sets: 2, exercises: 1, loadedReps: 8,
  });
});

test('matches the same athlete and ficha and awards maximum for all three gains', () => {
  const previous = session(1, '2026-12-01', [resistance(15, 4), resistance(20, 5)]);
  const another = session(2, '2026-12-02', [resistance(50, 5)], 'Ficha B');
  const current = session(3, '2026-12-03', [resistance(15, 6), resistance(25, 5)]);
  const history = [current, another, previous];
  assert.equal(compareSession(current, history).reference.id, 1);
  assert.equal(compareSession(current, history).bonus, 50);
  assert.equal(compareSession(current, history).max, true);
  assert.equal(exerciseRecords(current, history).length, 1);
  assert.equal(compareSession(another, history).bonus, 0);
  assert.equal(periodWork(current, history, 1)[1].sessions, 1);
});

test('halves gains with a comparable decline and ignores old sessions for goal XP', () => {
  const previous = session(1, '2026-12-01', [resistance(20, 5), resistance(25, 3)]);
  const current = session(2, '2026-12-03', [resistance(20, 4), resistance(25, 8)]);
  const history = [current, previous];
  assert.equal(compareSession(current, history).bonus, 12);
  const goal = { exercise: 'Terra', athlete: 'Ana', metric: 'reps', fixed: 25, target: 8,
    existingIds: [1], anchorId: 1, createdDay: '2026-12-01' };
  assert.equal(goalAwards([goal, goal, goal], history).get(2), 50);
  assert.equal(goalAwards([goal], [previous]).size, 0);
});

test('celebrates the highlighted result and reserves the maximum mascot for maximum XP', () => {
  const report = { max: false };
  const mascot = (current, previous, mixed) => selectMascotState(report, { current, previous }, mixed).id;
  assert.equal(mascot(100, null), 'neutral');
  assert.equal(mascot(100, 100), 'neutral');
  assert.equal(mascot(102, 100), 'slight-up');
  assert.equal(mascot(120, 100), 'strong-up');
  assert.equal(mascot(95, 100), 'slight-down');
  assert.equal(mascot(85, 100), 'strong-down');
  assert.equal(mascot(110, 100, true), 'neutral');
  assert.equal(selectMascotState({ max: true }).id, 'max');
  assert.equal(selectMascotState(report, { reachedHere: true }).id, 'strong-up');
  assert.equal(new Set(Object.values(MASCOT_STATES).map(item => item.src)).size, 6);
});

test('summarizes overall workout progression, mixed, and regression across exercises', () => {
  const multi = (id, date, supino, remada, agacho) => ({
    id, date, workoutName: 'Treino Full', athlete: 'Ana',
    exercises: [
      { name: 'Supino reto', sets: supino },
      { name: 'Remada baixa', sets: remada },
      { name: 'Agachamento', sets: agacho },
    ],
  });
  const base = multi(1, '2026-12-01', [resistance(50, 10)], [resistance(40, 10)], [resistance(80, 10)]);
  assert.equal(summarizeSessionInsight(base, compareSession(base, [base])), null);

  const allUp = multi(2, '2026-12-02', [resistance(55, 10)], [resistance(45, 10)], [resistance(85, 10)]);
  const allUpReport = compareSession(allUp, [allUp, base]);
  const allUpSummary = summarizeSessionInsight(allUp, allUpReport);
  assert.equal(allUpSummary.kind, 'all-up');
  assert.equal(allUpSummary.title, 'Evolução em todos os exercícios');
  assert.ok(allUpSummary.volume.difference > 0);
  assert.equal(selectMascotState(allUpReport, null, false, allUpSummary).id, 'strong-up');

  const singleUp = multi(3, '2026-12-03', [resistance(52, 10)], [resistance(40, 10)], [resistance(80, 10)]);
  const singleUpReport = compareSession(singleUp, [singleUp, base]);
  const singleUpSummary = summarizeSessionInsight(singleUp, singleUpReport);
  assert.equal(singleUpSummary.kind, 'single-up');
  assert.equal(singleUpSummary.title, 'Evolução em 1 exercício (Supino reto)');
  assert.equal(selectMascotState(singleUpReport, null, false, singleUpSummary).id, 'slight-up');

  const partialUp = multi(4, '2026-12-04', [resistance(55, 10)], [resistance(45, 10)], [resistance(80, 10)]);
  const partialUpSummary = summarizeSessionInsight(partialUp, compareSession(partialUp, [partialUp, base]));
  assert.equal(partialUpSummary.kind, 'partial-up');
  assert.equal(partialUpSummary.title, 'Evolução em 2 de 3 exercícios');

  const mixed = multi(5, '2026-12-05', [resistance(55, 10)], [resistance(35, 10)], [resistance(80, 10)]);
  const mixedSummary = summarizeSessionInsight(mixed, compareSession(mixed, [mixed, base]));
  assert.equal(mixedSummary.kind, 'mixed');
  assert.equal(mixedSummary.title, 'Evolução em alguns exercícios e queda em outros');

  const partialDown = multi(6, '2026-12-06', [resistance(48, 10)], [resistance(40, 10)], [resistance(80, 10)]);
  const partialDownSummary = summarizeSessionInsight(partialDown, compareSession(partialDown, [partialDown, base]));
  assert.equal(partialDownSummary.kind, 'partial-down');
  assert.equal(partialDownSummary.title, 'Queda em 1 exercício (Supino reto)');

  const allDown = multi(7, '2026-12-07', [resistance(40, 10)], [resistance(30, 10)], [resistance(65, 10)]);
  const allDownReport = compareSession(allDown, [allDown, base]);
  const allDownSummary = summarizeSessionInsight(allDown, allDownReport);
  assert.equal(allDownSummary.kind, 'all-down');
  assert.equal(allDownSummary.title, 'Queda em todos os exercícios');
  assert.equal(selectMascotState(allDownReport, null, false, allDownSummary).id, 'strong-down');

  const neutral = multi(8, '2026-12-08', [resistance(50, 10)], [resistance(40, 10)], [resistance(80, 10)]);
  const neutralSummary = summarizeSessionInsight(neutral, compareSession(neutral, [neutral, base]));
  assert.equal(neutralSummary.kind, 'neutral');
  assert.equal(neutralSummary.title, 'Desempenho mantido em todos os exercícios');

  const trend = sessionPercentTrend(allUp, [allUp, base]);
  assert.equal(trend.points.length, 2);
  assert.equal(trend.points[0].percent, 0);
  assert.ok(trend.points[1].percent > 0);
});

test('builds Instagram Story model with mascot, charts, and privacy toggles', () => {
  const make = (id, date, supino, triceps) => ({
    id, date, workoutName: 'Treino A', athlete: 'Ana',
    exercises: [
      { name: 'Supino reto', sets: supino },
      { name: 'Tríceps corda', sets: triceps },
    ],
  });
  const first = make(1, '2026-12-03', [resistance(50, 10)], [resistance(25, 10)]);
  const second = make(2, '2026-12-09', [resistance(55, 11)], [resistance(27.5, 12)]);
  const history = [second, first];
  const report = compareSession(second, history);
  const summary = summarizeSessionInsight(second, report);
  const mascot = selectMascotState(report, null, false, summary);

  const full = buildStoryModel({
    workout: second, history, report, focus: { exercise: 'Supino reto', metric: 'reps', previous: 10, current: 11, target: 12 },
    sessionSummary: summary, xp: 100, totalXp: 650, mascot, days: 7,
  });
  assert.equal(full.filename, 'body-up-story-2026-12-09-treino-a.png');
  assert.equal(full.title, 'Evolução em todos os exercícios');
  assert.equal(full.mascot.src, '/mascot/mascot-strong-up.webp');
  assert.equal(full.chips.length, 2);
  assert.equal(full.xp.level, 2);
  assert.equal(full.xp.levelXp, 150);
  assert.equal(full.percentTrend.points.length, 2);
  assert.equal(full.sessionBars.length, 2);
  assert.equal(full.sessionBars[0].key, 'volume');
  assert.equal(full.scale.target, 12);

  const privateStory = buildStoryModel({
    workout: second, history, report, focus: { exercise: 'Supino reto', metric: 'load', previous: 50, current: 55 },
    sessionSummary: summary, xp: 100, totalXp: 650, mascot, days: 7,
  }, { showXp: false, showLoads: false });
  assert.equal(privateStory.xp, null);
  assert.equal(privateStory.scale, null);
  assert.equal(privateStory.sessionBars[0].key, 'reps');
  assert.equal(privateStory.volumeLine.includes('kg·reps'), false);

  const baselineReport = compareSession(first, [first]);
  const baseline = buildStoryModel({
    workout: first, history: [first], report: baselineReport,
    focus: { exercise: 'Supino reto', metric: 'reps', previous: null, current: 10 },
    xp: 50, totalXp: 50, mascot: MASCOT_STATES.neutral, days: 7,
  });
  assert.equal(baseline.sessionBars.length, 0);
  assert.equal(baseline.periodPoints.length, 1);
});

const review = (workout, history, goals = []) => postWorkoutFocus(workout, history, goals, () => undefined, '2026-12-09');
const target = (overrides = {}) => ({
  id: 'goal-1', exercise: 'Terra', athlete: 'Ana', metric: 'reps', fixed: 40, target: 10,
  existingIds: [1], anchorId: 1, createdDay: '2026-12-01', deadline: '2026-12-15', ...overrides,
});

test('uses the closest deadline and original exercise order, then prioritizes a goal achieved here', () => {
  const previous = session(1, '2026-12-01', [resistance(40, 8)]);
  const current = session(2, '2026-12-02', [resistance(40, 9)]);
  current.exercises.push({ name: 'Remada', sets: [resistance(40, 7)] });
  const history = [current, previous];
  const row = target({ id: 'row', exercise: 'Remada', deadline: '2026-12-10' });
  const deadlift = target();
  assert.equal(review(current, history, [deadlift, row]).focus.id, row.id);
  assert.equal(review(current, history, [row, { ...deadlift, deadline: row.deadline }]).focus.id, deadlift.id);
  const reached = review(current, history, [row, { ...deadlift, target: 9 }]).focus;
  assert.equal(reached.reachedHere, true);
  assert.equal(reached.proof.id, current.id);
});

test('reconstructs the previous state and reports later achievements separately', () => {
  const first = session(1, '2026-12-01', [resistance(40, 8)]);
  const old = session(2, '2026-12-03', [resistance(40, 9)]);
  const latest = session(3, '2026-12-07', [resistance(40, 11)]);
  const laterGoal = target({ id: 'future', createdDay: latest.date, anchorId: latest.id, existingIds: [3, 2, 1] });
  const focus = review(old, [latest, old, first], [laterGoal, target()]);
  assert.equal(focus.focus.status, 'active');
  assert.equal(focus.focus.distance, 1);
  assert.equal(focus.focus.previous, 8);
  assert.equal(focus.focus.reference.id, first.id);
  assert.equal(focus.focus.currentStatus, 'hit');
  assert.equal(focus.focus.currentProof.id, latest.id);
  assert.equal(focus.goals.find(goal => goal.id === 'future').status, 'new');
});

test('keeps incomparable observations as gaps and preserves unloaded results and exercise volume', () => {
  const initial = session(1, '2026-12-01', [resistance(40, 8)]);
  const different = session(2, '2026-12-02', [resistance(42, 6)]);
  const current = session(3, '2026-12-03', [resistance(40, 9)]);
  const history = [current, different, initial];
  assert.deepEqual(goalTrajectory(current, history, target()).map(row => row.value), [8, null, 9]);
  assert.equal(review(different, history, [target()]).focus.distance, null);
  const mixed = review(different, history).focus.mixed;
  assert.deepEqual([mixed.previous.load, mixed.current.load, mixed.previous.rep, mixed.current.rep], [40, 42, 8, 6]);
  const unloaded = session(4, '2026-12-04', [resistance(0, 9)]);
  assert.deepEqual(goalTrajectory(unloaded, [unloaded], target({ metric: 'load', fixed: 8 })).map(row => row.value), [0]);
  assert.deepEqual(goalTrajectory(unloaded, [unloaded], target({ metric: 'volume' })).map(row => row.value), [0]);
});

test('retains up to eight comparable visits in the trajectory and ignores subsequent progress', () => {
  const history = Array.from({ length: 12 }, (_, i) => session(i, `2026-12-${String(i + 1).padStart(2, '0')}`, [
    resistance(i === 8 ? 42 : 40, 5 + i),
  ])).reverse();
  const open = history.find(item => item.id === 10);
  const rows = goalTrajectory(open, history, target());
  assert.equal(rows.filter(row => row.value !== null).length, 8);
  assert.equal(rows.find(row => row.workout.id === 8).value, null);
  assert.equal(rows.at(-1).workout.id, 10);
});

test('groups long periods by Monday and identifies incomplete weeks at both ends', () => {
  const previous = session(1, '2026-11-09', [resistance(40, 8)]);
  const current = session(2, '2026-12-09', [resistance(40, 9)]);
  const later = session(3, '2026-12-10', [resistance(50, 9)]);
  const [period, prior] = periodWork(current, [later, current, previous], 31);
  const weeks = periodWeeks(period);
  assert.deepEqual(weeks.map(week => week.volume), [320, 0, 0, 0, 360]);
  assert.deepEqual(weeks.map(week => week.partial), [false, false, false, false, true]);
  assert.equal(prior.sessions, 0);
  assert.equal(periodWeeks(periodWork(current, [current], 30)[0])[0].partial, true);
});
