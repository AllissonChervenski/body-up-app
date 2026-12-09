import { dayKey } from '../data/trainingStats';
import { formatDateForDisplay, formatNumber, goalUnits as units, valueLabel } from '../data/workoutFormat';

const shortDate = day => formatDateForDisplay(dayKey(day)).slice(0, 5);
const signedPercent = value => `${value > 0 ? '+' : ''}${formatNumber(value)}%`;

export function GoalScale({ metric }) {
  const { current, previous, target } = metric;
  const marks = [
    previous != null && { label: previous === current ? 'Manteve' : 'Anterior', value: previous, kind: previous === current ? 'same' : 'previous' },
    current != null && current !== previous && { label: 'Neste treino', value: current, kind: 'current' },
    target != null && { label: 'Meta', value: target, kind: 'target' },
  ].filter(Boolean);
  if (!marks.length) return null;
  const values = marks.map(mark => mark.value);
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(...values, minimum + 1);
  const pos = value => (value - minimum) / (maximum - minimum) * 100;
  const unit = units[metric.metric];
  const prevPos = previous != null ? pos(previous) : null;
  const currPos = current != null ? pos(current) : null;
  return <div className="post-scale">
    <div className="post-scale-track" aria-hidden="true">
      {prevPos != null && currPos != null && currPos !== prevPos && (
        <span
          className={`post-scale-fill ${current < previous ? 'post-scale-fill-down' : ''}`}
          style={{ left: `${Math.min(prevPos, currPos)}%`, width: `${Math.abs(currPos - prevPos)}%` }}
        />
      )}
      {marks.map(mark => <i key={mark.kind} className={`post-mark post-mark-${mark.kind}`}
        style={{ left: `${pos(mark.value)}%` }} />)}
    </div>
    <dl className="post-scale-labels">
      {marks.map(mark => <div key={mark.kind}>
        <dt><i className={`post-mark post-mark-${mark.kind}`} aria-hidden="true" />{mark.label}</dt>
        <dd>{valueLabel(mark.value, unit)}</dd>
      </div>)}
    </dl>
  </div>;
}

export function PercentageTrendChart({ trend }) {
  if (!trend || trend.points.length < 2) return null;
  const { points, label } = trend;
  const width = 360;
  const height = 112;
  const left = 42;
  const right = 22;
  const top = 18;
  const bottom = 18;
  const percents = points.map(p => p.percent);
  const maxAbs = Math.max(10, ...percents.map(v => Math.abs(v)));
  const minVal = Math.min(0, ...percents);
  const maxVal = Math.max(0, ...percents);
  const span = Math.max(maxVal - minVal, maxAbs * 0.4, 1);
  const yMin = minVal < 0 ? minVal - span * 0.15 : 0;
  const yMax = maxVal > 0 ? maxVal + span * 0.15 : span * 0.15;
  const x = index => points.length === 1 ? (left + width - right) / 2 : left + index / (points.length - 1) * (width - left - right);
  const y = value => top + (yMax - value) / (yMax - yMin) * (height - top - bottom);
  const zeroY = y(0);
  const polyline = points.map((p, i) => `${x(i)},${y(p.percent)}`).join(' ');

  return <div className="post-percent-chart">
    <div className="post-percent-header">
      <strong>{label}</strong>
      <span className="post-percent-legend">
        <i>● Evolução</i>
        <i className="down">● Regressão</i>
      </span>
    </div>
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <line className="post-plot-grid" x1={left} x2={width - right} y1={top} y2={top} />
      <line className="post-plot-zero" x1={left} x2={width - right} y1={zeroY} y2={zeroY} />
      {yMin < 0 && <line className="post-plot-grid" x1={left} x2={width - right} y1={height - bottom} y2={height - bottom} />}
      <text className="post-plot-ylabel" x={left - 6} y={top + 4}>{signedPercent(Math.round(yMax))}</text>
      <text className="post-plot-ylabel" x={left - 6} y={zeroY + 3}>0%</text>
      {yMin < 0 && <text className="post-plot-ylabel" x={left - 6} y={height - bottom + 3}>{signedPercent(Math.round(yMin))}</text>}
      <polyline className="post-percent-line" fill="none" points={polyline} />
      {points.map((p, i) => {
        const px = x(i);
        const py = y(p.percent);
        const isLast = i === points.length - 1;
        const cls = p.percent < 0 ? 'down' : p.percent > 0 ? 'up' : 'flat';
        return <g key={p.id}>
          <circle className={`post-percent-dot ${cls} ${isLast ? 'latest' : ''}`} cx={px} cy={py} r={isLast ? 4.5 : 3.2} />
          {!p.baseline && (
            <text className={`post-percent-tag ${cls}`} x={px} y={p.percent < 0 ? py + 12 : py - 7}>
              {signedPercent(p.percent)}
            </text>
          )}
        </g>;
      })}
    </svg>
    <div className="post-plot-axis" style={{ paddingLeft: `${left / width * 100}%` }}>
      <span>{shortDate(points[0].day)}</span>
      {points.length > 2 && <span>{shortDate(points[Math.floor(points.length / 2)].day)}</span>}
      <span>{shortDate(points.at(-1).day)}</span>
    </div>
  </div>;
}

