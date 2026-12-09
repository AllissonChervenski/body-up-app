import { Capacitor, registerPlugin } from '@capacitor/core';
import { delta, periodWork, sessionPercentTrend, summarizeSessionInsight } from './postWorkout.js';
import { dayKey } from './trainingStats.js';
import { formatDateForDisplay, formatDateForInput, formatNumber, goalUnits, valueLabel } from './workoutFormat.js';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

const storySharePlugin = registerPlugin('StoryShare');

const COLORS = {
  ink: '#251e35',
  muted: '#5f556c',
  yellow: '#ffdf78',
  surface: '#f8f5fc',
  white: '#ffffff',
  accent: '#5933be',
  accentDark: '#42238f',
  accentSoft: '#eee6fc',
  line: '#ded5e6',
  controlLine: '#9383a4',
  danger: '#a9253e',
  gold: '#876000',
};

const STATUS_ARROWS = { up: '↑', down: '↓', mixed: '⇅', neutral: '=' };

const percentFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const signed = value => `${value > 0 ? '+' : ''}${formatNumber(value)}`;
const signedPercent = value => `${value > 0 ? '+' : ''}${percentFormat.format(value)}%`;
const shortDate = day => formatDateForDisplay(dayKey(day)).slice(0, 5);

function buildHeadline({ sessionSummary, focus, mixed, showLoads }) {
  if (sessionSummary && sessionSummary.exercises.length > 1 && !focus?.id) {
    return {
      eyebrow: `Resumo do treino · ${sessionSummary.counts.total} exercícios`,
      title: sessionSummary.title,
    };
  }
  if (!focus) {
    return { eyebrow: 'Insights do treino', title: 'Treino registrado' };
  }
  const eyebrow = focus.exercise
    ? (focus.metric === 'reps' && showLoads && focus.fixed != null
      ? `${focus.exercise} · ${valueLabel(focus.fixed, 'kg')}`
      : focus.exercise)
    : 'Insights do treino';

  if (mixed) {
    const repChange = Number(mixed.current.rep) - Number(mixed.previous.rep);
    if (!showLoads) {
      return {
        eyebrow,
        title: `Ajuste de carga e ${Math.abs(repChange)} ${Math.abs(repChange) === 1 ? 'rep' : 'reps'} a ${repChange > 0 ? 'mais' : 'menos'}`,
      };
    }
    const loadChange = Number(mixed.current.load) - Number(mixed.previous.load);
    return {
      eyebrow,
      title: `${loadChange > 0 ? 'Subiu' : 'Baixou'} para ${valueLabel(mixed.current.load, 'kg')} (${repChange > 0 ? '+' : ''}${repChange} reps)`,
    };
  }
  if (focus.current == null) return { eyebrow, title: 'Sessão registrada' };
  if (focus.previous == null) {
    const refText = (!showLoads && focus.metric !== 'reps')
      ? 'Primeira referência registrada'
      : `Primeira referência · ${valueLabel(focus.current, goalUnits[focus.metric])}`;
    return { eyebrow, title: refText };
  }
  const change = delta(focus.current, focus.previous).difference;
  if (change === 0) {
    return {
      eyebrow,
      title: (!showLoads && focus.metric !== 'reps')
        ? 'Desempenho mantido'
        : `Manteve ${valueLabel(focus.current, goalUnits[focus.metric])}`,
    };
  }
  if (focus.metric === 'reps') {
    return {
      eyebrow,
      title: `Você fez ${Math.abs(change)} ${Math.abs(change) === 1 ? 'repetição' : 'repetições'} a ${change > 0 ? 'mais' : 'menos'}`,
    };
  }
  if (focus.metric === 'load') {
    return {
      eyebrow,
      title: showLoads
        ? `${change > 0 ? 'Aumentou' : 'Reduziu'} a carga em ${valueLabel(Math.abs(change), 'kg')}`
        : `${change > 0 ? 'Aumentou' : 'Reduziu'} a carga (${signedPercent(delta(focus.current, focus.previous).percent ?? 0)})`,
    };
  }
  return {
    eyebrow,
    title: change > 0 ? 'Mais volume registrado' : 'Menos volume registrado',
  };
}

function buildVolumeLine(volume, showLoads) {
  if (!volume) return '';
  const pct = volume.percent == null ? '' : signedPercent(volume.percent);
  if (volume.difference > 0) {
    return showLoads
      ? `Mais volume · ${signed(volume.difference)} kg·reps${pct ? ` (${pct})` : ''}`
      : `Mais volume que no treino anterior${pct ? ` (${pct})` : ''}`;
  }
  if (volume.difference < 0) {
    return showLoads
      ? `Menos volume · ${signed(volume.difference)} kg·reps${pct ? ` (${pct})` : ''}`
      : `Menos volume que no treino anterior${pct ? ` (${pct})` : ''}`;
  }
  return 'Mesmo volume do treino anterior';
}

