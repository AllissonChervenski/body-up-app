import { useState } from 'react';
import { analyzeHistory, dayKey, delta, nameKey, periodBounds, progression } from '../data/trainingStats';
import { formatDateForDisplay, formatNumber, todayForInput } from '../data/workoutFormat';
import { goalKey } from '../data/workoutStore';
import { SelectField } from './trainingLibrary';

const metrics = {
  volume: 'Volume de carga (kg)', reps: 'Repetições', sets: 'Séries', sessions: 'Sessões', average: 'Volume médio por sessão (kg)',
};
const dateLabel = key => key.length === 7 ? key.split('-').reverse().join('/') : formatDateForDisplay(key);
const signed = value => `${value > 0 ? '+' : ''}${formatNumber(value)}`;

function MetricChart({ rows, metric, title, fixedMaximum }) {
  const paired = rows.some(row => row.previous);
  const maximum = fixedMaximum ?? Math.max(1, ...rows.flatMap(row => [row[metric] ?? 0, row.previous?.[metric] ?? 0]));
  return <section className="training-panel training-form">
    <h2>{title}</h2>
    {paired && <div className="chart-legend"><span>Período atual</span><span>Período anterior</span></div>}
    <div className="metric-chart" aria-hidden="true">
      {rows.map(row => <div key={row.label} title={`${dateLabel(row.label)} · ${formatNumber(row[metric] ?? 0)}`}
        className="chart-column">
          <div className="chart-bar" style={{ height: `${(row[metric] ?? 0) * 100 / maximum}%` }} />
          {paired && <div className="chart-bar chart-bar-previous" style={{ height: `${(row.previous?.[metric] ?? 0) * 100 / maximum}%` }} />}
        </div>)}
    </div>
    {!!rows.length && <div className="chart-range"><span>{dateLabel(rows[0].label)}</span><span>{dateLabel(rows.at(-1).label)}</span></div>}
    <details className="training-details"><summary>Ver dados do gráfico</summary>
      <table className="analysis-table"><thead><tr><th scope="col">Data</th><th scope="col">{paired ? `${title} no período atual` : title}</th>{paired && <th scope="col">Período anterior</th>}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.label}><td>{dateLabel(row.label)}</td><td>{row[metric] == null ? '—' : formatNumber(row[metric])}</td>{paired && <td>{formatNumber(row.previous[metric])}</td>}</tr>)}</tbody>
      </table>
    </details>
  </section>;
}

function GoalsForm({ initial, onSave }) {
  const [min, setMin] = useState(initial?.minReps ?? '');
  const [max, setMax] = useState(initial?.maxReps ?? '');
  const [increment, setIncrement] = useState(initial?.increment ?? '');
  const [status, setStatus] = useState('');

  return <form className="training-form" onSubmit={async event => {
    event.preventDefault();
    if (Boolean(min) !== Boolean(max) || (max && Number(max) < Number(min))) {
      setStatus('Informe os dois limites da faixa em ordem crescente ou deixe a faixa vazia.');
      return;
    }
    try {
      await onSave({ minReps: min ? Number(min) : null, maxReps: max ? Number(max) : null, increment: increment ? Number(increment) : null });
      setStatus('Meta salva.');
    } catch {
      setStatus('Falha ao salvar a meta. Tente novamente.');
    }
  }}>
    <div className="filter-fields">
      <label className="field"><span>Mínimo de reps</span><input type="number" min="1" value={min} onChange={event => setMin(event.target.value)} /></label>
      <label className="field"><span>Máximo de reps</span><input type="number" min="1" value={max} onChange={event => setMax(event.target.value)} /></label>
      <label className="field"><span>Incremento em kg</span><input type="number" min="0.001" step="0.001" inputMode="decimal" value={increment} onChange={event => setIncrement(event.target.value)} /></label>
    </div>
    <button className="button button-secondary">Salvar meta</button>
    <p role="status">{status}</p>
  </form>;
}

