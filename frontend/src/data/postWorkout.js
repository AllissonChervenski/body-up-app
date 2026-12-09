import { dayKey, delta, nameKey, periodBounds, roundLoad, sameName, trainingDay } from './trainingStats.js';

export function sessionWork(workout) {
  const exercises = new Map();
  for (const exercise of workout.exercises) {
    const key = nameKey(exercise.name);
    const sets = exercise.sets.filter(set => !set.warmup && Number(set.rep) > 0);
    if (sets.length) exercises.set(key, [...(exercises.get(key) ?? []), ...sets]);
  }
  return exercises;
}

export function workTotals(exercises) {
  const sets = [...exercises.values()].flat();
  let reps = 0;
  let loadedReps = 0;
  let volume = 0;
  for (const set of sets) {
    for (const stage of [set, ...(set.drops ?? [])]) {
      const count = Number(stage.rep) || 0;
      const load = Number(stage.load) || 0;
      reps += count;
      if (load > 0) loadedReps += count;
      volume += count * load;
    }
  }
  return { volume: roundLoad(volume), load: loadedReps ? roundLoad(volume / loadedReps) : 0,
    reps, sets: sets.length, exercises: exercises.size, loadedReps };
}

export function previousSessions(workout, history) {
  const order = history.findIndex(item => item.id === workout.id);
  const day = trainingDay(workout.date);
  return history.map((item, index) => ({ item, index, day: trainingDay(item.date) }))
    .filter(entry => day !== null && entry.day !== null && entry.item.id !== workout.id
      && sameName(entry.item.athlete, workout.athlete)
      && (entry.day < day || (entry.day === day && (order < 0 || entry.index > order))))
    .sort((a, b) => b.day - a.day || a.index - b.index).map(entry => entry.item);
}

function compareBest(current, previous, fixed, measure) {
  const best = sets => {
    const result = new Map();
    for (const set of sets) {
      const key = Number(set[fixed]);
      result.set(key, Math.max(result.get(key) ?? 0, Number(set[measure])));
    }
    return result;
  };
  const baseline = best(previous);
  const changes = [...best(current)].filter(([key]) => baseline.has(key))
    .map(([key, value]) => ({ key, value, previous: baseline.get(key) }));
  return { up: changes.some(item => item.value > item.previous),
    down: changes.some(item => item.value < item.previous) };
}

export function compareSession(workout, history) {
  const earlier = previousSessions(workout, history);
  const matching = earlier.find(item => sameName(item.workoutName, workout.workoutName));
  const reference = matching ?? earlier[0];
  const work = sessionWork(workout);
  const current = workTotals(work);
  const prior = reference ? sessionWork(reference) : new Map();
  const previous = reference ? workTotals(prior) : null;
  const common = [...work].filter(([key]) => prior.has(key));
  const volumeChange = workTotals(new Map(common)).volume
    - workTotals(new Map(common.map(([key]) => [key, prior.get(key)]))).volume;
  const criteria = [['rep', 'load', 15], ['load', 'rep', 10]].map(([fixed, measure, weight]) => {
    const changes = common.map(([key, sets]) => compareBest(sets, prior.get(key), fixed, measure));
    const gains = changes.filter(change => change.up && !change.down).length;
    const losses = changes.filter(change => change.down && !change.up).length;
    return { points: gains > losses ? weight : 0, down: changes.some(change => change.down) };
  });
  const decline = volumeChange < 0 || criteria.some(item => item.down);
  const raw = (volumeChange > 0 ? 25 : 0) + criteria.reduce((sum, item) => sum + item.points, 0);
  const bonus = matching ? Math.floor(raw / (decline ? 2 : 1)) : 0;
  const max = bonus === 50 && common.length === work.size && common.length === prior.size;
  return { current, previous, reference, matching, bonus, max, base: current.sets ? 50 : 0,
    common: common.map(([key]) => key) };
}

