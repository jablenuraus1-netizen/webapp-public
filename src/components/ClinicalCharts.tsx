import { motion } from 'motion/react';
import { useId } from 'react';
import { CLINICAL_EASE } from './MotionPrimitives.tsx';

interface RadialGaugeSvgProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  strokeColor?: string;
  centerText?: string;
}

export function RadialGaugeSvg({
  percent,
  size = 46,
  strokeWidth = 4.5,
  strokeColor = '#2563eb',
  centerText,
}: RadialGaugeSvgProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-200/85 dark:text-zinc-800"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.8, ease: CLINICAL_EASE }}
        />
      </svg>
      {centerText && (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-semibold text-zinc-700 dark:text-zinc-200 tabular-nums">
          {centerText}
        </span>
      )}
    </div>
  );
}

interface SparklineAreaSvgProps {
  data: number[];
  strokeColor?: string;
  width?: number;
  height?: number;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function SparklineAreaSvg({
  data,
  strokeColor = '#10b981',
  width = 88,
  height = 38,
}: SparklineAreaSvgProps) {
  const gradId = useId();
  const minVal = Math.min(...data);
  const maxVal = Math.max(...data);
  const range = Math.max(1, maxVal - minVal);
  const padX = 4;
  const padY = 5;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const pts = data.map((v, idx) => ({
    x: padX + (idx / Math.max(1, data.length - 1)) * innerW,
    y: padY + innerH - ((v - minVal) / range) * innerH,
  }));

  const linePath = buildSmoothPath(pts);
  const areaPath =
    pts.length > 1
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`
      : '';
  const lastPt = pts[pts.length - 1];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      {areaPath && (
        <motion.path
          d={areaPath}
          fill={`url(#${gradId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        />
      )}
      {linePath && (
        <motion.path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.75, ease: CLINICAL_EASE }}
        />
      )}
      {lastPt && (
        <motion.circle
          cx={lastPt.x}
          cy={lastPt.y}
          r={3}
          fill={strokeColor}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.25 }}
        />
      )}
    </svg>
  );
}

export interface FlowPoint {
  day: string;
  dayBn: string;
  admissions: number;
  opd: number;
  revenueL: number;
}

interface TrajectoryChartSvgProps {
  data: FlowPoint[];
  metric: 'census' | 'revenue';
  focusedDay: string;
  onHoverDay: (day: string | null) => void;
  formatLabel: (pt: FlowPoint) => string;
  formatTick: (val: number) => string;
}

