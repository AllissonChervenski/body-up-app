const numberFormat = new Intl.NumberFormat('pt-BR');

export function formatNumber(value) {
  return numberFormat.format(value);
}

export const goalUnits = { load: 'kg', reps: 'reps', volume: 'kg·reps' };

export function valueLabel(value, unit) {
  return `${formatNumber(value)} ${unit}`;
}

export function formatLoad(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return `${formatNumber(value)} kg`;
  return /kg$/i.test(value.trim()) ? value : `${value} kg`;
}

export function formatDateForInput(date = '') {
  if (date.includes('-')) return date.slice(0, 10);
  const [day, month, year] = date.split('/');
  if (!year) return '';
  return `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

export function formatDateForDisplay(date) {
  return formatDateForInput(date).split('-').reverse().join('/');
}

export function todayForInput() {
  return new Date().toLocaleDateString('sv-SE');
}

export function countReps(sets) {
  return sets.reduce((total, set) => total + (set.warmup ? 0 : [set, ...(set.drops ?? [])].reduce((sum, stage) => sum + (Number(stage.rep) || 0), 0)), 0);
}

export function importSeries(exercise) {
  const series = exercise.series ?? Array.from({ length: exercise.sets || 1 }, () => ({}));
  return series.map(({ warmup, dropCount }, index) => ({
    label: String(index + 1), rep: '', load: '', warmup,
    drops: Array.from({ length: dropCount ?? 0 }, () => ({ rep: '', load: '' })),
  }));
}

export function plannedExercises(workout) {
  return workout.exercises.map(({ name, groups, sets }) => ({
    name, groups: groups ?? [], sets: sets.length || null,
    series: sets.length ? sets.map(set => ({ warmup: Boolean(set.warmup), dropCount: set.drops?.length ?? 0 })) : null,
  }));
}