export function periodWork(workout, history, days) {
  const bounds = periodBounds({ end: workout.date, days });
  if (!bounds) return null;
  const entries = [workout, ...previousSessions(workout, history)]
    .map(item => ({ id: item.id, date: item.date, day: trainingDay(item.date), ...workTotals(sessionWork(item)) }))
    .filter(item => item.sets);
  const summarize = (first, last) => {
    const rows = entries.filter(item => item.day >= first && item.day <= last).reverse();
    const volume = roundLoad(rows.reduce((sum, item) => sum + item.volume, 0));
    return { first, last, rows, volume, sessions: rows.length, average: rows.length ? volume / rows.length : 0 };
  };
  return [summarize(bounds.first, bounds.last), summarize(bounds.previousFirst, bounds.previousLast)];
}

export function periodWeeks({ first, last, rows }) {
  const weeks = [];
  for (let from = first; from <= last;) {
    const weekday = new Date(`${dayKey(from)}T00:00:00Z`).getUTCDay();
    const to = Math.min(last, from + (7 - weekday) % 7);
    const sessions = rows.filter(row => row.day >= from && row.day <= to);
    weeks.push({ first: from, last: to, partial: to - from < 6,
      sessions: sessions.length, volume: roundLoad(sessions.reduce((total, row) => total + row.volume, 0)) });
    from = to + 1;
  }
  return weeks;
}

export function comparableValue(sets, goal) {
  if (!sets?.length) return null;
  if (goal.metric === 'volume') return workTotals(new Map([['exercise', sets]])).volume;
  const fixed = goal.metric === 'load' ? 'rep' : 'load';
  const measure = goal.metric === 'load' ? 'load' : 'rep';
  const values = sets.filter(set => goal.metric === 'load' && !goal.exactReps
    ? Number(set[fixed]) >= goal.fixed : Number(set[fixed]) === goal.fixed)
    .map(set => Number(set[measure]));
  return values.length ? Math.max(...values) : null;
}

export function exerciseResult(workout, goal) {
  return comparableValue(sessionWork(workout).get(nameKey(goal.exercise)), goal);
}

export function goalProgress(goal, history) {
  const anchor = history.find(item => item.id === goal.anchorId);
  const eligible = history.filter(item => sameName(item.athlete, goal.athlete)
    && !goal.existingIds?.includes(item.id) && trainingDay(item.date) >= trainingDay(goal.createdDay)
    && (!anchor || trainingDay(item.date) >= trainingDay(anchor.date))
    && sessionWork(item).has(nameKey(goal.exercise)))
    .reverse().sort((a, b) => trainingDay(a.date) - trainingDay(b.date));
  const candidates = goal.deadline
    ? eligible.filter(item => trainingDay(item.date) <= trainingDay(goal.deadline))
    : eligible.slice(0, 1);
  const hit = candidates.find(item => (exerciseResult(item, goal) ?? -Infinity) >= goal.target);
  return { hit, attempted: candidates.length > 0 };
}

export function goalAwards(goals, history) {
  const awards = new Map();
  for (const goal of goals) {
    const { hit } = goalProgress(goal, history);
    if (hit) awards.set(hit.id, Math.min(50, (awards.get(hit.id) ?? 0) + 25));
  }
  return awards;
}

export { delta };

export const MASCOT_STATES = {
  max: {
    id: 'max',
    src: '/mascot/mascot-max.webp',
    label: 'Progresso máximo',
    badge: '★',
    mood: 1,
  },
  'strong-up': {
    id: 'strong-up',
    src: '/mascot/mascot-strong-up.webp',
    label: 'Grande progresso',
    badge: '✦',
    mood: 1,
  },
  'slight-up': {
    id: 'slight-up',
    src: '/mascot/mascot-slight-up.webp',
    label: 'Progresso leve',
    badge: '↗',
    mood: 1,
  },
  neutral: {
    id: 'neutral',
    src: '/mascot/mascot-neutral.webp',
    label: 'Estável',
    badge: '○',
    mood: 0,
  },
  'slight-down': {
    id: 'slight-down',
    src: '/mascot/mascot-slight-down.webp',
    label: 'Queda leve',
    badge: '↘',
    mood: -1,
  },
  'strong-down': {
    id: 'strong-down',
    src: '/mascot/mascot-strong-down.webp',
    label: 'Queda acentuada',
    badge: '•',
    mood: -1,
  },
};

const SUMMARY_METRICS = ['volume', 'load', 'reps', 'sets', 'exercises'];

