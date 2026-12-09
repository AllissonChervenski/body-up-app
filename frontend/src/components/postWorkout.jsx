import { useEffect, useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import { compareSession, delta, exerciseHistory, exerciseResult, goalAwards, goalProgress, goalTrajectory, periodWeeks, periodWork, postWorkoutFocus, previousSessions, selectMascotState, sessionPercentTrend, sessionWork, suggestTarget, summarizeSessionInsight } from '../data/postWorkout';
import { nameKey, sameName, trainingDay } from '../data/trainingStats';
import { formatDateForDisplay, formatNumber, goalUnits as units, todayForInput, valueLabel } from '../data/workoutFormat';
import { goalKey } from '../data/workoutStore';
import { GoalScale, PercentageTrendChart, PeriodChart, TrajectoryChart } from './postWorkoutCharts';
import { StoryExportModal } from './postWorkoutStory';
import './postWorkout.css';

const metrics = [
  ['volume', 'Volume de treino', 'kg·reps'],
  ['reps', 'Repetições', 'reps'],
  ['load', 'Carga média por repetição', 'kg'],
  ['sets', 'Séries', 'séries'],
  ['exercises', 'Exercícios', 'exercícios'],
];
const signed = value => `${value > 0 ? '+' : ''}${formatNumber(value)}`;
const goalLabel = goal => {
  if (goal.metric === 'load') return `${formatNumber(goal.target)} kg para pelo menos ${goal.fixed} reps`;
  if (goal.metric === 'reps') return `${goal.target} reps a ${formatNumber(goal.fixed)} kg`;
  return `${formatNumber(goal.target)} kg·reps no exercício`;
};

function Pair({ label, unit, previous, current }) {
  const change = previous == null ? null : delta(current, previous);
  const max = Math.max(current, previous ?? 0, 1);
  return <div className="post-pair">
    <strong>{label}</strong>
    {previous != null && <div className="post-bar-line"><span>Anterior</span><span className="post-track"><i style={{ width: `${previous / max * 100}%` }} /></span><b>{formatNumber(previous)} {unit}</b></div>}
    <div className="post-bar-line"><span>Atual</span><span className="post-track"><i style={{ width: `${current / max * 100}%` }} /></span><b>{formatNumber(current)} {unit}</b></div>
    {change && <small>{signed(change.difference)} {unit} · {change.percent == null ? 'Sem base percentual' : `${signed(change.percent)}%`}</small>}
  </div>;
}

async function saveGoal({ workout, exercise, goals, history, onAdd }, value) {
  const today = todayForInput();
  const deadline = value.deadline || '';
  const duplicate = goals.some(goal => {
    if (!sameName(goal.athlete, workout.athlete) || !sameName(goal.exercise, exercise) || goal.metric !== value.metric
      || goal.fixed !== value.fixed || goal.target !== value.target || (goal.deadline || '') !== deadline) return false;
    const progress = goalProgress(goal, history);
    return !progress.hit && (goal.deadline ? goal.deadline >= today : !progress.attempted);
  });
  if (duplicate) throw new Error('Esta meta já está cadastrada.');
  const goal = { metric: value.metric, fixed: value.fixed, target: value.target, deadline,
    id: crypto.randomUUID(), exercise, athlete: workout.athlete, anchorId: workout.id, createdDay: today,
    existingIds: history.filter(item => sameName(item.athlete, workout.athlete)).map(item => item.id) };
  try {
    await onAdd(goal);
  } catch {
    throw new Error('Não foi possível salvar a meta. Tente novamente.');
  }
  return goal;
}

function GoalEditor({ exercise, workout, history, preferences, goals, onAdd, initial, onSaved }) {
  const [metric, setMetric] = useState(initial?.metric ?? 'reps');
  const [fixed, setFixed] = useState(initial?.fixed ?? '');
  const [target, setTarget] = useState(initial?.target ?? '');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const suggestion = initial ? null : suggestTarget(workout, history, exercise, preferences[goalKey(workout.athlete, exercise)]);
  const draft = { exercise, metric, fixed: Number(fixed), target: Number(target), deadline };
  const today = todayForInput();
  const sessions = exerciseHistory(workout, history, exercise);
  const remaining = trainingDay(deadline) - Math.max(trainingDay(today), trainingDay(workout.date));
  const expected = sessions.length >= 3 && remaining > 0
    ? Math.floor(remaining * (sessions.length - 1) / Math.max(1, trainingDay(workout.date) - trainingDay(sessions.at(-1).date))) : 0;
  const observations = sessions.map(item => exerciseResult(item, draft)).filter(value => value !== null);
  const baseline = observations[0];
  const step = expected && baseline != null ? Math.max(0, Number(target) - baseline) / expected : null;
  const observed = observations.length >= 3 ? Math.max(0, baseline - observations.at(-1)) / (observations.length - 1) : null;
  const increment = metric === 'load' ? Number(preferences[goalKey(workout.athlete, exercise)]?.increment ?? 0.5) : 1;
  const steps = step > 0 && metric !== 'volume' ? Math.ceil((Number(target) - baseline) / increment) : 0;
  const related = goals.filter(goal => sameName(goal.athlete, workout.athlete) && sameName(goal.exercise, exercise));

  async function add(value) {
    setError('');
    setBusy(true);
    try {
      const saved = await saveGoal({ workout, exercise, goals, history, onAdd }, value);
      setDismissed(true);
      onSaved?.(saved);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    {suggestion && !dismissed && <div className="post-pair">
      <strong>Sugestão para a próxima sessão</strong>
      <p>{suggestion.message ?? goalLabel(suggestion)}</p>
      {suggestion.metric && <>
        {suggestion.extraVolume > 0 && <p>Um passo como esse pode acrescentar {formatNumber(suggestion.extraVolume)} kg·reps em uma série.</p>}
        <div className="training-inline">
          <button className="button button-primary" disabled={busy} onClick={() => add(suggestion)}>Aceitar sugestão</button>
          {suggestion.extraVolume > 0 && <button className="button button-secondary" disabled={busy}
            onClick={() => add({ metric: 'volume', fixed: 0, target: Number((exerciseResult(workout, { exercise, metric: 'volume' }) + suggestion.extraVolume).toFixed(3)) })}>
            Usar como meta de volume
          </button>}
          <button className="button button-secondary" onClick={() => setDismissed(true)}>Dispensar</button>
        </div>
      </>}
    </div>}
    <form className="training-form" onSubmit={event => { event.preventDefault(); void add(draft); }}>
      <div className="filter-fields">
        <label className="field">Métrica<select value={metric} onChange={event => { setMetric(event.target.value); setFixed(''); setTarget(''); }}>
          <option value="reps">Repetições à mesma carga</option><option value="load">Carga para um número de reps</option><option value="volume">Volume do exercício</option>
        </select></label>
        {metric !== 'volume' && <label className="field">{metric === 'load' ? 'Repetições mínimas' : 'Carga fixa (kg)'}
          <input required type="number" min={metric === 'load' ? 1 : 0} step={metric === 'load' ? 1 : 0.001} value={fixed} onChange={event => setFixed(event.target.value)} />
        </label>}
        <label className="field">Alvo ({metric === 'reps' ? 'reps' : metric === 'load' ? 'kg' : 'kg·reps'})
          <input required type="number" min={metric === 'reps' ? 1 : 0.001} step={metric === 'reps' ? 1 : 0.001} value={target} onChange={event => setTarget(event.target.value)} />
        </label>
        <label className="field">Data limite (opcional)<input type="date" min={today} value={deadline} onChange={event => setDeadline(event.target.value)} /></label>
      </div>
      {!deadline && <small>Sem data, a meta vale para a próxima sessão com este exercício.</small>}
      {deadline && target && (step !== null
        ? <p>{expected} sessões estimadas · avanço médio de {formatNumber(step)} {metric === 'reps' ? 'reps' : metric === 'load' ? 'kg' : 'kg·reps'} por sessão.
          {steps > 0 && steps <= expected && ` Distribua ${steps} avanços nas ${expected} sessões, mantendo a referência nas demais.`}
          {((observed !== null && step > observed) || steps > expected) && ' O ritmo necessário supera o observado ou o prazo comporta poucos passos. Considere ajustar a data.'}</p>
        : <p>Faltam dados de frequência ou uma referência comparável para estimar o ritmo.</p>)}
      <button className="button button-secondary" disabled={busy}>Salvar meta</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {!initial && related.map(goal => {
      const progress = goalProgress(goal, history);
      const expired = goal.deadline ? goal.deadline < today : progress.attempted;
      const last = [workout, ...previousSessions(workout, history)].find(item => sameName(item.athlete, goal.athlete)
      && sessionWork(item).has(nameKey(exercise)) && trainingDay(item.date) <= trainingDay(today));
    const recent = last ? exerciseHistory(last, history, exercise) : [];
    const daysLeft = goal.deadline ? trainingDay(goal.deadline) - trainingDay(today) : 0;
    const projected = recent.length >= 3
      ? Math.floor(daysLeft * (recent.length - 1) / Math.max(1, trainingDay(last.date) - trainingDay(recent.at(-1).date))) : 0;
    const latest = recent.map(item => exerciseResult(item, goal)).find(value => value !== null);
    const remaining = latest == null ? null : Math.max(0, goal.target - latest);
    const unit = goal.metric === 'load' ? 'kg' : goal.metric === 'volume' ? 'kg·reps' : 'reps';
    return <div key={goal.id}>
      <p><strong>{goalLabel(goal)}</strong> · {progress.hit ? 'Atingida' : expired ? 'Encerrada' : goal.deadline ? `Até ${formatDateForDisplay(goal.deadline)}` : 'Próxima sessão'}</p>
      {!progress.hit && !expired && projected > 0 && remaining !== null && <small>Faltam {formatNumber(remaining)} {unit} · {projected} sessões estimadas · {formatNumber(remaining / projected)} {unit} por sessão.</small>}
    </div>;
    })}
  </>;
}

export function PostWorkoutGoals({ workout, history, preferences, goals, onAdd }) {
  const work = sessionWork(workout);
  const exercises = [...new Map(workout.exercises.filter(item => work.has(nameKey(item.name)))
    .map(item => [nameKey(item.name), item.name])).values()];
  const [selected, setSelected] = useState('');
  const exercise = exercises.includes(selected) ? selected : exercises[0];
  return <section className="training-panel training-form">
    <h2>Metas de treino</h2>
    {exercise ? <>
      <label className="field">Exercício<select value={exercise} onChange={event => setSelected(event.target.value)}>
        {exercises.map(item => <option key={item}>{item}</option>)}
      </select></label>
      <GoalEditor key={exercise} {...{ exercise, workout, history, preferences, goals, onAdd }} />
    </> : <p>Registre uma série de trabalho para criar uma meta.</p>}
  </section>;
}

function condition(metric) {
  if (metric.metric === 'reps') return `com ${valueLabel(metric.fixed, 'kg')}`;
  if (metric.metric === 'load') return `para ${metric.exactReps ? '' : 'pelo menos '}${metric.fixed} reps`;
  return 'de volume no exercício';
}

function mixedResult({ current, previous }) {
  const repChange = Number(current.rep) - Number(previous.rep);
  const loadChange = Number(current.load) - Number(previous.load);
  return `Você ${loadChange > 0 ? 'subiu' : 'baixou'} de ${valueLabel(previous.load, 'kg')} para ${valueLabel(current.load, 'kg')} e fez ${Math.abs(repChange)} ${Math.abs(repChange) === 1 ? 'repetição' : 'repetições'} a ${repChange > 0 ? 'mais' : 'menos'}`;
}

function resultTitle(focus, mixed) {
  if (!focus) return 'Nenhuma série de trabalho registrada';
  if (mixed) return mixedResult(mixed);
  if (focus.current == null) return 'Sem valor comparável neste treino';
  if (focus.previous == null) return `${focus.reference ? 'Referência deste treino' : 'Primeira referência'} · ${valueLabel(focus.current, units[focus.metric])} ${condition(focus)}`;
  const change = delta(focus.current, focus.previous).difference;
  if (change === 0) return `Manteve ${valueLabel(focus.current, units[focus.metric])}`;
  if (focus.metric === 'reps') {
    return `Você fez ${Math.abs(change)} ${Math.abs(change) === 1 ? 'repetição' : 'repetições'} a ${change > 0 ? 'mais' : 'menos'}`;
  }
  if (focus.metric === 'load') return `${change > 0 ? 'Aumentou' : 'Reduziu'} a carga em ${valueLabel(Math.abs(change), 'kg')}`;
  return `${change > 0 ? 'Registrou mais volume' : 'Registrou menos volume'} · ${signed(change)} kg·reps`;
}

const statusLabels = { hit: 'Atingida', active: 'Em andamento', closed: 'Encerrada', new: 'Criada depois deste treino' };

function GoalStatus({ focus, award, historical }) {
  if (!focus.id) return null;
  const unit = focus.metric === 'reps' && focus.distance === 1 ? 'repetição'
    : focus.metric === 'reps' ? 'repetições' : units[focus.metric];
  return <div className="post-goal-status">
    {focus.proof ? <p><strong>Meta atingida</strong> · {focus.proof.workoutName} · {formatDateForDisplay(focus.proof.date)}
      {award > 0 && ` · +${award} XP por metas ${focus.reachedHere ? 'nesta sessão' : 'na sessão da conquista'}`}</p>
      : focus.status === 'active' && focus.distance > 0 ? <p><strong>{focus.distance === 1 ? 'Falta' : 'Faltam'} {valueLabel(focus.distance, unit)}</strong> {condition(focus)}.</p>
        : focus.status === 'active' && focus.distance === 0 ? <p>Alvo registrado nesta sessão. A meta vale a partir do próximo treino elegível.</p>
          : <p>{focus.status === 'active' ? `Sem valor comparável para a meta de ${goalLabel(focus)} neste treino.` : statusLabels[focus.status]}
            {focus.status === 'closed' && focus.distance > 0 && ` · ${focus.distance === 1 ? 'Faltou' : 'Faltaram'} ${valueLabel(focus.distance, unit)} ${condition(focus)}`}</p>}
    {(historical || focus.currentStatus !== focus.status || focus.status === 'new') && <p>
      <strong>Situação atual · {statusLabels[focus.currentStatus]}</strong>
      {focus.currentProof && ` · ${focus.currentProof.workoutName} · ${formatDateForDisplay(focus.currentProof.date)}`}
    </p>}
  </div>;
}

function ExerciseSummary({ item }) {
  if (item.mixed) return mixedResult(item.mixed);
  if (item.previous == null) return `${valueLabel(item.current, units[item.metric])} ${condition(item)}`;
  return `${formatNumber(item.previous)} → ${valueLabel(item.current, units[item.metric])} ${condition(item)}`;
}

function ExerciseComparisons({ workout, history, model, focus }) {
  const priority = model.exercises.find(item => sameName(item.exercise, focus?.exercise));
  const others = model.exercises.filter(item => item !== priority);
  const changed = item => item.mixed || (item.previous != null && item.current !== item.previous);
  const items = [...(priority ? [priority] : []), ...others.filter(changed), ...others.filter(item => !changed(item))];
  const series = sessionWork(workout);
  if (!items.length) return null;

  function renderExercise(item) {
    const records = model.records.filter(record => sameName(record.exercise, item.exercise));
    const rows = goalTrajectory(workout, history, item);
    return <details key={item.exercise} className="post-nested post-exercise">
      <summary><strong>{item.exercise}</strong><span><ExerciseSummary item={item} /></span></summary>
      <div className="post-detail-body">
        {item.reference && <p>Referência · {item.reference.workoutName} · {formatDateForDisplay(item.reference.date)}</p>}
        {item.previous != null && item.current > item.previous && <p>Melhor que a sessão anterior do exercício.</p>}
        {records.map(record => <p key={record.metric}><strong>Recorde no histórico</strong> · <ExerciseSummary item={record} /></p>)}
        <ul className="post-data-list" aria-label="Séries de trabalho">
          {series.get(nameKey(item.exercise)).map((set, index) => <li key={index}>
            Série {index + 1} · {set.rep} reps × {valueLabel(set.load, 'kg')}
            {set.drops?.map(drop => ` · queda de carga: ${drop.rep} reps × ${valueLabel(drop.load, 'kg')}`).join('')}
          </li>)}
        </ul>
        <TrajectoryChart rows={rows} metric={item} />
      </div>
    </details>;
  }

  return <>
    <h4>Por exercício</h4>
    {items.slice(0, 3).map(renderExercise)}
    {items.length > 3 && <details className="post-nested">
      <summary>Mais exercícios ({items.length - 3})</summary>
      {items.slice(3).map(renderExercise)}
    </details>}
  </>;
}

function SessionComparison({ workout, history, report, model, focus }) {
  const { current, previous, reference, common } = report;
  const compositionChanged = previous && (common.length !== previous.exercises || common.length !== current.exercises);
  const comparison = ([key, label, unit]) => <Pair key={key} label={label} unit={unit}
    previous={previous?.[key]} current={current[key]} />;
  return <section className="post-section">
    <h3>Comparar a sessão</h3>
    <div className="post-detail-body">
      <p>{reference ? `Ficha anterior · ${reference.workoutName} · ${formatDateForDisplay(reference.date)}${report.matching ? '' : ' · Outra ficha'}`
        : 'As próximas sessões terão uma referência para comparação.'}</p>
      {compositionChanged && <details className="post-nested">
        <summary>{common.length} {common.length === 1 ? 'exercício em comum' : 'exercícios em comum'}</summary>
        {common.length ? <ul className="post-data-list">{common.map(key => <li key={key}>
          {model.exercises.find(item => nameKey(item.exercise) === key).exercise}
        </li>)}</ul> : <p>A composição da ficha mudou por completo.</p>}
      </details>}
      {metrics.slice(0, 2).map(comparison)}
      <details className="post-nested">
        <summary>Mais métricas</summary>
        <div className="post-detail-body">
          {metrics.slice(2).map(comparison)}
          {current.loadedReps < current.reps && <small>A carga média considera as repetições com carga registrada.</small>}
        </div>
      </details>
      <ExerciseComparisons {...{ workout, history, model, focus }} />
    </div>
  </section>;
}

function PeriodComparison({ workout, history, days, onDays }) {
  const [daysInput, setDaysInput] = useState(null);
  const [periodError, setPeriodError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [period, priorPeriod] = periodWork(workout, history, days) ?? [];
  const sessions = count => `${count} ${count === 1 ? 'sessão' : 'sessões'}`;
  return <section className="post-section">
    <h3>Últimos {days} dias</h3>
    <div className="post-detail-body">
      {period && <p><strong>{sessions(period.sessions)} {days === 7 ? 'nesta semana' : 'neste período'}</strong> · {sessions(priorPeriod.sessions)} {days === 7 ? 'na anterior' : 'no anterior'}</p>}
      <form className="training-inline training-form post-period-form" onSubmit={async event => {
        event.preventDefault();
        setPeriodError(false);
        setBusy(true);
        try {
          await onDays(Number(daysInput ?? days));
          setDaysInput(null);
        } catch {
          setPeriodError(true);
        } finally {
          setBusy(false);
        }
      }}>
        <label className="field">Dias<input type="number" min="1" max="90" required value={daysInput ?? days} onChange={event => setDaysInput(event.target.value)} /></label>
        <button className="button button-secondary" disabled={busy}>Aplicar período</button>
      </form>
      {periodError && <p role="alert">Não foi possível salvar o período.</p>}
      {period && <>
        <PeriodChart period={period} weeks={days > 28 ? periodWeeks(period) : null} />
        <Pair label="Volume acumulado" unit="kg·reps" current={period.volume} previous={priorPeriod.volume} />
        <Pair label="Volume médio por sessão" unit="kg·reps" current={period.average} previous={priorPeriod.sessions ? priorPeriod.average : null} />
      </>}
    </div>
  </section>;
}

function GoalTrajectory({ panel, focus, workout, history }) {
  const rows = goalTrajectory(workout, history, focus);
  const deadline = trainingDay(focus.deadline);
  const recent = exerciseHistory(workout, history, focus.exercise);
  const daysLeft = deadline - trainingDay(workout.date);
  const cadence = recent.length >= 3 ? (recent.length - 1) / Math.max(1, trainingDay(workout.date) - trainingDay(recent.at(-1).date)) : 0;
  const expected = daysLeft > 0 ? Math.floor(daysLeft * cadence) : 0;
  return <section className="post-section" ref={panel} id="post-trajectory">
    <h3 tabIndex={-1}>Trajetória {focus.id ? 'da meta' : 'do exercício'}</h3>
    <div className="post-detail-body">
      <p><strong>{focus.exercise}</strong> · {condition(focus)}</p>
      {focus.proof && <p>Meta comprovada em {focus.proof.workoutName} · {formatDateForDisplay(focus.proof.date)} · {valueLabel(exerciseResult(focus.proof, focus), units[focus.metric])}</p>}
      <TrajectoryChart {...{ rows, deadline }} metric={focus} />
      {focus.status === 'active' && focus.distance > 0 && expected > 0 && <p>
        Ritmo estimado a partir desta ficha · {valueLabel(focus.distance / expected, units[focus.metric])} por sessão em {expected} {expected === 1 ? 'sessão prevista' : 'sessões previstas'} até o prazo.
      </p>}
    </div>
  </section>;
}

const statusArrows = { up: '↑', down: '↓', mixed: '⇅', neutral: '=' };

function volumeSummaryText(volume) {
  if (!volume) return '';
  const pct = volume.percent == null ? '' : ` (${signed(volume.percent)}%)`;
  if (volume.difference > 0) return `Mais volume que no treino anterior · ${signed(volume.difference)} kg·reps${pct}`;
  if (volume.difference < 0) return `Menos volume que no treino anterior · ${signed(volume.difference)} kg·reps${pct}`;
  return 'Mesmo volume do treino anterior';
}

function WorkoutReport({ workout, history, preferences, settings, onAdd, onDays }) {
  const [selected, setSelected] = useState('');
  const [editor, setEditor] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const trajectory = useRef(null);
  const heading = useRef(null);
  const goalForm = useRef(null);
  const goals = settings.goals ?? [];
  const today = todayForInput();
  const report = compareSession(workout, history);
  const model = postWorkoutFocus(workout, history, goals,
    exercise => preferences[goalKey(workout.athlete, exercise)], today);
  const focus = model.goals.find(goal => goal.id === selected) ?? model.focus;
  const mixed = focus?.mixed ?? (focus && (focus.current == null || focus.previous == null)
    ? model.exercises.find(item => sameName(item.exercise, focus.exercise))?.mixed : null);
  const suggestion = !dismissed && (focus?.suggestion ?? (focus?.suggested ? focus : null));
  const sameScale = suggestion && suggestion.metric === focus.metric && suggestion.fixed === focus.fixed
    && (focus.metric !== 'load' || Boolean(suggestion.exactReps) === Boolean(focus.exactReps));
  const display = focus?.suggested && dismissed ? { ...focus, target: null }
    : sameScale ? { ...focus, target: suggestion.target } : focus;
  const awards = goalAwards(goals, history);
  const award = awards.get(workout.id) ?? 0;
  const xp = report.base + report.bonus + award;
  const totalXp = history.filter(item => sameName(item.athlete, workout.athlete)).reduce((sum, item) => {
    const score = item === workout ? report : compareSession(item, history);
    return sum + score.base + score.bonus + (awards.get(item.id) ?? 0);
  }, 0);
  const sessionSummary = summarizeSessionInsight(workout, report);
  const percentTrend = sessionPercentTrend(workout, history, focus);
  const mascot = selectMascotState(report, focus, Boolean(mixed), sessionSummary);
  const useSessionHeadline = Boolean(sessionSummary && sessionSummary.exercises.length > 1 && !focus?.id);
  const contextMetric = display ?? focus;
  const level = 1 + Math.floor(totalXp / 500);
  const levelXp = totalXp % 500;
  const levelPercent = Math.min(100, Math.round(levelXp / 500 * 100));

  useEffect(() => {
    if (editor) goalForm.current?.focus();
  }, [editor]);

  function selectGoal(goal) {
    setSelected(goal.id);
    setEditor(null);
    setError('');
    heading.current?.focus();
  }

  function openTrajectory() {
    trajectory.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    trajectory.current?.querySelector('h3')?.focus();
  }

  async function acceptSuggestion() {
    setError('');
    setBusy(true);
    try {
      selectGoal(await saveGoal({ workout, exercise: focus.exercise, goals, history, onAdd }, suggestion));
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <section className="post-banner" aria-labelledby="post-result">
      <div className="post-result-top">
        <div className="post-result-copy">
          {useSessionHeadline ? <>
            <p className="post-exercise-name">Resumo do treino · {sessionSummary.counts.total} exercícios comparáveis</p>
            <h3 id="post-result" ref={heading} tabIndex={-1}>{sessionSummary.title}</h3>
            <p className="post-session-volume">{volumeSummaryText(sessionSummary.volume)}</p>
          </> : <>
            {focus && <p className="post-exercise-name">{focus.exercise}{contextMetric.metric === 'reps' && ` · ${valueLabel(contextMetric.fixed, 'kg')}`}</p>}
            <h3 id="post-result" ref={heading} tabIndex={-1}>{resultTitle(focus, mixed)}</h3>
            {sessionSummary && <div className="post-session-overview">
              <strong>{sessionSummary.title}</strong>
              <span>{volumeSummaryText(sessionSummary.volume)}</span>
            </div>}
          </>}
          {focus?.record && <p className="post-record">Recorde no histórico</p>}
        </div>
        <div className="post-reward">
          <div key={mascot.id} className={`post-avatar post-avatar-state-${mascot.id} ${mascot.mood > 0 ? `post-avatar-${mascot.id === 'max' ? 'max' : focus?.metric ?? 'volume'}` : mascot.mood < 0 ? 'post-avatar-down' : ''}`}
            data-mascot-state={mascot.id} aria-hidden="true">
            <img src={mascot.src} alt="" width="96" height="96" decoding="async" />
          </div>
          <div className="post-xp">
            <div className="post-xp-head">
              <strong>+{xp} XP · Nível {level}</strong>
            </div>
            <div className="post-xp-bar" role="progressbar" aria-label="XP até o próximo nível" aria-valuemin={0} aria-valuemax={500} aria-valuenow={levelXp}>
              <i style={{ width: `${levelPercent}%` }} />
            </div>
            <small className="post-xp-meta">{levelXp}/500 XP · {report.base} base · {report.bonus} desemp. · {award} metas</small>
          </div>
        </div>
      </div>
      <div className="post-banner-body">
        {sessionSummary && sessionSummary.exercises.length > 1 && <ul className="post-session-chips" aria-label="Resumo por exercício">
          {sessionSummary.exercises.map(item => <li key={item.key} className={`post-chip-${item.status}`}>
            <span>{statusArrows[item.status]}</span> {item.name}
          </li>)}
        </ul>}
        {display && <>
          {focus.previous != null && focus.current != null && focus.previous !== focus.current && <>
            <p className="post-change"><strong><ExerciseSummary item={focus} /></strong>
              {delta(focus.current, focus.previous).percent != null && <span>{signed(delta(focus.current, focus.previous).percent)}%</span>}</p>
          </>}
          {(display.previous != null || display.target != null) && <GoalScale metric={display} />}
          {display.reference && <p className="post-source">Referência · {display.reference.workoutName} · {formatDateForDisplay(display.reference.date)}</p>}
          <GoalStatus focus={focus} award={awards.get(focus.proof?.id) ?? 0} historical={trainingDay(workout.date) < trainingDay(today)} />
          <PercentageTrendChart trend={percentTrend} />
          {suggestion && !sameScale && <p>Sugestão · {goalLabel(suggestion)}</p>}
          {!editor && <div className="training-inline">
            {focus.id ? <button className="button button-primary" onClick={openTrajectory}>Ver trajetória da meta</button>
              : suggestion ? <>
                <button className="button button-primary" disabled={busy} onClick={acceptSuggestion}>Aceitar meta</button>
                <button className="button button-secondary" disabled={busy} onClick={() => setEditor(suggestion)}>Ajustar</button>
                <button className="button button-secondary" disabled={busy} onClick={() => { setDismissed(true); setError(''); heading.current?.focus(); }}>Dispensar</button>
              </> : <button className="button button-primary" onClick={() => setEditor({ metric: focus.metric, fixed: focus.fixed })}>Definir meta</button>}
            {focus.id && focus.status !== 'active' && <button className="button button-secondary"
              onClick={() => setEditor({ metric: focus.metric, fixed: focus.fixed })}>Definir nova meta</button>}
            <button type="button" className="button button-secondary post-story-trigger" onClick={() => setStoryOpen(true)}>
              <Share2 size={16} aria-hidden="true" /> Exportar Story
            </button>
          </div>}
          {error && <p role="alert">{error}</p>}
          {editor && <div className="post-goal-editor training-form">
            <h4 ref={goalForm} tabIndex={-1}>Meta para {focus.exercise}</h4>
            <GoalEditor history={history} workout={workout} preferences={preferences} goals={goals}
              exercise={focus.exercise} onAdd={onAdd} initial={editor} onSaved={selectGoal} />
            <button className="button button-secondary" onClick={() => { setEditor(null); heading.current?.focus(); }}>Cancelar</button>
          </div>}
          {model.goals.some(goal => goal.id !== focus.id) && <details className="post-nested">
            <summary>Outras metas</summary>
            <ul className="post-data-list post-other-goals">
              {model.goals.filter(goal => goal.id !== focus.id).map(goal => <li key={goal.id}>
                <button className="button button-secondary" disabled={busy} onClick={() => selectGoal(goal)}>
                  {goal.exercise} · {goalLabel(goal)} · {statusLabels[goal.status]}
                </button>
              </li>)}
            </ul>
          </details>}
        </>}
      </div>
    </section>
    {display && <GoalTrajectory panel={trajectory} {...{ workout, history }} focus={display} />}
    <SessionComparison {...{ workout, history, report, model, focus }} />
    <PeriodComparison {...{ workout, history, onDays }} days={settings.days ?? 7} />
    {storyOpen && <StoryExportModal
      data={{
        workout,
        history,
        report,
        focus: display ?? focus,
        mixed,
        sessionSummary,
        percentTrend,
        xp,
        totalXp,
        mascot,
        days: settings.days ?? 7,
      }}
      onClose={() => setStoryOpen(false)}
    />}
  </>;
}

export function PostWorkoutDialog({ id, history, loadingError, onRetry, onClose, ...props }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  const workout = history?.find(item => item.id === id);
  return <dialog ref={dialog} className="post-dialog" aria-labelledby="post-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="post-heading">
      <div><h2 id="post-title">Insights do treino</h2>{workout && <p>{workout.workoutName} · {trainingDay(workout.date) === trainingDay(todayForInput()) ? 'Hoje' : formatDateForDisplay(workout.date)}</p>}</div>
      <button className="button button-secondary" onClick={onClose}>Fechar</button>
    </header>
    {workout ? <WorkoutReport {...props} {...{ workout, history }} /> : <p role="status">
      {loadingError ? 'Não foi possível carregar o histórico.' : history ? 'Treino indisponível no histórico.' : 'Carregando histórico…'}
    </p>}
    {loadingError && <button className="button button-secondary" onClick={onRetry}>Tentar novamente</button>}
  </dialog>;
}
