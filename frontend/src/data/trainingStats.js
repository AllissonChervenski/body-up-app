import { formatDateForInput } from './workoutFormat.js';

export function nameKey(name) {
  return (name ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
}

export function sameName(left, right) {
  return nameKey(left) === nameKey(right);
}

export function trainingDay(value) {
  const key = formatDateForInput(value ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const date = new Date(`${key}T00:00:00Z`);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === key ? +date / 86400000 : null;
}

export function dayKey(day) {
  return new Date(day * 86400000).toISOString().slice(0, 10);
}

export function roundLoad(value) {
  return Number(value.toFixed(3));
}

export function stageVolume(set) {
  return roundLoad(Math.max(0, Number(set.load) || 0) * Math.max(0, Number(set.rep) || 0));
}

export function setVolume(set) {
  return set.warmup ? 0 : roundLoad(stageVolume(set) + (set.drops ?? []).reduce((sum, drop) => sum + stageVolume(drop), 0));
}

export function delta(current, previous) {
  return { difference: roundLoad(current - previous), percent: previous > 0 ? roundLoad(100 * (current - previous) / previous) : null };
}

export function compareSets(current, previous) {
  return {
    load: delta(Number(current.load), Number(previous.load)),
    rep: delta(Number(current.rep), Number(previous.rep)),
    volume: delta(setVolume(current), setVolume(previous)),
  };
}

export function adjustValue(base, percent, step) {
  const exact = Math.max(0, base * (1 + percent / 100));
  const applied = roundLoad(Math.max(0, Math.round((exact + 1e-9) / step) * step));
  return { exact, applied, percent: delta(applied, base).percent };
}

export function suggestedRest(effort, current, previous) {
  if (current.warmup) return { seconds: 30, reason: 'Série de aquecimento.' };
  if (previous && Number(current.load) === Number(previous.load) && Number(previous.rep) > 0
      && Number(current.rep) <= Number(previous.rep) * 0.8) {
    return { seconds: 180, reason: 'Queda de pelo menos 20% nas reps à mesma carga.' };
  }
  if (effort == null || effort === '') return { seconds: 120, reason: 'Intervalo inicial sem nota de esforço.' };
  const seconds = effort >= 8 ? 180 : effort >= 6 ? 120 : 90;
  return { seconds, reason: `Esforço percebido de ${effort}/10.` };
}

function sessionsBefore(history, form, currentId, exerciseName, sameWorkout) {
  const currentDay = trainingDay(form.date);
  if (currentDay === null || !nameKey(exerciseName)) return [];
  const index = currentId == null ? -1 : history.findIndex(workout => workout.id === currentId);
  return history.map((workout, order) => ({ workout, order, day: trainingDay(workout.date) }))
    .filter(({ workout, order, day }) => day !== null && workout.id !== currentId
      && (day < currentDay || (day === currentDay && (currentId == null || (index >= 0 && order > index))))
      && sameName(workout.athlete, form.athlete) && (!sameWorkout || sameName(workout.workoutName, form.workoutName)))
    .sort((a, b) => b.day - a.day || a.order - b.order)
    .map(({ workout }) => ({
      workout,
      sets: workout.exercises.filter(exercise => sameName(exercise.name, exerciseName)).flatMap(exercise => exercise.sets),
    }))
    .filter(({ sets }) => sets.length);
}

export function lastMatchingSession(history, form, currentId, exerciseName) {
  if (!nameKey(form.workoutName)) return null;
  return sessionsBefore(history, form, currentId, exerciseName, true)[0] ?? null;
}

export function lastExerciseSession(history, form, currentId, exerciseName) {
  return sessionsBefore(history, form, currentId, exerciseName, false)[0] ?? null;
}

export function exerciseSeriesIndex(exercises, exerciseIndex, setIndex) {
  const exercise = exercises[exerciseIndex];
  const warmup = Boolean(exercise.sets[setIndex].warmup);
  return [...exercises.slice(0, exerciseIndex)
    .filter(item => sameName(item.name, exercise.name)).flatMap(item => item.sets),
    ...exercise.sets.slice(0, setIndex)].filter(set => Boolean(set.warmup) === warmup).length;
}

export function progression(sessions, goal = {}, comparableAt = null) {
  const recent = sessions.slice(0, 4).map(({ sets }) => sets.filter(set => !set.warmup && Number(set.load) >= 0 && Number(set.rep) > 0));
  const latest = recent[0]?.slice().sort((a, b) => b.load - a.load || b.rep - a.rep)[0];
  if (!latest) return { message: 'Registre uma sessão com este exercício para criar uma referência.' };
  const load = Number(comparableAt?.load ?? latest.load);
  const reps = Number(comparableAt?.rep ?? latest.rep);
  const matchingLoad = sets => sets.filter(set => !set.warmup && Number(set.load) === load);
  const matchingReps = sets => sets.filter(set => Number(set.rep) === reps);
  const bestReps = recent.map(sets => Math.max(0, ...matchingLoad(sets).map(set => Number(set.rep))));
  const bestLoads = recent.map(sets => Math.max(-1, ...matchingReps(sets).map(set => Number(set.load))));
  const repCount = bestReps.filter(value => value > 0).length;
  const loadCount = bestLoads.filter(value => value >= 0).length;
  const reference = `Última referência: ${reps} reps × ${load.toLocaleString('pt-BR')} kg.`;
  const comparableCount = Math.max(repCount, loadCount);
  if (comparableCount < 3) return { message: `${reference} Faltam ${3 - comparableCount} observações comparáveis para uma tendência.` };

  const climbing = sequence => sequence.length >= 3 && sequence[0] > sequence.at(-1)
    && sequence.every((value, index) => index === 0 || sequence[index - 1] >= value);
  const effortHigh = recent[0].some(set => (Number(set.load) === load || Number(set.rep) === reps) && Number(set.effort) >= 8);
  const declining = (values, minimum) => values[0] >= minimum && values[1] >= minimum && values[0] < values[1];
  if (effortHigh || declining(bestReps, 1) || declining(bestLoads, 0)) {
    return { message: `${reference} Sugestão: manter após esforço alto ou queda recente.` };
  }
  const reachedGoal = goal.maxReps && bestReps[0] >= goal.maxReps && bestReps[1] >= goal.maxReps;
  if (reachedGoal || (!goal.maxReps && climbing(bestLoads.filter(value => value >= 0)))) {
    const increment = Number(goal.increment || 0.5);
    if (load > 0 && increment <= load * 0.05 + 1e-9) {
      return { message: `${reference} Sugestão: experimentar ${roundLoad(load + increment).toLocaleString('pt-BR')} kg.` };
    }
    return { message: `${reference} Sugestão: manter. O incremento disponível supera 5% da carga.` };
  }
  if (climbing(bestReps.filter(value => value > 0)) && (!goal.maxReps || bestReps[0] < goal.maxReps)) {
    return { message: `${reference} Sugestão: tentar ${bestReps[0] + 1} reps à mesma carga.` };
  }
  return { message: `${reference} Sugestão: manter e acompanhar as próximas sessões.` };
}

export function liveProgression(history, form, currentId, exerciseName, goal) {
  return progression(sessionsBefore(history, form, currentId, exerciseName, true), goal);
}

export function periodBounds({ end, days, start }) {
  const last = trainingDay(end);
  if (last === null) return null;
  const first = days ? last - days + 1 : trainingDay(start);
  if (first === null || first > last) return null;
  return { first, last, previousFirst: first - (last - first + 1), previousLast: first - 1 };
}

function summarize(sessions) {
  const sets = sessions.flatMap(session => session.sets);
  const volume = roundLoad(sets.reduce((sum, set) => sum + setVolume(set), 0));
  const reps = sets.reduce((sum, set) => sum + [set, ...(set.drops ?? [])].reduce((total, stage) => total + Math.max(0, Number(stage.rep) || 0), 0), 0);
  return { sessions: sessions.length, sets: sets.length, reps, volume, average: sessions.length ? roundLoad(volume / sessions.length) : 0 };
}

export function bucket(day, length) {
  if (length <= 30) return dayKey(day);
  if (length > 180) return dayKey(day).slice(0, 7);
  const weekday = new Date(day * 86400000).getUTCDay();
  return dayKey(day - ((weekday + 6) % 7));
}

function exerciseGroups(exercise, workout, catalog) {
  const groups = exercise.groups?.length ? exercise.groups : catalog.get(nameKey(exercise.name))?.groups ?? [];
  return groups.length ? groups : workout.groups ?? [];
}

export function groupWork(sessions, dimension, catalog, selectedGroup = '') {
  const rows = new Map();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      const labels = dimension === 'method' ? [session.workout.methodology || 'Sem metodologia']
        : dimension === 'exercise' ? [exercise.name]
        : exerciseGroups(exercise, session.workout, catalog);
      const sets = exercise.sets.filter(set => !set.warmup);
      for (const [key, label] of new Map((labels.length ? labels : ['Sem grupo muscular'])
        .filter(label => dimension !== 'group' || !selectedGroup || sameName(label, selectedGroup))
        .map(label => [nameKey(label), label]))) {
        if (!sets.length && dimension !== 'method') continue;
        const row = rows.get(key) ?? { key, label, sets: 0, dropsets: 0, base: 0, extra: 0, sessions: new Set() };
        if (sets.length) row.sessions.add(session);
        for (const set of sets) {
          row.sets++;
          row.base += stageVolume(set);
          if (set.drops?.length) row.dropsets++;
          for (const drop of set.drops ?? []) row.extra += stageVolume(drop);
        }
        rows.set(key, row);
      }
    }
  }
  return [...rows.values()].map(row => {
    const volume = roundLoad(row.base + row.extra);
    const sessions = row.sessions.size;
    return { ...row, extra: roundLoad(row.extra), volume, sessions, average: sessions ? volume / sessions : 0 };
  }).sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

export function analyzeHistory(history, bounds, filters, catalog) {
  const sessions = history.flatMap((workout, sortOrder) => {
    const day = trainingDay(workout.date);
    if (day === null || (filters.athlete !== null && !sameName(workout.athlete, filters.athlete))
        || (filters.method && !sameName(workout.methodology, filters.method))) return [];
    const exercises = workout.exercises.filter(exercise => {
      if (filters.exercise && !sameName(exercise.name, filters.exercise)) return false;
      if (!filters.group) return true;
      return exerciseGroups(exercise, workout, catalog).some(group => sameName(group, filters.group));
    });
    if (!exercises.length && (filters.exercise || filters.group)) return [];
    return [{ day, sortOrder, workout, exercises, sets: exercises.flatMap(exercise => exercise.sets).filter(set => !set.warmup) }];
  }).sort((a, b) => b.day - a.day || a.sortOrder - b.sortOrder);
  const current = sessions.filter(item => item.day >= bounds.first && item.day <= bounds.last);
  const previous = sessions.filter(item => item.day >= bounds.previousFirst && item.day <= bounds.previousLast);
  const length = bounds.last - bounds.first + 1;
  const buckets = new Map();
  for (let day = bounds.first; day <= bounds.last;) {
    const key = bucket(day, length);
    buckets.set(key, []);
    if (length <= 30) day += 1;
    else if (length <= 180) day = trainingDay(key) + 7;
    else {
      const next = new Date(day * 86400000);
      next.setUTCDate(1);
      next.setUTCMonth(next.getUTCMonth() + 1);
      day = +next / 86400000;
    }
  }
  const previousBuckets = new Map([...buckets.keys()].map(key => [key, []]));
  for (const session of current) buckets.get(bucket(session.day, length)).push(session);
  for (const session of previous) previousBuckets.get(bucket(session.day + length, length)).push(session);
  return { current, previous, sessions, summary: summarize(current), previousSummary: summarize(previous),
    buckets: [...buckets].map(([label, entries]) => ({ label, ...summarize(entries), previous: summarize(previousBuckets.get(label)) })) };
}