export function TrajectoryChartSvg({
  data,
  metric,
  focusedDay,
  onHoverDay,
  formatLabel,
  formatTick,
}: TrajectoryChartSvgProps) {
  const areaGradId = useId();
  const W = 640;
  const H = 204;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const baseLineY = padT + chartH;

  const maxY =
    metric === 'census'
      ? Math.max(65, ...data.map((d) => Math.ceil((d.opd + d.admissions) / 10) * 10 + 10))
      : Math.max(9, ...data.map((d) => Math.ceil(d.revenueL + 1.5)));

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    ratio,
    val: Math.round(maxY * ratio * 10) / 10,
    y: baseLineY - chartH * ratio,
  }));

  const stepW = chartW / Math.max(1, data.length);

  const revenuePoints = data.map((pt, idx) => ({
    x: padL + stepW * idx + stepW / 2,
    y: baseLineY - (pt.revenueL / maxY) * chartH,
    pt,
  }));

  const censusTotalPoints = data.map((pt, idx) => ({
    x: padL + stepW * idx + stepW / 2,
    y: baseLineY - ((pt.opd + pt.admissions) / maxY) * chartH,
    pt,
  }));

  const activeLinePts = metric === 'revenue' ? revenuePoints : censusTotalPoints;
  const curvePath = buildSmoothPath(activeLinePts);
  const areaPath =
    activeLinePts.length > 1
      ? `${curvePath} L ${activeLinePts[activeLinePts.length - 1].x.toFixed(1)} ${baseLineY} L ${activeLinePts[0].x.toFixed(1)} ${baseLineY} Z`
      : '';

  const focusedIdx = Math.max(
    0,
    data.findIndex((d) => d.day === focusedDay)
  );
  const focusedX = padL + stepW * focusedIdx + stepW / 2;

  return (
    <div className="w-full select-none">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => onHoverDay(null)}
      >
        <defs>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
            <stop offset="85%" stopColor="#2563eb" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed reference gridlines + Y-axis labels */}
        {yTicks.map((tick) => (
          <g key={tick.ratio}>
            <line
              x1={padL}
              y1={tick.y}
              x2={W - padR}
              y2={tick.y}
              stroke="currentColor"
              strokeDasharray={tick.ratio === 0 ? undefined : '3 4'}
              className={
                tick.ratio === 0
                  ? 'text-zinc-200 dark:text-zinc-800'
                  : 'text-zinc-200/80 dark:text-zinc-800/80'
              }
            />
            <text
              x={padL - 8}
              y={tick.y + 3.5}
              textAnchor="end"
              className="fill-zinc-400 dark:fill-zinc-500 text-[10px] font-mono tabular-nums"
            >
              {formatTick(tick.val)}
            </text>
          </g>
        ))}

        {/* Interactive vertical crosshair for focused day */}
        <motion.line
          animate={{ x1: focusedX, x2: focusedX }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          y1={padT}
          y2={baseLineY}
          stroke="#2563eb"
          strokeOpacity={0.38}
          strokeDasharray="3 3"
        />

        {metric === 'revenue' ? (
          <>
            {areaPath && (
              <motion.path
                key={`area-${metric}`}
                d={areaPath}
                fill={`url(#${areaGradId})`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45 }}
              />
            )}
            {curvePath && (
              <motion.path
                key={`curve-${metric}`}
                d={curvePath}
                fill="none"
                stroke="#2563eb"
                strokeWidth={2.5}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, ease: CLINICAL_EASE }}
              />
            )}
            {revenuePoints.map(({ x, y, pt }, idx) => {
              const isFocused = pt.day === focusedDay;
              return (
                <g key={pt.day}>
                  <motion.circle
                    cx={x}
                    cy={y}
                    r={isFocused ? 5.5 : 3.5}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1 + idx * 0.04, duration: 0.25 }}
                    className={
                      isFocused
                        ? 'fill-blue-500 stroke-white dark:stroke-zinc-950'
                        : 'fill-blue-600 dark:fill-blue-500 stroke-white dark:stroke-zinc-900'
                    }
                    strokeWidth={isFocused ? 2.5 : 1.5}
                  />
                  {isFocused && (
                    <circle
                      cx={x}
                      cy={y}
                      r={10}
                      fill="#2563eb"
                      fillOpacity={0.18}
                      className="pointer-events-none"
                    />
                  )}
                </g>
              );
            })}
          </>
        ) : (
          <>
            {/* Grouped OPD + Inpatient bars with overlaid smooth trend curve */}
            {data.map((pt, idx) => {
              const cx = padL + stepW * idx + stepW / 2;
              const opdH = Math.max(4, (pt.opd / maxY) * chartH);
              const admH = Math.max(4, (pt.admissions / maxY) * chartH);
              const isFocused = pt.day === focusedDay;
              const barW = Math.min(20, stepW * 0.28);

              return (
                <g key={pt.day}>
                  <motion.rect
                    x={cx - barW - 1.5}
                    y={baseLineY - opdH}
                    width={barW}
                    height={opdH}
                    rx={4}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.45, delay: idx * 0.04, ease: CLINICAL_EASE }}
                    style={{ transformOrigin: `${cx}px ${baseLineY}px` }}
                    className={
                      isFocused
                        ? 'fill-blue-600 dark:fill-blue-400'
                        : 'fill-blue-600/80 dark:fill-blue-500/75'
                    }
                  />
                  <motion.rect
                    x={cx + 1.5}
                    y={baseLineY - admH}
                    width={Math.max(8, barW * 0.65)}
                    height={admH}
                    rx={3}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.45, delay: idx * 0.04 + 0.06, ease: CLINICAL_EASE }}
                    style={{ transformOrigin: `${cx}px ${baseLineY}px` }}
                    className={
                      isFocused
                        ? 'fill-amber-500 dark:fill-amber-400'
                        : 'fill-zinc-300 dark:fill-zinc-600'
                    }
                  />
                </g>
              );
            })}

            {curvePath && (
              <motion.path
                key={`curve-${metric}`}
                d={curvePath}
                fill="none"
                stroke="#f59e0b"
                strokeOpacity={0.85}
                strokeWidth={1.75}
                strokeDasharray="4 3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: CLINICAL_EASE }}
              />
            )}
            {censusTotalPoints.map(({ x, y, pt }) => {
              const isFocused = pt.day === focusedDay;
              return (
                <circle
                  key={`dot-${pt.day}`}
                  cx={x}
                  cy={y}
                  r={isFocused ? 4.5 : 2.5}
                  className={
                    isFocused
                      ? 'fill-amber-500 stroke-white dark:stroke-zinc-950'
                      : 'fill-amber-500/85'
                  }
                  strokeWidth={isFocused ? 2 : 0}
                />
              );
            })}
          </>
        )}

        {/* X-Axis Labels + Invisible full-height hover columns */}
        {data.map((pt, idx) => {
          const xStart = padL + stepW * idx;
          const cx = xStart + stepW / 2;
          const isFocused = pt.day === focusedDay;

          return (
            <g
              key={`hit-${pt.day}`}
              onMouseEnter={() => onHoverDay(pt.day)}
              onClick={() => onHoverDay(pt.day)}
              className="cursor-pointer"
            >
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                className={`text-[10.5px] font-mono tabular-nums transition-colors ${
                  isFocused
                    ? 'fill-blue-600 dark:fill-blue-400 font-semibold'
                    : 'fill-zinc-500 dark:fill-zinc-400'
                }`}
              >
                {formatLabel(pt)}
              </text>
              <rect
                x={xStart}
                y={padT}
                width={stepW}
                height={chartH + padB}
                fill="transparent"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
