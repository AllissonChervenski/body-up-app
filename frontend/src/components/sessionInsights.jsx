import { useEffect, useState } from 'react';
import { adjustValue, compareSets, suggestedRest } from '../data/trainingStats';
import { formatLoad, formatNumber } from '../data/workoutFormat';

const calculationFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 9 });
const signed = value => `${value > 0 ? '+' : ''}${formatNumber(value)}`;

export function SeriesComparison({ title, current, previous, showValues = false }) {
  if (!previous) return null;
  const change = current?.rep !== '' && current?.rep != null ? compareSets(current, previous) : null;
  const describe = (item, unit, equal) => item.difference === 0 ? equal
    : `${signed(item.difference)} ${unit}${item.percent === null ? '' : ` (${signed(item.percent)}%)`}`;
  return <div className="series-comparison">
    <strong>{title}</strong>
    {showValues && <span>{previous.rep} reps × {formatLoad(Number(previous.load))}</span>}
    {change && <span>
      {describe(change.rep, 'reps', 'Mesmas reps')} · {describe(change.load, 'kg', 'Mesma carga')} · {describe(change.volume, 'kg de volume', 'Mesmo volume')}
    </span>}
  </div>;
}

export function AdjustmentGuide({ current, previous, increment, onApply }) {
  const [source, setSource] = useState('current');
  const [field, setField] = useState('load');
  const [percent, setPercent] = useState('-10');
  const reference = source === 'previous' && previous ? previous : current;
  const base = Number(reference?.[field]);
  const valid = reference?.[field] !== '' && Number.isFinite(base) && base >= 0 && percent !== ''
    && Number.isFinite(Number(percent)) && Number(percent) >= -100 && Number(percent) <= 1000;
  const result = valid && adjustValue(base, Number(percent), field === 'load' ? increment || 0.5 : 1);
  const unit = field === 'load' ? 'kg' : 'reps';

  return <details className="training-details adjustment">
    <summary>Guia de ajuste para a próxima série</summary>
    <div className="filter-fields">
      <label className="field"><span>Referência</span><select value={previous ? source : 'current'} onChange={event => setSource(event.target.value)}>
        <option value="current">Série atual</option>{previous && <option value="previous">Última vez neste treino</option>}
      </select></label>
      <label className="field"><span>Ajustar</span><select value={field} onChange={event => setField(event.target.value)}>
        <option value="load">Carga</option><option value="rep">Repetições</option>
      </select></label>
      <label className="field"><span>Variação (%)</span><input type="number" min="-100" max="1000" step="any" inputMode="decimal" value={percent}
        onChange={event => setPercent(event.target.value)} /></label>
    </div>
    {result ? <p>{formatNumber(base)} {unit} → <strong>{calculationFormat.format(result.exact)} {unit}</strong>. Aplicável{' '}
      <strong>{formatNumber(result.applied)} {unit}</strong>{result.percent !== null && ` (${signed(result.percent)}%)`}.</p>
      : <p>Informe uma referência e uma variação válida.</p>}
    <button type="button" className="button button-secondary" disabled={!result} onClick={() => onApply(field, result.applied)}>Aplicar à próxima série</button>
  </details>;
}

export function RestSuggestion({ set, previous, onStart }) {
  const suggestion = suggestedRest(set.effort, set, previous);
  const [seconds, setSeconds] = useState('');
  return <div className="training-form">
    <p><strong>Descanso sugerido de {suggestion.seconds} s.</strong> {suggestion.reason}</p>
    <div className="training-inline">
      <label className="field"><span>Segundos</span><input type="number" min="1" max="3600" value={seconds || suggestion.seconds}
        onChange={event => setSeconds(event.target.value)} /></label>
      <button className="button button-secondary" type="button" onClick={() => {
        const duration = Number(seconds || suggestion.seconds);
        if (duration >= 1 && duration <= 3600) onStart(Math.round(duration));
      }}>Iniciar descanso</button>
    </div>
  </div>;
}

export function RestTimer({ timer, onChange }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!timer.endsAt) return;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [timer.endsAt]);
  const remaining = timer.endsAt ? Math.max(0, Math.min(timer.seconds, Math.ceil((timer.endsAt - now) / 1000))) : timer.seconds;
  const time = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  const start = seconds => {
    const started = Date.now();
    setNow(started);
    onChange({ seconds, endsAt: started + seconds * 1000 });
  };
  return <div className="rest-timer">
    <strong>{remaining ? `Descanso ${time}` : 'Descanso concluído'}</strong>
    {timer.endsAt && remaining > 0
      ? <button type="button" className="button button-secondary" onClick={() => onChange({
        endsAt: null, seconds: Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000)),
      })}>Pausar</button>
      : remaining > 0 && <button type="button" className="button button-secondary" onClick={() => start(remaining)}>Retomar</button>}
    <button type="button" className="button button-secondary" onClick={() => {
      const seconds = timer.endsAt ? Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000)) : timer.seconds;
      if (timer.endsAt) start(seconds + 30);
      else onChange({ endsAt: null, seconds: seconds + 30 });
    }}>+30 s</button>
    <button type="button" className="button button-secondary" onClick={() => onChange(null)}>{remaining ? 'Pular' : 'Fechar'}</button>
  </div>;
}