function Plot({ rows, first, last, target, deadline, connect = false, unit = '' }) {
  const values = rows.filter(row => row.value !== null).map(row => row.value);
  if (target != null) values.push(target);
  if (!values.length) return null;
  const width = 360;
  const height = 144;
  const left = 52;
  const right = 18;
  const top = 16;
  const bottom = 18;
  const x = day => last === first ? (left + width - right) / 2 : left + (day - first) / (last - first) * (width - left - right);
  const max = Math.max(...values);
  const min = connect ? Math.min(...values) : 0;
  const y = value => max === min ? (top + height - bottom) / 2 : top + (max - value) / (max - min) * (height - top - bottom);
  const mid = (max + min) / 2;
  const latest = rows.findLast(row => row.value !== null);
  const segments = connect ? rows.slice(1).flatMap((row, index) => {
    const previous = rows[index];
    return row.value !== null && previous.value !== null
      ? [<line key={row.workout.id} x1={x(previous.day)} x2={x(row.day)} y1={y(previous.value)} y2={y(row.value)} />] : [];
  }) : [];
  const dates = [...new Set([first, Math.floor((first + last) / 2), last])];
  const validRows = rows.filter(row => row.value !== null);
  return <div className="post-plot" aria-hidden="true">
    <svg viewBox={`0 0 ${width} ${height}`}>
      <line className="post-plot-grid" x1={left} x2={width - right} y1={top} y2={top} />
      <line className="post-plot-grid" x1={left} x2={width - right} y1={y(mid)} y2={y(mid)} />
      <line className="post-plot-grid" x1={left} x2={width - right} y1={height - bottom} y2={height - bottom} />
      <text className="post-plot-ylabel" x={left - 6} y={top + 4}>{formatNumber(max)}</text>
      {max !== min && <text className="post-plot-ylabel" x={left - 6} y={y(mid) + 4}>{formatNumber(Math.round(mid))}</text>}
      <text className="post-plot-ylabel" x={left - 6} y={height - bottom + 4}>{formatNumber(min)}</text>
      {target != null && <line className="post-plot-target" x1={left} x2={width - right} y1={y(target)} y2={y(target)} />}
      {deadline != null && <line className="post-plot-target" x1={x(deadline)} x2={x(deadline)} y1={top} y2={height - bottom} />}
      <g className="post-plot-lines">{segments}</g>
      {rows.map((row, index) => row.value === null
        ? <path key={index} className="post-plot-gap" d={`M${x(row.day) - 3} ${height - bottom}h6`} />
        : <g key={index}>
          <circle className={row === latest ? 'post-plot-latest' : ''} cx={x(row.day)} cy={y(row.value)} r={row === latest ? 5 : 3.8} />
          {(validRows.length <= 6 || row === latest || index === 0) && (
            <text className="post-plot-val" x={x(row.day)} y={y(row.value) < top + 14 ? y(row.value) + 13 : y(row.value) - 8}>
              {formatNumber(row.value)}
            </text>
          )}
        </g>)}
    </svg>
    <div className="post-plot-axis" style={{ paddingLeft: `${left / width * 100}%` }}>
      {dates.map(day => <span key={day}>{shortDate(day)}</span>)}
    </div>
    <div className="post-plot-legend">
      <span><i className="dot" /> Sessão{unit ? ` (${unit})` : ''}</span>
      <span><i className="dot latest" /> Mais recente</span>
      {target != null && <span><i className="dash" /> Meta</span>}
    </div>
  </div>;
}