function tierFromChange(change, allowMax = false) {
  if (!change || change.difference === 0) return 'neutral';
  if (change.difference > 0) {
    if (allowMax && (change.percent == null || change.percent >= 15)) return 'max';
    if (change.percent == null || change.percent >= 5) return 'strong-up';
    return 'slight-up';
  }
  if (change.percent != null && change.percent <= -10) return 'strong-down';
  return 'slight-down';
}

function exerciseDirection(currentSets, previousSets) {
  const currentVolume = workTotals(new Map([['exercise', currentSets]])).volume;
  const previousVolume = workTotals(new Map([['exercise', previousSets]])).volume;
  const repLoad = compareBest(currentSets, previousSets, 'rep', 'load');
  const loadRep = compareBest(currentSets, previousSets, 'load', 'rep');
  const up = repLoad.up || loadRep.up || currentVolume > previousVolume;
  const down = repLoad.down || loadRep.down || currentVolume < previousVolume;
  if (up && down) return 'mixed';
  if (up) return 'up';
  if (down) return 'down';
  return 'neutral';
}

export function summarizeSessionInsight(workout, report) {
  if (!report?.previous || !report.reference) return null;
  const currentWork = sessionWork(workout);
  const previousWork = sessionWork(report.reference);
  const names = new Map(workout.exercises.map(item => [nameKey(item.name), item.name]));
  const exercises = [...currentWork]
    .filter(([key]) => previousWork.has(key))
    .map(([key, sets]) => ({
      key,
      name: names.get(key) ?? key,
      status: exerciseDirection(sets, previousWork.get(key)),
    }));
  if (!exercises.length) return null;

  const up = exercises.filter(item => item.status === 'up');
  const down = exercises.filter(item => item.status === 'down');
  const mixed = exercises.filter(item => item.status === 'mixed');
  const neutral = exercises.filter(item => item.status === 'neutral');
  const total = exercises.length;

  let kind = 'neutral';
  let title = total === 1
    ? 'Desempenho mantido no exercício'
    : 'Desempenho mantido em todos os exercícios';

  if (up.length === total) {
    kind = 'all-up';
    title = total === 1 ? 'Evolução no exercício' : 'Evolução em todos os exercícios';
  } else if (down.length === total) {
    kind = 'all-down';
    title = total === 1 ? 'Queda no exercício' : 'Queda em todos os exercícios';
  } else if ((up.length > 0 && down.length > 0) || mixed.length > 0) {
    kind = 'mixed';
    title = 'Evolução em alguns exercícios e queda em outros';
  } else if (up.length === 1 && neutral.length > 0) {
    kind = 'single-up';
    title = `Evolução em 1 exercício (${up[0].name})`;
  } else if (up.length > 1 && neutral.length > 0) {
    kind = 'partial-up';
    title = `Evolução em ${up.length} de ${total} exercícios`;
  } else if (down.length > 0 && neutral.length > 0) {
    kind = 'partial-down';
    title = down.length === 1
      ? `Queda em 1 exercício (${down[0].name})`
      : `Queda em ${down.length} de ${total} exercícios`;
  }

  const volume = delta(report.current.volume, report.previous.volume);
  return { kind, title, volume, exercises, counts: { up: up.length, down: down.length, mixed: mixed.length, neutral: neutral.length, total } };
}

export function sessionPercentTrend(workout, history, focus = null) {
  const sameFicha = [workout, ...previousSessions(workout, history)]
    .filter(item => sameName(item.workoutName, workout.workoutName))
    .slice(0, 8)
    .reverse();

  if (sameFicha.length >= 2) {
    const points = [];
    for (let i = 0; i < sameFicha.length; i += 1) {
      const currentVol = workTotals(sessionWork(sameFicha[i])).volume;
      if (i === 0) {
        points.push({ id: sameFicha[i].id, date: sameFicha[i].date, day: trainingDay(sameFicha[i].date), percent: 0, baseline: true });
      } else {
        const prevVol = workTotals(sessionWork(sameFicha[i - 1])).volume;
        const change = delta(currentVol, prevVol);
        points.push({
          id: sameFicha[i].id,
          date: sameFicha[i].date,
          day: trainingDay(sameFicha[i].date),
          percent: change.percent ?? 0,
          baseline: false,
        });
      }
    }
    return { label: 'Evolução percentual do volume por sessão', points };
  }

  if (focus?.exercise) {
    const rows = goalTrajectory(workout, history, focus).filter(row => row.value !== null);
    if (rows.length >= 2) {
      const points = rows.map((row, i) => {
        if (i === 0) return { id: row.workout.id, date: row.workout.date, day: row.day, percent: 0, baseline: true };
        const change = delta(row.value, rows[i - 1].value);
        return { id: row.workout.id, date: row.workout.date, day: row.day, percent: change.percent ?? 0, baseline: false };
      });
      return { label: `Evolução percentual · ${focus.exercise}`, points };
    }
  }
  return null;
}

