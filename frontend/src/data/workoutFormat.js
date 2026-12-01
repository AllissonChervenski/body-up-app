const numberFormat = new Intl.NumberFormat('pt-BR');

export function formatNumber(value) {
  return numberFormat.format(value);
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
  return sets.reduce((total, set) => total + (Number(set.rep) || 0), 0);
}
