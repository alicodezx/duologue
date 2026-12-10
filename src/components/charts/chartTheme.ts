import { token } from '@/hooks/useTheme';

/**
 * Chart styling derived from the live design tokens, so charts follow light and dark themes.
 * Person colours use the -chart steps (validated: lightness band, CVD separation, 3:1 on the panel).
 * Charts sit on white panels; 'surface' is that panel colour, used for the gaps between marks.
 */
export function palette() {
  return {
    a: token('one-chart'),
    b: token('two-chart'),
    ink: token('ink'),
    ink2: token('ink-2'),
    ink3: token('ink-3'),
    rule: token('rule'),
    paper: token('paper'),
    paper2: token('paper-2'),
    surface: token('raised'),
  };
}

/** Class for the panel every chart sits on. */
export const CHART_PANEL = 'panel p-4 sm:p-6';

export const FONT = "'Archivo Variable', system-ui, sans-serif";

/** Axis and label text: recessive, in text tokens (never the series colour). */
export function baseText(p = palette()) {
  return { fontFamily: FONT, color: p.ink2, fontSize: 11.5 };
}

/** Tooltip as a small ink chat bubble, tail corner bottom-left. */
export function tooltip(p = palette()) {
  return {
    backgroundColor: p.ink,
    borderWidth: 0,
    padding: [10, 14],
    extraCssText: 'border-radius:16px 16px 16px 5px;box-shadow:none;font-variant-numeric:tabular-nums;',
    textStyle: { color: p.paper, fontFamily: FONT, fontSize: 12.5 },
    confine: true,
    transitionDuration: 0.25,
  };
}

/** Recessive axes: no axis line or ticks, solid hairline grid (never dashed). */
export function axis(p = palette()) {
  return {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { ...baseText(p) },
    splitLine: { lineStyle: { color: p.rule, width: 1, type: 'solid' as const } },
  };
}

/** A 2px line series with round joins; hover dots are 9px with a 2px surface ring. */
export function lineSeries(p: ReturnType<typeof palette>, color: string, dashed: boolean) {
  return {
    type: 'line' as const,
    symbol: 'circle',
    symbolSize: 9,
    showSymbol: false,
    lineStyle: { color, width: 2, cap: 'round' as const, join: 'round' as const, type: dashed ? [6, 4] : ('solid' as const) },
    itemStyle: { color, borderColor: p.surface, borderWidth: 2 },
    emphasis: { focus: 'series' as const, lineStyle: { width: 2.5 } },
  };
}

/** Swatch + label row used inside tooltips. Text stays in the tooltip's ink; the swatch carries identity. */
export const tipRow = (color: string, label: string, value: string) =>
  `<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;min-width:150px;margin-top:2px">` +
  `<span style="display:flex;align-items:center;gap:7px"><span style="width:9px;height:9px;border-radius:5px 5px 5px 2px;background:${color}"></span>${escapeHtml(label)}</span>` +
  `<b style="font-weight:650">${value}</b></div>`;

/** Small, dimmed first line of a tooltip. */
export const tipHead = (text: string) => `<div style="margin-bottom:5px;opacity:.7;font-size:11.5px">${escapeHtml(text)}</div>`;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/**
 * Sequential ramp for combined (both-people) intensity: one neutral hue, surface step to ink.
 * Neutral on purpose: a person colour here would wrongly suggest the cells belong to one person.
 */
export function ramp(p = palette()) {
  return [p.paper2, mix(p.paper2, p.ink, 0.1), mix(p.paper2, p.ink, 0.3), mix(p.paper2, p.ink, 0.58), p.ink];
}

/** Colour with alpha, for washes. */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

function mix(c1: string, c2: string, t: number): string {
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [h(c1), h(c2)];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
