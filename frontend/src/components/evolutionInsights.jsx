import { Fragment, useState } from 'react';
import { methodColors } from '../data/catalog';
import { delta, groupWork, nameKey } from '../data/trainingStats';
import { formatNumber } from '../data/workoutFormat';
import { SelectField } from './trainingLibrary';

const dimensions = { method: 'Metodologia', exercise: 'Exercício', group: 'Grupo muscular' };
const methodName = session => session.workout.methodology || 'Sem metodologia';
const kg = value => `${formatNumber(value)} kg`;
const percent = value => `${formatNumber(value)}%`;

export function MethodScatter({ rows, catalogEntries, history }) {
  const colors = methodColors(catalogEntries, history);
  const maxVolume = Math.max(1, ...rows.map(row => row.volume));
  const maxSets = Math.max(1, ...rows.map(row => row.sets));
  const [active, setActive] = useState('');
  const describe = row => `${row.label} · ${kg(row.volume)} · ${formatNumber(row.sets)} séries`;
  const selection = rows.find(row => row.key === active);
  return <section className="training-panel training-form">
    <h2>Volume e séries por metodologia</h2>
    {rows.length ? <>
      <span>Séries de trabalho</span>
      <div className="scatter-grid">
        <div className="scatter-ticks"><span>{formatNumber(maxSets)}</span><span>0</span></div>
        <div className="scatter-plot">
          {rows.map(row => <button type="button" key={row.key} className="scatter-point"
            style={{ '--method-color': colors.get(row.key), zIndex: active === row.key ? 1 : undefined, left: `${6 + 88 * row.volume / maxVolume}%`, bottom: `${6 + 88 * row.sets / maxSets}%` }}
            title={describe(row)} aria-label={describe(row)} aria-pressed={active === row.key}
            onClick={() => setActive(row.key)} onFocus={() => setActive(row.key)} />)}
        </div>
        <div className="scatter-range"><span>0</span><span>{formatNumber(maxVolume)}</span></div>
      </div>
      <span>Volume de trabalho (kg)</span>
      <div className="method-legend" aria-label="Legenda de metodologias">
        {rows.map(row => <button type="button" key={row.key} aria-pressed={active === row.key}
          style={{ '--method-color': colors.get(row.key) }} onClick={() => setActive(row.key)}>
          <span aria-hidden="true" />{row.label}
        </button>)}
      </div>
      {selection && <p role="status">{describe(selection)}</p>}
      <details className="training-details"><summary>Ver dados do gráfico</summary>
        <div className="chart-scroll"><table className="analysis-table"><thead><tr><th>Metodologia</th><th>Volume (kg)</th><th>Séries</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.key}><th scope="row">{row.label}</th><td>{formatNumber(row.volume)}</td><td>{formatNumber(row.sets)}</td></tr>)}</tbody>
        </table></div>
      </details>
    </> : <p>Nenhuma metodologia no período selecionado.</p>}
  </section>;
}

export function DropsetInsights({ sessions, catalog, group }) {
  const [dimension, setDimension] = useState('method');
  const rows = groupWork(sessions, dimension, catalog, group);
  return <section className="training-panel training-form">
    <h2>Séries de trabalho e dropsets</h2>
    <label className="field"><span>Agrupar por</span><select value={dimension} onChange={event => setDimension(event.target.value)}>
      {Object.entries(dimensions).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    {rows.some(row => row.sets) ? <>
      <p className="analysis-message">O acréscimo compara o volume das quedas com o volume das etapas iniciais.</p><div className="chart-scroll"><table className="analysis-table">
      <thead><tr><th>{dimensions[dimension]}</th><th>Séries</th><th>Dropsets</th><th>Volume (kg)</th><th>Acréscimo (kg)</th></tr></thead>
      <tbody>{rows.filter(row => row.sets).map(row => <tr key={row.key}><th scope="row">{row.label}</th>
        <td>{formatNumber(row.sets)}</td><td>{formatNumber(row.dropsets)}</td><td>{formatNumber(row.volume)}</td>
        <td>{formatNumber(row.extra)}{row.base > 0 && <small>{percent(100 * row.extra / row.base)}</small>}</td>
      </tr>)}</tbody>
    </table></div></> : <p>Nenhuma série de trabalho no período selecionado.</p>}
  </section>;
}

function change(current, baseline) {
  const { difference, percent: ratio } = delta(current, baseline);
  const sign = value => value > 0 ? '+' : '';
  return <>{sign(difference)}{formatNumber(difference)}{ratio !== null && <small>{sign(ratio)}{percent(ratio)}</small>}</>;
}

export function MethodComparison({ sessions, catalog, group }) {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [dimension, setDimension] = useState('exercise');
  const methods = [...new Map(sessions.map(session => [nameKey(methodName(session)), methodName(session)])).values()].sort();
  const left = methods.includes(first) ? first : methods[0];
  const rightOptions = methods.filter(method => method !== left);
  const right = rightOptions.includes(second) ? second : rightOptions[0];
  const aggregate = method => groupWork(sessions.filter(session => nameKey(methodName(session)) === nameKey(method)), dimension, catalog, group);
  const baseline = new Map(aggregate(left).map(row => [row.key, row]));
  const comparison = new Map(aggregate(right).map(row => [row.key, row]));
  return <section className="training-panel training-form">
    <h2>Comparar metodologias</h2>
    <div className="filter-fields">
      <SelectField label="Metodologia de referência" values={methods} value={left ?? ''} onChange={setFirst} first="Selecione" />
      <SelectField label="Metodologia comparada" values={rightOptions} value={right ?? ''} onChange={setSecond} first="Selecione" />
      <label className="field"><span>Comparar por</span><select value={dimension} onChange={event => setDimension(event.target.value)}>
        <option value="exercise">Exercício</option><option value="group">Grupo muscular</option>
      </select></label>
    </div>
    {right && (baseline.size || comparison.size) ? <div className="chart-scroll"><table className="analysis-table">
      <thead><tr><th rowSpan={2} scope="col">{dimensions[dimension]}</th>
        <th colSpan={3} scope="colgroup">{left}</th><th colSpan={3} scope="colgroup">{right}</th>
        <th colSpan={2} scope="colgroup">Diferença</th></tr>
        <tr>{[left, right, 'difference'].map((_, index) => <Fragment key={index}>
          <th scope="col">Total (kg)</th><th scope="col">Média (kg/sessão)</th>
          {index < 2 && <th scope="col">Sessões</th>}
        </Fragment>)}</tr></thead>
      <tbody>{[...new Set([...baseline.keys(), ...comparison.keys()])].map(key => {
        const a = baseline.get(key);
        const b = comparison.get(key);
        return <tr key={key}><th scope="row">{(a ?? b).label}</th>
          {[a, b].map((row, i) => <Fragment key={i}>{row ? <>
            <td>{formatNumber(row.volume)}</td><td>{formatNumber(row.average)}</td><td>{formatNumber(row.sessions)}</td>
          </> : <td colSpan={3}>Sem séries</td>}</Fragment>)}
          {a && b ? <><td>{change(b.volume, a.volume)}</td><td>{change(b.average, a.average)}</td></>
            : <td colSpan={2}>Dados insuficientes</td>}
        </tr>;
      })}</tbody>
    </table></div> : <p>Dados insuficientes para comparar duas metodologias.</p>}
  </section>;
}