export function buildStoryModel(
  { workout, history, report, focus = null, mixed = null, sessionSummary, percentTrend, xp, totalXp, mascot, days = 7 },
  options = {},
) {
  const showXp = options.showXp ?? true;
  const showLoads = options.showLoads ?? true;
  const summary = sessionSummary === undefined ? summarizeSessionInsight(workout, report) : sessionSummary;
  const trend = percentTrend === undefined ? sessionPercentTrend(workout, history, focus) : percentTrend;
  const headline = buildHeadline({ sessionSummary: summary, focus, mixed, showLoads });
  const level = 1 + Math.floor(totalXp / 500);
  const levelXp = totalXp % 500;
  const levelPercent = Math.min(100, Math.round(levelXp / 500 * 100));

  const scaleAllowed = focus
    && (focus.previous != null || focus.target != null)
    && (showLoads || focus.metric === 'reps');

  const scale = scaleAllowed
    ? {
        exercise: focus.exercise,
        metric: focus.metric,
        unit: goalUnits[focus.metric],
        previous: focus.previous ?? null,
        current: focus.current ?? null,
        target: focus.target ?? null,
      }
    : null;

  const barDefs = showLoads
    ? [
        ['volume', 'Volume total', 'kg·reps'],
        ['reps', 'Repetições', 'reps'],
        ['load', 'Carga média', 'kg'],
      ]
    : [
        ['reps', 'Repetições', 'reps'],
        ['sets', 'Séries de trabalho', 'séries'],
        ['exercises', 'Exercícios', 'exercícios'],
      ];

  const sessionBars = report.previous
    ? barDefs.slice(0, 2).map(([key, label, unit]) => {
        const previous = report.previous[key];
        const current = report.current[key];
        const change = delta(current, previous);
        return { key, label, unit, previous, current, difference: change.difference, percent: change.percent };
      })
    : [];

  const [period] = periodWork(workout, history, days) ?? [];
  const periodPoints = (!report.previous && period?.rows?.length)
    ? period.rows.map(row => ({
        id: row.id,
        day: row.day,
        date: row.date,
        value: showLoads ? row.volume : row.reps,
      }))
    : [];

  const isoDate = formatDateForInput(workout.date) || 'treino';
  const slug = (workout.workoutName || 'treino')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'treino';

  return {
    filename: `body-up-story-${isoDate}-${slug}.png`,
    workoutName: workout.workoutName || 'Treino',
    athlete: workout.athlete || '',
    dateDisplay: formatDateForDisplay(workout.date),
    eyebrow: headline.eyebrow,
    title: headline.title,
    volumeLine: summary ? buildVolumeLine(summary.volume, showLoads) : '',
    chips: summary?.exercises?.length > 1
      ? summary.exercises.slice(0, 6).map(item => ({
          key: item.key,
          name: item.name,
          status: item.status,
          arrow: STATUS_ARROWS[item.status] ?? '=',
        }))
      : [],
    extraChipsCount: summary?.exercises?.length > 6 ? summary.exercises.length - 6 : 0,
    mascot: {
      id: mascot.id,
      src: mascot.src,
      label: mascot.label,
    },
    xp: showXp
      ? { gained: xp, level, levelXp, levelPercent }
      : null,
    scale,
    percentTrend: trend && trend.points.length >= 2 ? trend : null,
    sessionBars,
    periodPoints,
    periodUnit: showLoads ? 'kg·reps' : 'reps',
    totalsLine: showLoads
      ? `${formatNumber(report.current.sets)} séries · ${formatNumber(report.current.reps)} reps · ${formatNumber(report.current.volume)} kg·reps`
      : `${formatNumber(report.current.sets)} séries · ${formatNumber(report.current.reps)} reps · ${formatNumber(report.current.exercises)} exercícios`,
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Não foi possível carregar imagem: ${src}`));
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillCard(ctx, { x, y, w, h, r = 24, fill = COLORS.white, shadow = 8, strokeWidth = 3, borderColor = COLORS.ink }) {
  if (shadow > 0) {
    ctx.save();
    roundRectPath(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fillStyle = COLORS.ink;
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeWidth > 0) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
  }
  ctx.restore();
}

function drawAppIcon(ctx, x, y, size) {
  ctx.save();
  roundRectPath(ctx, x, y, size, size, Math.round(size * 0.22));
  ctx.fillStyle = COLORS.accent;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();

  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(-35 * Math.PI / 180);
  ctx.fillStyle = COLORS.white;
  const s = size / 108;
  ctx.fillRect(-27 * s, -4 * s, 54 * s, 8 * s);
  ctx.fillRect(-22 * s, -12 * s, 9 * s, 24 * s);
  ctx.fillRect(-12 * s, -18 * s, 9 * s, 36 * s);
  ctx.fillRect(3 * s, -18 * s, 9 * s, 36 * s);
  ctx.fillRect(13 * s, -12 * s, 9 * s, 24 * s);
  ctx.restore();
}

function wrapLines(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (last.length > 3 && ctx.measureText(last).width > maxWidth) {
      last = `${last.slice(0, -2)}…`;
    }
    lines[maxLines - 1] = last;
  }
  return lines;
}

function drawCoverImage(ctx, img, width, height) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = width / height;
  let drawW = width;
  let drawH = height;
  let offsetX = 0;
  let offsetY = 0;
  if (imgRatio > canvasRatio) {
    drawH = height;
    drawW = height * imgRatio;
    offsetX = (width - drawW) / 2;
  } else {
    drawW = width;
    drawH = width / imgRatio;
    offsetY = (height - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawBackground(ctx, backgroundImage) {
  if (backgroundImage) {
    drawCoverImage(ctx, backgroundImage, STORY_WIDTH, STORY_HEIGHT);
    const scrim = ctx.createLinearGradient(0, 0, 0, STORY_HEIGHT);
    scrim.addColorStop(0, 'rgba(22, 16, 36, 0.42)');
    scrim.addColorStop(0.35, 'rgba(22, 16, 36, 0.24)');
    scrim.addColorStop(1, 'rgba(22, 16, 36, 0.56)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    return;
  }

  ctx.fillStyle = COLORS.yellow;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  ctx.save();
  ctx.strokeStyle = 'rgba(37, 30, 53, 0.14)';
  ctx.lineWidth = 2;
  const step = 28;
  for (let x = 0; x <= STORY_WIDTH; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, STORY_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= STORY_HEIGHT; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STORY_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function rgbaWhite(alpha) {
  return `rgba(255, 255, 255, ${alpha})`;
}

function rgbaSoftPurple(alpha) {
  return `rgba(238, 230, 252, ${alpha})`;
}

function rgbaSurface(alpha) {
  return `rgba(248, 245, 252, ${alpha})`;
}

function drawScaleSection(ctx, scale, x, y, w, panelFill = COLORS.surface, theme = {}) {
  const { text = COLORS.ink, muted = COLORS.muted, accentText = COLORS.accentDark, border = COLORS.line, trackBg = COLORS.line } = theme;
  const height = 178;
  roundRectPath(ctx, x, y, w, height, 18);
  ctx.fillStyle = panelFill;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  const marks = [
    scale.previous != null && {
      label: scale.previous === scale.current ? 'Manteve' : 'Anterior',
      value: scale.previous,
      kind: scale.previous === scale.current ? 'same' : 'previous',
    },
    scale.current != null && scale.current !== scale.previous && {
      label: 'Neste treino',
      value: scale.current,
      kind: 'current',
    },
    scale.target != null && {
      label: 'Meta',
      value: scale.target,
      kind: 'target',
    },
  ].filter(Boolean);

  ctx.fillStyle = accentText;
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Escala · ${scale.exercise}`, x + 24, y + 36);

  const values = marks.map(m => m.value);
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(...values, minimum + 1);
  const trackX = x + 36;
  const trackW = w - 72;
  const trackY = y + 76;
  const posX = v => trackX + (v - minimum) / (maximum - minimum) * trackW;

  ctx.strokeStyle = trackBg;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(trackX, trackY);
  ctx.lineTo(trackX + trackW, trackY);
  ctx.stroke();

  if (scale.previous != null && scale.current != null && scale.current !== scale.previous) {
    const p1 = posX(scale.previous);
    const p2 = posX(scale.current);
    ctx.strokeStyle = scale.current < scale.previous ? COLORS.danger : COLORS.accent;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(Math.min(p1, p2), trackY);
    ctx.lineTo(Math.max(p1, p2), trackY);
    ctx.stroke();
  }

  for (const mark of marks) {
    const mx = posX(mark.value);
    ctx.save();
    if (mark.kind === 'target') {
      ctx.translate(mx, trackY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = COLORS.yellow;
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 4;
      ctx.fillRect(-11, -11, 22, 22);
      ctx.strokeRect(-11, -11, 22, 22);
    } else {
      ctx.beginPath();
      ctx.arc(mx, trackY, 12, 0, Math.PI * 2);
      ctx.fillStyle = mark.kind === 'previous' ? COLORS.white : COLORS.accent;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = COLORS.accent;
      ctx.stroke();
    }
    ctx.restore();
  }

  const colW = (w - 48) / Math.max(1, marks.length);
  marks.forEach((mark, idx) => {
    const lx = x + 24 + idx * colW;
    ctx.fillStyle = muted;
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(mark.label, lx, y + 124);
    ctx.fillStyle = text;
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(valueLabel(mark.value, scale.unit), lx, y + 156);
  });

  return y + height + 24;
}

function drawPercentTrendSection(ctx, trend, x, y, w, panelFill = COLORS.surface, theme = {}) {
  const { text = COLORS.ink, muted = COLORS.muted, accentText = COLORS.accentDark, border = COLORS.line, dangerText = COLORS.danger } = theme;
  const height = 296;
  roundRectPath(ctx, x, y, w, height, 18);
  ctx.fillStyle = panelFill;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = text;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(trend.label, x + 24, y + 38);

  ctx.font = '700 19px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accentText;
  ctx.fillText('● Evolução', x + w - 268, y + 38);
  ctx.fillStyle = dangerText;
  ctx.fillText('● Regressão', x + w - 140, y + 38);

  const { points } = trend;
  const chartLeft = x + 98;
  const chartRight = x + w - 42;
  const chartTop = y + 74;
  const chartBottom = y + height - 56;
  const percents = points.map(p => p.percent);
  const maxAbs = Math.max(10, ...percents.map(v => Math.abs(v)));
  const minVal = Math.min(0, ...percents);
  const maxVal = Math.max(0, ...percents);
  const span = Math.max(maxVal - minVal, maxAbs * 0.4, 1);
  const yMin = minVal < 0 ? minVal - span * 0.18 : 0;
  const yMax = maxVal > 0 ? maxVal + span * 0.18 : span * 0.18;

  const px = i => points.length === 1 ? (chartLeft + chartRight) / 2 : chartLeft + i / (points.length - 1) * (chartRight - chartLeft);
  const py = v => chartTop + (yMax - v) / (yMax - yMin) * (chartBottom - chartTop);
  const zeroY = py(0);

  ctx.save();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(chartLeft, chartTop);
  ctx.lineTo(chartRight, chartTop);
  if (yMin < 0) {
    ctx.moveTo(chartLeft, chartBottom);
    ctx.lineTo(chartRight, chartBottom);
  }
  ctx.stroke();

  ctx.strokeStyle = muted;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.moveTo(chartLeft, zeroY);
  ctx.lineTo(chartRight, zeroY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = muted;
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  if (maxVal > 0) {
    ctx.fillText(signedPercent(Math.round(yMax)), chartLeft - 14, chartTop + 7);
  }
  ctx.fillText('0%', chartLeft - 14, zeroY + 7);
  if (yMin < 0) {
    ctx.fillText(signedPercent(Math.round(yMin)), chartLeft - 14, chartBottom + 7);
  }
  ctx.textAlign = 'left';

  ctx.save();
  ctx.strokeStyle = theme.lineStroke ?? COLORS.accent;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach((p, i) => {
    const cx = px(i);
    const cy = py(p.percent);
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.restore();

  points.forEach((p, i) => {
    const cx = px(i);
    const cy = py(p.percent);
    const isLast = i === points.length - 1;
    const dotColor = p.percent < 0 ? dangerText : p.percent > 0 ? (theme.lineStroke ?? COLORS.accent) : muted;
    ctx.beginPath();
    ctx.arc(cx, cy, isLast ? 10 : 7, 0, Math.PI * 2);
    ctx.fillStyle = dotColor;
    ctx.fill();
    if (isLast) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = text;
      ctx.stroke();
    }
    if (!p.baseline) {
      ctx.fillStyle = p.percent < 0 ? dangerText : accentText;
      ctx.font = '800 20px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const labelY = p.percent < 0 ? Math.min(chartBottom + 20, cy + 28) : Math.max(chartTop - 8, cy - 16);
      ctx.fillText(signedPercent(p.percent), cx, labelY);
      ctx.textAlign = 'left';
    }
  });

  ctx.fillStyle = muted;
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(shortDate(points[0].day), chartLeft, y + height - 16);
  if (points.length > 2) {
    ctx.textAlign = 'center';
    ctx.fillText(shortDate(points[Math.floor(points.length / 2)].day), (chartLeft + chartRight) / 2, y + height - 16);
  }
  ctx.textAlign = 'right';
  ctx.fillText(shortDate(points.at(-1).day), chartRight, y + height - 16);
  ctx.textAlign = 'left';

  return y + height + 24;
}

function drawSessionBarsSection(ctx, bars, x, y, w, panelFill = COLORS.surface, theme = {}) {
  const { text = COLORS.ink, muted = COLORS.muted, accentText = COLORS.accentDark, border = COLORS.line, dangerText = COLORS.danger, trackBg = COLORS.accentSoft } = theme;
  const rowH = 122;
  const height = 62 + bars.length * rowH;
  roundRectPath(ctx, x, y, w, height, 18);
  ctx.fillStyle = panelFill;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = text;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Comparação da sessão (Anterior × Atual)', x + 24, y + 38);

  let rowY = y + 66;
  for (const bar of bars) {
    const maxVal = Math.max(bar.previous, bar.current, 1);
    const pctText = bar.percent == null ? '' : ` · ${signedPercent(bar.percent)}`;
    ctx.fillStyle = text;
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(bar.label, x + 24, rowY + 20);

    ctx.fillStyle = bar.difference < 0 ? dangerText : accentText;
    ctx.font = '700 21px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${signed(bar.difference)} ${bar.unit}${pctText}`, x + w - 24, rowY + 20);
    ctx.textAlign = 'left';

    const labelW = 104;
    const valW = 178;
    const trackX = x + 24 + labelW;
    const trackW = w - 48 - labelW - valW;

    ctx.fillStyle = muted;
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    ctx.fillText('Anterior', x + 24, rowY + 54);
    roundRectPath(ctx, trackX, rowY + 38, trackW, 20, 8);
    ctx.fillStyle = trackBg;
    ctx.fill();
    const prevW = Math.max(12, bar.previous / maxVal * trackW);
    roundRectPath(ctx, trackX, rowY + 38, prevW, 20, 8);
    ctx.fillStyle = COLORS.white;
    ctx.fill();
    ctx.strokeStyle = COLORS.controlLine;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = muted;
    ctx.font = '700 19px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${formatNumber(bar.previous)} ${bar.unit}`, x + w - 24, rowY + 54);
    ctx.textAlign = 'left';

    ctx.fillStyle = text;
    ctx.font = '700 19px system-ui, -apple-system, sans-serif';
    ctx.fillText('Atual', x + 24, rowY + 90);
    roundRectPath(ctx, trackX, rowY + 74, trackW, 20, 8);
    ctx.fillStyle = trackBg;
    ctx.fill();
    const currW = Math.max(12, bar.current / maxVal * trackW);
    roundRectPath(ctx, trackX, rowY + 74, currW, 20, 8);
    ctx.fillStyle = bar.difference < 0 ? COLORS.danger : COLORS.accent;
    ctx.fill();
    ctx.fillStyle = text;
    ctx.font = '800 19px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${formatNumber(bar.current)} ${bar.unit}`, x + w - 24, rowY + 90);
    ctx.textAlign = 'left';

    rowY += rowH;
  }

  return y + height + 24;
}

function drawPeriodScatterSection(ctx, points, unit, x, y, w, panelFill = COLORS.surface, theme = {}) {
  const { text = COLORS.ink, muted = COLORS.muted, border = COLORS.line } = theme;
  const height = 270;
  roundRectPath(ctx, x, y, w, height, 18);
  ctx.fillStyle = panelFill;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = text;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Resumo por sessão (${unit})`, x + 24, y + 38);

  const chartLeft = x + 98;
  const chartRight = x + w - 42;
  const chartTop = y + 72;
  const chartBottom = y + height - 54;
  const maxVal = Math.max(1, ...points.map(p => p.value));
  const px = i => points.length === 1 ? (chartLeft + chartRight) / 2 : chartLeft + i / (points.length - 1) * (chartRight - chartLeft);
  const py = v => chartTop + (maxVal - v) / maxVal * (chartBottom - chartTop);

  ctx.save();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  for (const val of [maxVal, maxVal / 2, 0]) {
    const gy = py(val);
    ctx.beginPath();
    ctx.moveTo(chartLeft, gy);
    ctx.lineTo(chartRight, gy);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = muted;
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(formatNumber(maxVal), chartLeft - 14, chartTop + 7);
  ctx.fillText(formatNumber(Math.round(maxVal / 2)), chartLeft - 14, py(maxVal / 2) + 7);
  ctx.fillText('0', chartLeft - 14, chartBottom + 7);
  ctx.textAlign = 'left';

  points.forEach((p, i) => {
    const cx = px(i);
    const cy = py(p.value);
    const isLast = i === points.length - 1;
    ctx.beginPath();
    ctx.arc(cx, cy, isLast ? 10 : 7, 0, Math.PI * 2);
    ctx.fillStyle = theme.lineStroke ?? COLORS.accent;
    ctx.fill();
    if (isLast) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = text;
      ctx.stroke();
    }
    ctx.fillStyle = text;
    ctx.font = '700 19px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(formatNumber(p.value), cx, cy < chartTop + 26 ? cy + 28 : cy - 16);
    ctx.fillStyle = muted;
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(shortDate(p.day), cx, y + height - 16);
    ctx.textAlign = 'left';
  });

  return y + height + 24;
}

export async function renderStoryCanvas(model, options = {}) {
  const { backgroundImage = null, cardOpacity = 0.88, contentScale = 1 } = options;
  const hasPhoto = Boolean(backgroundImage);
  const rawOpacity = Number.isFinite(Number(cardOpacity)) ? Number(cardOpacity) : 0.88;
  const alpha = Math.max(0, Math.min(1, rawOpacity));
  const scale = Math.max(0.65, Math.min(1, Number(contentScale) || 1));
  const isTransparent = alpha < 0.08;
  const useLightText = hasPhoto && alpha < 0.42;

  const cardFill = alpha === 0 ? 'rgba(255, 255, 255, 0)' : rgbaWhite(alpha);
  const panelFill = alpha === 0
    ? 'rgba(248, 245, 252, 0)'
    : rgbaSurface(hasPhoto ? Math.max(0, alpha - 0.05) : Math.max(0, alpha * 0.92));
  const purpleFill = alpha === 0 ? 'rgba(238, 230, 252, 0)' : rgbaSoftPurple(Math.min(1, alpha + 0.04));
  const cardShadow = alpha < 0.25 ? 0 : 8;
  const cardBorder = isTransparent
    ? (useLightText ? 'rgba(255, 255, 255, 0.35)' : 'rgba(37, 30, 53, 0.32)')
    : COLORS.ink;
  const cardStroke = isTransparent ? 2 : 3;

  const theme = useLightText
    ? {
        text: COLORS.white,
        muted: 'rgba(243, 237, 249, 0.88)',
        accentText: COLORS.yellow,
        dangerText: '#ff8da1',
        border: 'rgba(255, 255, 255, 0.28)',
        trackBg: 'rgba(255, 255, 255, 0.22)',
        lineStroke: COLORS.yellow,
      }
    : {
        text: COLORS.ink,
        muted: COLORS.muted,
        accentText: COLORS.accentDark,
        dangerText: COLORS.danger,
        border: isTransparent ? 'rgba(37, 30, 53, 0.22)' : COLORS.line,
        trackBg: isTransparent ? 'rgba(37, 30, 53, 0.14)' : COLORS.accentSoft,
        lineStroke: COLORS.accent,
      };

  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, backgroundImage);

  const marginX = 64;
  const contentW = STORY_WIDTH - marginX * 2;

  // Header inside Instagram safe area (below y=125) with app icon
  const headerY = 136;
  const brandW = 248;
  fillCard(ctx, { x: marginX, y: headerY, w: brandW, h: 64, r: 16, fill: COLORS.accentSoft, shadow: 5 });
  drawAppIcon(ctx, marginX + 12, headerY + 10, 44);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('Body', marginX + 68, headerY + 42);
  const bodyW = ctx.measureText('Body ').width;
  ctx.fillStyle = COLORS.accentDark;
  ctx.fillText('Up', marginX + 68 + bodyW, headerY + 42);

  const metaText = `${model.workoutName} · ${model.dateDisplay}`;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  const metaPillW = Math.min(contentW - brandW - 20, Math.max(260, ctx.measureText(metaText).width + 44));
  const metaPillX = STORY_WIDTH - marginX - metaPillW;
  fillCard(ctx, { x: metaPillX, y: headerY, w: metaPillW, h: 64, r: 16, fill: cardFill, shadow: alpha < 0.25 ? 0 : 5, strokeWidth: cardStroke, borderColor: cardBorder });
  ctx.fillStyle = theme.text;
  const [metaLine] = wrapLines(ctx, metaText, metaPillW - 36, 1);
  ctx.fillText(metaLine, metaPillX + 22, headerY + 41);

  // Scaled Main Content (Hero + Charts)
  const heroY = 232;
  const rightColW = 316;
  const gap = 28;
  const leftColW = contentW - rightColW - gap;
  const heroH = model.xp ? 464 : 380;

  const sectionsCount = (model.scale ? 1 : 0)
    + (model.percentTrend ? 1 : 0)
    + (model.sessionBars.length ? 1 : model.periodPoints.length ? 1 : 0);

  let chartsContentH = 44;
  if (model.scale) chartsContentH += 178 + 24;
  if (model.percentTrend) chartsContentH += 296 + 24;
  if (model.sessionBars.length) chartsContentH += (62 + model.sessionBars.length * 122) + 24;
  else if (model.periodPoints.length) chartsContentH += 270 + 24;
  if (!sectionsCount) chartsContentH = 140;

  const defaultChartsY = heroY + heroH + 34;
  const maxChartsY = 1700 - chartsContentH;
  const chartsY = hasPhoto
    ? Math.max(defaultChartsY, Math.min(maxChartsY, defaultChartsY + Math.round((maxChartsY - defaultChartsY) * 0.65)))
    : defaultChartsY;

  ctx.save();
  if (scale < 1) {
    const anchorY = hasPhoto ? 1700 : (heroY + (chartsY + chartsContentH - heroY) / 2);
    ctx.translate(STORY_WIDTH / 2, anchorY);
    ctx.scale(scale, scale);
    ctx.translate(-STORY_WIDTH / 2, -anchorY);
  }
  if (useLightText) {
    ctx.shadowColor = 'rgba(18, 12, 28, 0.78)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
  }

  fillCard(ctx, { x: marginX, y: heroY, w: leftColW, h: heroH, r: 28, fill: cardFill, shadow: cardShadow, strokeWidth: cardStroke, borderColor: cardBorder });

  ctx.fillStyle = theme.accentText;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  const [eyebrowLine] = wrapLines(ctx, model.eyebrow, leftColW - 56, 1);
  ctx.fillText(eyebrowLine, marginX + 28, heroY + 48);

  ctx.fillStyle = theme.text;
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  const titleLines = wrapLines(ctx, model.title, leftColW - 56, 3);
  let cursorY = heroY + 106;
  for (const line of titleLines) {
    ctx.fillText(line, marginX + 28, cursorY);
    cursorY += 54;
  }

  if (model.volumeLine) {
    ctx.fillStyle = theme.accentText;
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    const volLines = wrapLines(ctx, model.volumeLine, leftColW - 56, 2);
    cursorY += 8;
    for (const line of volLines) {
      ctx.fillText(line, marginX + 28, cursorY);
      cursorY += 32;
    }
  } else {
    ctx.fillStyle = theme.muted;
    ctx.font = '600 23px system-ui, -apple-system, sans-serif';
    cursorY += 8;
    ctx.fillText(model.totalsLine, marginX + 28, cursorY);
    cursorY += 34;
  }

  if (model.chips.length) {
    let chipX = marginX + 28;
    let chipY = Math.max(cursorY + 12, heroY + heroH - 126);
    const maxChipX = marginX + leftColW - 28;
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    const items = [...model.chips];
    if (model.extraChipsCount > 0) {
      items.push({ key: 'more', name: `+${model.extraChipsCount}`, status: 'neutral', arrow: '' });
    }
    for (const chip of items) {
      const label = chip.arrow ? `${chip.arrow} ${chip.name}` : chip.name;
      const chipW = Math.min(leftColW - 56, ctx.measureText(label).width + 30);
      if (chipX + chipW > maxChipX) {
        chipX = marginX + 28;
        chipY += 46;
      }
      if (chipY + 38 > heroY + heroH - 16) break;
      roundRectPath(ctx, chipX, chipY, chipW, 38, 19);
      ctx.fillStyle = isTransparent
        ? (useLightText ? 'rgba(37, 30, 53, 0.55)' : 'rgba(255, 255, 255, 0.45)')
        : (chip.status === 'up' ? COLORS.accentSoft : chip.status === 'mixed' ? COLORS.yellow : COLORS.surface);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = chip.status === 'up' ? (useLightText ? COLORS.yellow : COLORS.accent) : chip.status === 'down' ? theme.dangerText : theme.border;
      ctx.stroke();
      ctx.fillStyle = useLightText
        ? (chip.status === 'down' ? theme.dangerText : COLORS.white)
        : (chip.status === 'up' ? COLORS.accentDark : chip.status === 'down' ? COLORS.danger : COLORS.ink);
      const [cl] = wrapLines(ctx, label, chipW - 20, 1);
      ctx.fillText(cl, chipX + 15, chipY + 26);
      chipX += chipW + 10;
    }
  }

  // Right Column: Chibi Mascot + Purple XP Card
  const rightX = marginX + leftColW + gap;
  try {
    const mascotImg = await loadImage(model.mascot.src);
    const mascotSize = model.xp ? 284 : 316;
    const mascotX = rightX + (rightColW - mascotSize) / 2;
    const mascotY = heroY + (model.xp ? 4 : 30);
    if (hasPhoto) {
      const glow = ctx.createRadialGradient(
        mascotX + mascotSize / 2, mascotY + mascotSize / 2, 24,
        mascotX + mascotSize / 2, mascotY + mascotSize / 2, mascotSize * 0.56,
      );
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(mascotX + mascotSize / 2, mascotY + mascotSize / 2, mascotSize * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(37, 30, 53, 0.25)';
    ctx.shadowOffsetY = 8;
    ctx.shadowBlur = 12;
    ctx.drawImage(mascotImg, mascotX, mascotY, mascotSize, mascotSize);
    ctx.restore();
  } catch {
    // Continue rendering story even if mascot image fails in a headless test environment
  }

  if (model.xp) {
    const xpY = heroY + 300;
    const xpH = 164;
    fillCard(ctx, { x: rightX, y: xpY, w: rightColW, h: xpH, r: 22, fill: purpleFill, shadow: alpha < 0.25 ? 0 : 6, strokeWidth: cardStroke, borderColor: cardBorder });
    ctx.fillStyle = theme.text;
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(`+${model.xp.gained} XP`, rightX + 24, xpY + 46);
    ctx.fillStyle = theme.accentText;
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Nível ${model.xp.level}`, rightX + rightColW - 24, xpY + 46);
    ctx.textAlign = 'left';

    const barX = rightX + 24;
    const barY = xpY + 68;
    const barW = rightColW - 48;
    const barH = 26;
    roundRectPath(ctx, barX, barY, barW, barH, 13);
    ctx.fillStyle = isTransparent ? 'rgba(255, 255, 255, 0.25)' : COLORS.white;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = useLightText ? COLORS.white : COLORS.ink;
    ctx.stroke();

    const fillW = Math.max(18, barW * model.xp.levelPercent / 100);
    roundRectPath(ctx, barX + 2, barY + 2, Math.min(barW - 4, fillW), barH - 4, 11);
    ctx.fillStyle = useLightText ? COLORS.yellow : COLORS.accent;
    ctx.fill();

    ctx.fillStyle = theme.muted;
    ctx.font = '700 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${model.xp.levelXp}/500 XP para o próximo`, rightX + 24, xpY + 132);
  }

  fillCard(ctx, { x: marginX, y: chartsY, w: contentW, h: chartsContentH, r: 28, fill: cardFill, shadow: cardShadow, strokeWidth: cardStroke, borderColor: cardBorder });

  let innerY = chartsY + 28;
  const innerX = marginX + 28;
  const innerW = contentW - 56;

  if (model.scale) {
    innerY = drawScaleSection(ctx, model.scale, innerX, innerY, innerW, panelFill, theme);
  }
  if (model.percentTrend) {
    innerY = drawPercentTrendSection(ctx, model.percentTrend, innerX, innerY, innerW, panelFill, theme);
  }
  if (model.sessionBars.length) {
    innerY = drawSessionBarsSection(ctx, model.sessionBars, innerX, innerY, innerW, panelFill, theme);
  } else if (model.periodPoints.length) {
    innerY = drawPeriodScatterSection(ctx, model.periodPoints, model.periodUnit, innerX, innerY, innerW, panelFill, theme);
  } else if (!sectionsCount) {
    ctx.fillStyle = theme.muted;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(model.totalsLine, innerX, innerY + 46);
  }

  ctx.restore();

  // Footer inside safe area (above y=1780)
  const footerText = model.athlete
    ? `${model.athlete} · Body Up · Diário de treino`
    : 'Body Up · Diário de treino';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  const footerW = Math.min(contentW, ctx.measureText(footerText).width + 52);
  const footerX = (STORY_WIDTH - footerW) / 2;
  const footerY = 1732;
  fillCard(ctx, { x: footerX, y: footerY, w: footerW, h: 52, r: 26, fill: purpleFill, shadow: alpha < 0.25 ? 0 : 4, strokeWidth: cardStroke, borderColor: cardBorder });
  ctx.fillStyle = theme.accentText;
  ctx.textAlign = 'center';
  ctx.fillText(footerText, STORY_WIDTH / 2, footerY + 34);
  ctx.textAlign = 'left';

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));

  return { canvas, dataUrl, blob, base64, filename: model.filename };
}

export function canWebShareFiles() {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare !== 'function') return false;
  try {
    const probe = new File([new Uint8Array(1)], 'story.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export async function exportStoryImage({ blob, base64, filename, mode = 'share' }) {
  if (Capacitor.getPlatform() === 'android') {
    if (mode === 'save') {
      return storySharePlugin.saveToGallery({ base64, filename });
    }
    return storySharePlugin.shareStory({ base64, filename, preferInstagram: true });
  }

  if (mode === 'share' && blob && canWebShareFiles()) {
    const file = new File([blob], filename, { type: 'image/png' });
    await navigator.share({ files: [file], title: 'Insights do treino · Body Up' });
    return { shared: true, target: 'web-share' };
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { saved: true, target: 'download' };
}