export function selectMascotState(report, focus = null, mixed = false, sessionSummary = null) {
  if (report.max) return MASCOT_STATES.max;
  if (typeof focus === 'string') {
    if (!report.previous) return MASCOT_STATES.neutral;
    return MASCOT_STATES[tierFromChange(delta(report.current[focus], report.previous[focus]), true)];
  }
  if (sessionSummary && sessionSummary.exercises.length > 1 && !focus?.id) {
    const pct = sessionSummary.volume.percent;
    if (sessionSummary.kind === 'all-up') {
      return MASCOT_STATES[pct != null && pct >= 5 ? 'strong-up' : 'slight-up'];
    }
    if (sessionSummary.kind === 'partial-up') {
      return MASCOT_STATES[pct != null && pct >= 10 ? 'strong-up' : 'slight-up'];
    }
    if (sessionSummary.kind === 'single-up') return MASCOT_STATES['slight-up'];
    if (sessionSummary.kind === 'mixed') {
      if (sessionSummary.volume.difference > 0) return MASCOT_STATES['slight-up'];
      if (sessionSummary.volume.difference < 0) return MASCOT_STATES['slight-down'];
      return MASCOT_STATES.neutral;
    }
    if (sessionSummary.kind === 'partial-down') return MASCOT_STATES['slight-down'];
    if (sessionSummary.kind === 'all-down') {
      return MASCOT_STATES[pct != null && pct <= -10 ? 'strong-down' : 'slight-down'];
    }
    return MASCOT_STATES.neutral;
  }
  if (focus && typeof focus === 'object') {
    if (focus.reachedHere) return MASCOT_STATES['strong-up'];
    if (mixed || focus.current == null || focus.previous == null) return MASCOT_STATES.neutral;
    return MASCOT_STATES[tierFromChange(delta(focus.current, focus.previous))];
  }
  const { current, previous } = report;
  if (!previous) return MASCOT_STATES.neutral;
  const volumeChange = delta(current.volume, previous.volume);
  const changes = SUMMARY_METRICS.map(key => current[key] - previous[key]);
  const ups = changes.filter(value => value > 0).length;
  const downs = changes.filter(value => value < 0).length;
  if (
    report.bonus >= 50
    || (volumeChange.difference > 0 && (volumeChange.percent == null || volumeChange.percent >= 15)
      && (report.bonus >= 25 || !report.matching))
  ) {
    return MASCOT_STATES.max;
  }
  if (
    volumeChange.difference > 0 && volumeChange.percent != null && volumeChange.percent >= 5
    && (report.bonus >= 20 || !report.matching)
  ) {
    return MASCOT_STATES['strong-up'];
  }
  if (report.bonus > 0 || volumeChange.difference > 0 || (volumeChange.difference === 0 && ups > downs)) {
    return MASCOT_STATES['slight-up'];
  }
  if (volumeChange.difference === 0 && ups === downs) return MASCOT_STATES.neutral;
  if (
    (volumeChange.difference < 0 && volumeChange.percent != null && volumeChange.percent <= -10)
    || (volumeChange.difference === 0 && downs >= 3 && ups === 0)
  ) {
    return MASCOT_STATES['strong-down'];
  }
  return MASCOT_STATES['slight-down'];
}

export function exerciseHistory(workout, history, exercise) {
  const cutoff = trainingDay(workout.date) - 41;
  return [workout, ...previousSessions(workout, history)]
    .filter(item => trainingDay(item.date) >= cutoff && sessionWork(item).has(nameKey(exercise)));
}

