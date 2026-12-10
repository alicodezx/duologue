import { token } from '@/hooks/useTheme';

/** Chart styling derived from the live design tokens, so charts match light and dark themes. */
export function palette() {
  return {
    a: token('cobalt'),
    b: token('marigold'),
    aInk: token('cobalt-ink'),
    bInk: token('marigold-ink'),
    ink: token('ink'),
    ink2: token('ink-2'),
    ink3: token('ink-3'),
    rule: token('rule'),
    paper: token('paper'),
    paper2: token('paper-2'),
    aSoft: token('cobalt-soft'),
    bSoft: token('marigold-soft'),
  };
}

export const FONT = "'Hanken Grotesk Variable', system-ui, sans-serif";

export function baseText(p = palette()) {
  return { fontFamily: FONT, color: p.ink2, fontSize: 11 };
}

/** Tooltip as an ink slip: no shadow, small radius, tabular numbers. */
export function tooltip(p = palette()) {
  return {
    backgroundColor: p.ink,
    borderWidth: 0,
    padding: [8, 10],
    extraCssText: 'border-radius:6px;box-shadow:none;font-variant-numeric:tabular-nums;',
    textStyle: { color: p.paper, fontFamily: FONT, fontSize: 12 },
    confine: true,
  };
}

export function axis(p = palette()) {
  return {
    axisLine: { lineStyle: { color: p.rule } },
    axisTick: { show: false },
    axisLabel: { ...baseText(p) },
    splitLine: { lineStyle: { color: p.rule, type: [2, 3] as number[] } },
  };
}

/** Swatch + label row used inside tooltips. */
export const tipRow = (color: string, label: string, value: string) =>
  `<div style="display:flex;align-items:center;gap:8px;justify-content:space-between;min-width:140px">` +
  `<span style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:${color}"></span>${escapeHtml(label)}</span>` +
  `<b style="font-weight:600">${value}</b></div>`;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Sequential ramp from paper to ink for single-variable intensity (heatmaps). */
export function ramp(p = palette()) {
  return [p.paper2, mix(p.paper2, p.a, 0.35), mix(p.paper2, p.a, 0.7), p.a, mix(p.a, p.ink, 0.45)];
}

function mix(c1: string, c2: string, t: number): string {
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [h(c1), h(c2)];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
