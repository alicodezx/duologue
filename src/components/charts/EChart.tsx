import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, HeatmapChart, LineChart, ScatterChart } from 'echarts/charts';
import {
  CalendarComponent,
  DataZoomComponent,
  GridComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
import { useInView } from '@/hooks/useInView';
import { useTheme } from '@/hooks/useTheme';

echarts.use([
  BarChart, HeatmapChart, LineChart, ScatterChart, CalendarComponent, DataZoomComponent, GridComponent,
  MarkAreaComponent, MarkLineComponent, TooltipComponent, VisualMapComponent, CanvasRenderer,
]);

export type ChartEvents = Record<string, (params: any) => void>;

interface Props {
  /** Builds the option; called again when the theme changes so colours follow the tokens. */
  option: () => EChartsCoreOption;
  /** Values the option depends on (besides theme). */
  deps: unknown[];
  height: number | string;
  /** Text alternative describing what the chart shows. */
  label: string;
  events?: ChartEvents;
  className?: string;
}

/** Charts initialise only when near the viewport, resize with their container, and dispose on unmount. */
export function EChart({ option, deps, height, label, events, className }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>('300px');
  const chart = useRef<echarts.ECharts | null>(null);
  const [theme] = useTheme();
  const eventsRef = useRef(events);
  eventsRef.current = events;

  useEffect(() => {
    if (!seen || !ref.current) return;
    const c = echarts.init(ref.current, undefined, { renderer: 'canvas' });
    chart.current = c;
    const names = Object.keys(eventsRef.current ?? {});
    names.forEach((n) => c.on(n, (p) => eventsRef.current?.[n]?.(p)));
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      c.dispose();
      chart.current = null;
    };
  }, [seen, ref]);

  useEffect(() => {
    if (!chart.current) return;
    chart.current.setOption(option(), { notMerge: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, theme, ...deps]);

  return <div ref={ref} role="img" aria-label={label} className={className} style={{ height, width: '100%' }} />;
}