export function suggestTarget(workout, history, exercise, preference) {
  const sessions = exerciseHistory(workout, history, exercise).slice(0, 4);
  if (sessions.length < 3) return { message: 'Registre mais sessões deste exercício para formar uma referência.' };
  const sets = sessions.map(item => sessionWork(item).get(nameKey(exercise)));
  const best = [...sets[0]].sort((a, b) => Number(b.load) - Number(a.load) || Number(b.rep) - Number(a.rep))[0];
  const load = Number(best.load);
  const reps = sets.map(items => Math.max(0, ...items.filter(item => Number(item.load) === load).map(item => Number(item.rep))));
  const comparable = reps.filter(Boolean);
  if (comparable.length < 3) return { message: 'Mantenha a referência até ter três sessões comparáveis.' };
  if (sets[0].some(item => Number(item.effort) >= 8) || (reps[1] && reps[0] < reps[1])) {
    return { message: 'Mantenha a referência após esforço alto ou queda recente.' };
  }
  const increment = Number(preference?.increment ?? 0.5);
  if (preference?.maxReps && reps[0] >= preference.maxReps && reps[1] >= preference.maxReps
      && increment > 0 && increment <= load * 0.05) {
    return { metric: 'load', fixed: preference.maxReps, target: roundLoad(load + increment),
      extraVolume: roundLoad(increment * preference.maxReps) };
  }
  if (comparable[0] > comparable.at(-1) && comparable.every((value, i) => i === 0 || value <= comparable[i - 1])
      && (!preference?.maxReps || reps[0] < preference.maxReps)) {
    return { metric: 'reps', fixed: load, target: reps[0] + 1, extraVolume: load };
  }
  return { message: 'Mantenha a referência e acompanhe as próximas sessões.' };
}

export function exerciseRecords(workout, history) {
  const earlier = previousSessions(workout, history).map(item => ({ item, work: sessionWork(item) }));
  return [...sessionWork(workout)].flatMap(([key, sets]) => {
    const previous = earlier.flatMap(({ item, work }) => (work.get(key) ?? []).map(set => ({ set, item })));
    const name = workout.exercises.find(item => nameKey(item.name) === key).name;
    const records = [];
    for (const [fixed, measure] of [['rep', 'load'], ['load', 'rep']]) {
      const improvements = sets.map(set => {
        const best = previous.filter(entry => Number(entry.set[fixed]) === Number(set[fixed]))
          .reduce((winner, entry) => !winner || Number(entry.set[measure]) > Number(winner.set[measure]) ? entry : winner, null);
        return { fixed: Number(set[fixed]), previous: best ? Number(best.set[measure]) : null,
          current: Number(set[measure]), reference: best?.item };
      }).filter(item => item.previous !== null && item.current > item.previous)
        .sort((a, b) => (b.current - b.previous) - (a.current - a.previous));
      if (improvements.length) records.push({ name, measure, ...improvements[0] });
    }
    return records;
  });
}

function bestSet(sets) {
  return sets.reduce((best, set) => Number(set.load) > Number(best.load)
    || (Number(set.load) === Number(best.load) && Number(set.rep) > Number(best.rep)) ? set : best);
}

function exerciseComparison(exercise, sets, reference, prior) {
  const best = bestSet(sets);
  const previousBest = prior ? bestSet(prior) : null;
  const first = { exercise, metric: 'reps', fixed: Number(best.load), current: Number(best.rep), previous: null, reference };
  if (!previousBest) return first;

  const loadChange = Number(best.load) - Number(previousBest.load);
  const repChange = Number(best.rep) - Number(previousBest.rep);
  if (loadChange * repChange < 0) return { ...first, mixed: { current: best, previous: previousBest } };

  const comparisons = sets.flatMap(set => [
    { exercise, metric: 'reps', fixed: Number(set.load) },
    { exercise, metric: 'load', fixed: Number(set.rep), exactReps: true },
  ]).map(metric => ({ ...metric, current: comparableValue(sets, metric), previous: comparableValue(prior, metric), reference }));
  return comparisons.filter(item => item.previous !== null)
    .sort((a, b) => Math.abs(b.current - b.previous) / Math.max(b.previous, 1)
      - Math.abs(a.current - a.previous) / Math.max(a.previous, 1))[0] ?? first;
}