function ExerciseAnalysis({ analysis, overall, athlete, exercise, goals, onGoal, bounds }) {
  const [comparison, setComparison] = useState('load');
  const [target, setTarget] = useState('');
  const sets = analysis.current.flatMap(item => item.sets).filter(set => Number(set.load) >= 0 && Number(set.rep) > 0);
  const values = [...new Set(sets.map(set => String(comparison === 'load' ? set.rep : set.load)))].sort((a, b) => Number(b) - Number(a));
  const selection = values.includes(target) ? target : values[0];
  const compareRows = days => {
    const rows = new Map();
    for (const day of days) {
      const label = dayKey(day.day);
      const matching = day.sets.filter(set => Number(set.rep) > 0 && Number(set.load) >= 0
        && String(comparison === 'load' ? set.rep : set.load) === selection);
      const best = matching.length ? Math.max(...matching.map(set => Number(comparison === 'load' ? set.load : set.rep))) : null;
      const efforts = matching.filter(set => set.effort != null && Number(comparison === 'load' ? set.load : set.rep) === best)
        .map(set => Number(set.effort));
      const previous = rows.get(label) ?? { best: null, efforts: [] };
      if (best !== null && (previous.best === null || best >= previous.best)) {
        rows.set(label, { best, efforts: best === previous.best ? [...previous.efforts, ...efforts] : efforts });
      }
    }
    return [...rows].sort(([a], [b]) => a.localeCompare(b)).map(([label, row]) => ({
      label, best: row.best, effort: row.efforts.length ? row.efforts.reduce((a, b) => a + b, 0) / row.efforts.length : null,
    }));
  };
  const rows = compareRows(analysis.current);
  const comparablePrevious = compareRows(analysis.previous);
  const record = sets.length ? Math.max(...sets.map(set => Number(set.load))) : null;
  const allRecord = overall.flatMap(item => item.sets).filter(set => Number(set.load) >= 0 && Number(set.rep) > 0);
  const key = athlete === null ? null : goalKey(athlete, exercise);
  const advice = key === null ? 'Selecione um atleta para receber uma sugestão individual.'
    : progression(overall.filter(item => item.day <= bounds.last), goals[key]).message;
  const comparisonTitle = comparison === 'load' ? 'Maior carga para as mesmas reps (kg)' : 'Mais reps à mesma carga';

  return <>
    <section className="training-panel training-form">
      <h2>{exercise}</h2>
      {record !== null && <p>Maior carga no período <strong>{formatNumber(record)} kg</strong>.
        {' '}Recorde até {dateLabel(dayKey(bounds.last))} <strong>{formatNumber(Math.max(...allRecord.map(set => Number(set.load)), record))} kg</strong>.</p>}
      <p>{advice}</p>
      {key !== null && <details className="training-details"><summary>Definir faixa de reps e incremento</summary>
        <GoalsForm key={key} initial={goals[key]} onSave={value => onGoal(key, value)} />
      </details>}
      <div className="filter-fields">
        <label className="field"><span>Comparar</span><select value={comparison} onChange={event => { setComparison(event.target.value); setTarget(''); }}>
          <option value="load">Carga para as mesmas reps</option><option value="rep">Reps à mesma carga</option>
        </select></label>
        <SelectField label={comparison === 'load' ? 'Reps de referência' : 'Carga de referência (kg)'}
          values={values} value={selection ?? ''} onChange={setTarget} first="Sem referência" />
      </div>
      {rows.length > 0 && comparablePrevious.length > 0 && <p>Diferença entre as melhores séries dos períodos
        {' '}<strong>{signed(Math.max(...rows.map(row => row.best)) - Math.max(...comparablePrevious.map(row => row.best)))}
          {comparison === 'load' ? ' kg' : ' reps'}</strong>.</p>}
    </section>
    {rows.length > 0 && <MetricChart rows={rows} metric="best" title={comparisonTitle} />}
    {rows.some(row => row.effort != null) && <MetricChart rows={rows} metric="effort" fixedMaximum={10} title="Esforço percebido em séries comparáveis (0 a 10)" />}
  </>;
}

