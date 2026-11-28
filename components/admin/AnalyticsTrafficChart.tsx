"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { trafficPaths } from "./analytics-traffic-paths";
import styles from "./AnalyticsTrafficChart.module.css";
import { ANALYTICS_TIME_ZONE } from "@/lib/analytics/definitions";
import type { AnalyticsReport, AnalyticsTrafficPoint } from "@/lib/analytics/repository";

const time = new Intl.DateTimeFormat("en-GB", { timeZone: ANALYTICS_TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-GB", { timeZone: ANALYTICS_TIME_ZONE, day: "numeric", month: "short" });
const count = new Intl.NumberFormat("en-MY");

function tickStep(peak: number) {
  const target = Math.max(1, peak / 4);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  return ([1, 2, 5, 10].find((factor) => factor * magnitude >= target) ?? 10) * magnitude;
}

type TrafficChartProps = {
  points: AnalyticsTrafficPoint[];
  hourly: boolean;
  totals: AnalyticsReport["summary"];
};

export function AnalyticsTrafficChart({ points, hourly, totals }: TrafficChartProps) {
  const fillId = useId();
  const peak = Math.max(0, ...points.map((point) => point.pageViews));
  const step = tickStep(peak);
  const ceiling = Math.max(1, Math.ceil(peak / step)) * step;
  const ticks = Array.from({ length: ceiling / step + 1 }, (_, index) => ceiling - index * step);
  const last = points.length - 1;
  const x = (index: number) => (index / Math.max(1, last)) * 100;
  const y = (value: number) => 100 * (1 - value / ceiling);
  const paths = useMemo(() => trafficPaths(points, ceiling), [points, ceiling]);
  const axis = hourly ? time : date;
  const labelIndices = last > 1 ? [0, Math.round(last / 2), last] : [0, last];

  return (
    <section aria-labelledby="traffic-heading" className={`${styles.chart} mt-4 rounded-item sm:mt-6 border border-items-lineSoft p-4 sm:p-6`}>
      <h2 id="traffic-heading" className="text-2xl font-black">Traffic over time</h2>
      <p className="text-sm">{hourly ? "Hourly" : "Daily"} · Malaysia time</p>
      <dl aria-label="Totals for the selected range" className="mt-4 grid grid-cols-2 gap-3 border-t border-items-lineSoft pt-3 sm:flex sm:gap-12">
        <div className="min-w-0">
          <dt className="flex items-center gap-1.5 text-xs sm:text-sm">
            <svg aria-hidden className={styles.legendLine} viewBox="0 0 26 8"><path d="M2 4h22" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
            Page views
          </dt>
          <dd className="break-words text-2xl font-black tabular-nums sm:text-3xl">{count.format(totals.pageViews)}</dd>
        </div>
        <div className={`${styles.visitorColor} min-w-0`}>
          <dt className="flex items-center gap-1.5 text-xs sm:text-sm">
            <svg aria-hidden className={styles.legendLine} viewBox="0 0 26 8"><path d="M2 4h22" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" /></svg>
            Unique visitors
          </dt>
          <dd className="break-words text-2xl font-black tabular-nums sm:text-3xl">{count.format(totals.uniqueVisitors)}</dd>
        </div>
      </dl>
      {peak === 0 ? (
        <p className="py-12 text-center text-sm">No visits in this range.</p>
      ) : (
        <div className="mt-7 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs tabular-nums">
          <div aria-hidden className="relative text-right">
            {ticks.map((value) => (
              <div key={value} style={{ top: `${y(value)}%` }} className="relative h-0">
                <span className="inline-block -translate-y-1/2">{count.format(value)}</span>
              </div>
            ))}
          </div>
          <div className={`${styles.plot} group relative h-44 sm:h-56`}>
            {ticks.map((value) => <div aria-hidden key={value} className="absolute w-full border-t border-items-lineSoft opacity-50" style={{ top: `${y(value)}%` }} />)}
            <svg aria-hidden className={`${styles.lines} absolute inset-0 h-full w-full overflow-visible`} viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="100%">
                  <stop stopColor="var(--items-blue)" stopOpacity=".11" />
                  <stop offset="1" stopColor="var(--items-blue)" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <path d={`${paths.views} L 100 100 H 0 Z`} fill={`url(#${fillId})`} />
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={paths.views} className="stroke-items-blue" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                <path d={paths.visitors} stroke="var(--visitor-line)" strokeWidth="2.5" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
              </g>
            </svg>
            <TrafficInspector points={points} hourly={hourly} ceiling={ceiling} sample={paths.sample} />
          </div>
          <div aria-hidden className="relative col-start-2 h-4">
            {labelIndices.map((index) => (
              <span key={index} style={{ left: `${x(index)}%` }} className={`absolute whitespace-nowrap ${index === 0 ? "" : index === last ? "-translate-x-full" : "-translate-x-1/2"}`}>
                {axis.format(points[index].start)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

type InspectorProps = {
  points: AnalyticsTrafficPoint[];
  hourly: boolean;
  ceiling: number;
  sample: ReturnType<typeof trafficPaths>["sample"];
};

function TrafficInspector({ points, hourly, ceiling, sample }: InspectorProps) {
  const [position, setPosition] = useState(0);
  const pending = useRef(0);
  const frame = useRef<number | null>(null);
  const last = points.length - 1;
  const selected = Math.round(position);
  const point = points[selected];
  const marker = sample(position);
  const intervalLabel = hourly
    ? `${date.format(point.start)}, ${time.format(point.start)}–${time.format(point.start.getTime() + 3_600_000)} MYT`
    : `${date.format(point.start)} MYT`;

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  function inspectPointer(event: PointerEvent<HTMLInputElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    pending.current = Math.max(0, Math.min(last, (event.clientX - bounds.left) * last / bounds.width));
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setPosition(pending.current);
    });
  }

  return (
    <div className="absolute inset-0" style={{ "--cursor-x": `${100 * position / Math.max(1, last)}cqw` } as CSSProperties}>
      <div aria-hidden className={`${styles.inspection} absolute inset-0`}>
        <div className={`${styles.guide} absolute inset-y-0 border-l border-dashed border-items-lineSoft`} />
        <span className={styles.marker} style={{ "--marker-y": `${100 * (1 - marker.pageViews / ceiling)}cqh` } as CSSProperties} />
        <span className={`${styles.marker} ${styles.visitorColor}`} style={{ "--marker-y": `${100 * (1 - marker.uniqueVisitors / ceiling)}cqh` } as CSSProperties} />
      </div>
      <input
        type="range" min={0} max={last} value={selected}
        aria-label={hourly ? "Inspect traffic by hour" : "Inspect traffic by day"}
        aria-valuetext={`${intervalLabel}, ${point.pageViews} page views, ${point.uniqueVisitors} unique visitors`}
        className="absolute inset-0 m-0 h-full w-full cursor-crosshair touch-pan-y opacity-0"
        onChange={(event) => {
          if (frame.current !== null) cancelAnimationFrame(frame.current);
          frame.current = null;
          setPosition(event.currentTarget.valueAsNumber);
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          inspectPointer(event);
        }}
        onPointerMove={inspectPointer}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden outline outline-2 outline-offset-4 group-has-[:focus-visible]:block" />
      <div aria-hidden className={`${styles.inspection} absolute inset-0`}>
        <div className={`${styles.tooltip} absolute top-2 rounded-button border border-items-lineSoft px-3 py-2 shadow-sm`}>
          <p className="mb-1 font-black">{intervalLabel}</p>
          <p className="flex justify-between gap-2">Page views <strong>{count.format(point.pageViews)}</strong></p>
          <p className={`${styles.visitorColor} flex justify-between gap-2`}>Unique visitors <strong>{count.format(point.uniqueVisitors)}</strong></p>
        </div>
      </div>
    </div>
  );
}