function statusAt(goal, progress, day) {
  if (progress.hit) return 'hit';
  if (goal.deadline ? trainingDay(goal.deadline) < day : progress.attempted) return 'closed';
  return 'active';
}

export function goalTrajectory(workout, history, metric) {
  const rows = [];
  let observations = 0;
  const exercise = nameKey(metric.exercise);
  for (const item of [workout, ...previousSessions(workout, history)]) {
    const sets = sessionWork(item).get(exercise);
    if (!sets) continue;
    const value = comparableValue(sets, metric);
    rows.push({ workout: item, day: trainingDay(item.date), value });
    if (value !== null && ++observations === 8) break;
  }
  return rows.reverse();
}

export function postWorkoutFocus(workout, history, goals, preferenceFor, today) {
  const day = trainingDay(workout.date);
  const earlier = previousSessions(workout, history);
  const through = [workout, ...earlier];
  const names = new Map(workout.exercises.map(item => [nameKey(item.name), item.name]));
  const work = sessionWork(workout);
  const previous = earlier.map(item => ({ workout: item, work: sessionWork(item) }));
  const exercises = [...work].map(([key, sets]) => {
    const reference = previous.find(item => item.work.has(key));
    return exerciseComparison(names.get(key), sets, reference?.workout, reference?.work.get(key));
  });
  const related = goals.filter(goal => sameName(workout.athlete, goal.athlete) && work.has(nameKey(goal.exercise)))
    .map(goal => {
      const currentProgress = goalProgress(goal, history);
      const before = goalProgress(goal, earlier);
      const anchorIsLater = history.some(item => item.id === goal.anchorId) && !through.some(item => item.id === goal.anchorId);
      const existed = trainingDay(goal.createdDay) <= day && !anchorIsLater
        && (trainingDay(goal.createdDay) !== day || goal.anchorId === workout.id
          || !goal.existingIds?.includes(workout.id));
      const progress = existed ? goalProgress(goal, through) : null;
      const status = progress ? statusAt(goal, progress, day) : 'new';
      const proof = progress?.hit;
      const rows = goalTrajectory(workout, history, goal);
      const current = rows.at(-1)?.value ?? null;
      const prior = rows.slice(0, -1).findLast(row => row.value !== null);
      return { ...goal, current, previous: prior?.value ?? null, reference: prior?.workout,
        status, proof, currentStatus: statusAt(goal, currentProgress, trainingDay(today)), currentProof: currentProgress.hit,
        distance: current === null ? null : roundLoad(Math.max(0, goal.target - current)),
        eligible: existed && statusAt(goal, before, day) === 'active',
        reachedHere: proof?.id === workout.id };
    });
  const order = (a, b) => (trainingDay(a.deadline) ?? Infinity) - (trainingDay(b.deadline) ?? Infinity)
    || exercises.findIndex(item => sameName(item.exercise, a.exercise)) - exercises.findIndex(item => sameName(item.exercise, b.exercise));
  const highlightedGoal = related.filter(goal => goal.reachedHere || goal.eligible)
    .sort((a, b) => Number(b.reachedHere) - Number(a.reachedHere) || order(a, b))[0];
  const records = exerciseRecords(workout, history).map(record => ({ ...record, exercise: record.name,
    metric: record.measure === 'load' ? 'load' : 'reps', exactReps: record.measure === 'load', record: true }));
  const suggestions = exercises.map(item => {
    const target = suggestTarget(workout, history, item.exercise, preferenceFor(item.exercise));
    if (!target.metric) return null;
    const goal = { ...target, exercise: item.exercise };
    const rows = goalTrajectory(workout, history, goal);
    const prior = rows.slice(0, -1).findLast(row => row.value !== null);
    return { ...goal, suggested: true, current: rows.at(-1)?.value ?? null, previous: prior?.value ?? null,
      reference: prior?.workout };
  }).filter(Boolean);
  const record = records[0];
  const suggestion = (record && suggestions.find(item => sameName(item.exercise, record.exercise))) ?? suggestions[0];
  const focus = highlightedGoal ?? (record ? { ...record, suggestion: suggestion?.exercise === record.exercise ? suggestion : null }
    : suggestion ?? exercises.find(item => item.mixed || (item.previous !== null && item.current !== item.previous)) ?? exercises[0]);
  return { focus, goals: related.sort(order), exercises, records };
}