export function Evolution({ history, library, goals, onGoal }) {
  const [period, setPeriod] = useState('30');
  const [start, setStart] = useState(todayForInput);
  const [end, setEnd] = useState(todayForInput);
  const [athlete, setAthlete] = useState(null);
  const [exercise, setExercise] = useState('');
  const [group, setGroup] = useState('');
  const [method, setMethod] = useState('');
  const [metric, setMetric] = useState('volume');
  const athletes = [...new Map(history.map(item => [nameKey(item.athlete), item.athlete])).values()];
  const currentAthlete = athlete ?? (athletes.length === 1 ? athletes[0] : null);
  const exercises = [...new Map(history.flatMap(workout => workout.exercises).map(item => [nameKey(item.name), item.name])).values()].sort();
  const existingGroups = [...new Set([...library.groups, ...history.flatMap(item => [
    ...(item.groups ?? []), ...item.exercises.flatMap(exercise => exercise.groups ?? []),
  ])])].sort();
  const existingMethods = [...new Set([...library.methods, ...history.map(item => item.methodology).filter(Boolean)])].sort();
  const bounds = periodBounds({ start, end, days: Number(period) || null });
  const analysis = bounds && analyzeHistory(history, bounds, { athlete: currentAthlete, exercise, group, method }, library.historyExercises);
  const overall = exercise && bounds ? analyzeHistory(history, bounds, {
    athlete: currentAthlete, exercise, group: '', method: '',
  }, library.historyExercises).sessions.filter(item => item.day <= bounds.last) : [];

  return <section className="training-screen" id="evolucao" tabIndex={-1} aria-labelledby="evolution-title">
    <h1 id="evolution-title">Evolução</h1>
    <div className="training-panel training-form">
      <div className="filter-fields">
        <label className="field"><span>Período</span><select value={period} onChange={event => setPeriod(event.target.value)}>
          {[7, 30, 90, 180, 365].map(days => <option key={days} value={days}>Últimos {days} dias</option>)}
          <option value="custom">Personalizado</option>
        </select></label>
        {period === 'custom' && <label className="field"><span>Início</span><input type="date" value={start} onChange={event => setStart(event.target.value)} /></label>}
        <label className="field"><span>Fim do período</span><input type="date" value={end} onChange={event => setEnd(event.target.value)} /></label>
        {athletes.length > 1 && <label className="field"><span>Atleta</span>
          <select value={athlete ?? '__all'} onChange={event => setAthlete(event.target.value === '__all' ? null : event.target.value)}>
            <option value="__all">Todos</option>{athletes.map(item => <option key={item} value={item}>{item || 'Sem nome'}</option>)}
          </select>
        </label>}
        <SelectField label="Exercício" values={exercises} value={exercise} onChange={setExercise} />
        <SelectField label="Grupo muscular" values={existingGroups} value={group} onChange={setGroup} />
        <SelectField label="Metodologia" values={existingMethods} value={method} onChange={setMethod} />
      </div>
      {bounds ? <p>{dateLabel(dayKey(bounds.first))} a {dateLabel(dayKey(bounds.last))} · Comparação com{' '}
        {dateLabel(dayKey(bounds.previousFirst))} a {dateLabel(dayKey(bounds.previousLast))}</p> : <p role="status">Informe um período válido.</p>}
    </div>
    {analysis && <>
      {!analysis.summary.sessions && <p className="training-panel">Nenhum treino neste período para os filtros selecionados.</p>}
      <dl className="metric-cards">
        {Object.entries(metrics).map(([key, title]) => {
          const change = delta(analysis.summary[key], analysis.previousSummary[key]);
          return <div className="training-panel" key={key}><dt>{title}</dt><dd><strong>{formatNumber(analysis.summary[key])}</strong></dd>
            <dd>{signed(change.difference)}{change.percent === null ? '' : ` (${signed(change.percent)}%)`} em relação ao período anterior</dd></div>;
        })}
      </dl>
      <label className="field"><span>Indicador do gráfico</span>
        <select value={metric} onChange={event => setMetric(event.target.value)}>
          {Object.entries(metrics).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select>
      </label>
      <MetricChart rows={analysis.buckets} metric={metric} title={metrics[metric]} />
      {exercise && <ExerciseAnalysis key={exercise} {...{ analysis, overall, athlete: currentAthlete, exercise, goals, onGoal, bounds }} />}
    </>}
  </section>;
}