export function TrajectoryChart({ rows, metric, deadline }) {
  const latest = rows.findLast(row => row.value !== null);
  const unit = units[metric.metric];
  if (!latest) return <p>Nenhuma sessão comparável para esta referência.</p>;
  return <>
    <p><strong>Mais recente · {valueLabel(latest.value, unit)}</strong> em {formatDateForDisplay(latest.workout.date)}</p>
    <Plot rows={rows} first={Math.min(rows[0].day, deadline ?? Infinity)}
      last={Math.max(rows.at(-1).day, deadline ?? -Infinity)} target={metric.target} deadline={deadline} connect unit={unit} />
    {metric.target != null && <p className="post-chart-key">Meta · {valueLabel(metric.target, unit)}
      {deadline != null && ` · Prazo ${formatDateForDisplay(dayKey(deadline))}`}</p>}
    <details className="post-nested">
      <summary>Observações da trajetória</summary>
      <ul className="post-data-list">{rows.map(row => <li key={row.workout.id}>
        {formatDateForDisplay(row.workout.date)} · {row.workout.workoutName} · {row.value === null ? 'Sem valor comparável' : valueLabel(row.value, unit)}
      </li>)}</ul>
    </details>
  </>;
}

export function PeriodChart({ period, weeks }) {
  const weekStrip = Array.from({ length: Math.min(7, period.last - period.first + 1) }, (_, index) =>
    Math.max(period.first, period.last - 6) + index);
  const maxVolume = weeks ? Math.max(1, ...weeks.map(item => item.volume)) : 1;
  return <>
    {!weeks && <ul className="post-days" aria-label="Sessões nos últimos dias do período">
      {weekStrip.map(day => {
        const count = period.rows.filter(row => row.day === day).length;
        return <li key={day} aria-label={`${formatDateForDisplay(dayKey(day))} · ${count} ${count === 1 ? 'sessão' : 'sessões'}`}>
          <span aria-hidden="true">{shortDate(day)}</span><b className={count ? 'post-day-trained' : ''} aria-hidden="true">{count || '–'}</b>
        </li>;
      })}
    </ul>}
    {weeks ? <ol className="post-weeks" aria-label="Volume semanal">
      {weeks.map(week => <li key={week.first}>
        <span>{shortDate(week.first)}–{shortDate(week.last)}{week.partial && ' · parcial'}</span>
        <strong>{valueLabel(week.volume, 'kg·reps')}</strong>
        <span className="post-track" aria-hidden="true"><i style={{ width: `${week.volume / maxVolume * 100}%` }} /></span>
      </li>)}
    </ol> : period.rows.length > 0 && <>
      <h4>Volume por sessão</h4>
      <Plot rows={period.rows.map(row => ({ ...row, value: row.volume }))} first={period.first} last={period.last} unit="kg·reps" />
      <details className="post-nested">
        <summary>Valores por sessão</summary>
        <ul className="post-data-list">{period.rows.map(row => <li key={row.id}>
          {formatDateForDisplay(row.date)} · {valueLabel(row.volume, 'kg·reps')}
        </li>)}</ul>
      </details>
    </>}
  </>;
}
