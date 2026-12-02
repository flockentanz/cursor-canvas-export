import { useState, type CSSProperties, type ReactNode } from "react";
import { useHostTheme } from "./hooks";
import { chartColorSequence, fontStack, toneColor, type ChartTone } from "./tokens";

type Series = { name: string; data: number[]; tone?: ChartTone };
type ReferenceLine = { value: number; label?: string; tone?: ChartTone };

function formatValue(value: number, prefix = "", suffix = ""): string {
  const rounded = Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
  return `${prefix}${rounded}${suffix}`;
}

function seriesColor(series: Series[], seriesIndex: number, categoryIndex: number): string {
  const entry = series[seriesIndex];
  if (entry?.tone) return toneColor[entry.tone];
  if (series.length === 1) return chartColorSequence[categoryIndex % chartColorSequence.length];
  return chartColorSequence[seriesIndex % chartColorSequence.length];
}

function domain(values: number[], beginAtZero: boolean, yMin?: number, yMax?: number): [number, number] {
  const finite = values.filter(Number.isFinite);
  const dataMin = finite.length > 0 ? Math.min(...finite) : 0;
  const dataMax = finite.length > 0 ? Math.max(...finite) : 0;
  const min = yMin ?? (beginAtZero ? Math.min(0, dataMin) : dataMin);
  const max = yMax ?? dataMax;
  if (min >= max) return [min, min + 1];
  return [min, max];
}

function axisTicks(min: number, max: number, target = 5): number[] {
  const rough = (max - min) / Math.max(1, target - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  const multiple = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10;
  const step = multiple * magnitude;
  const first = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let value = first; value <= max + step * 1e-9; value += step) {
    ticks.push(Math.abs(value) < step * 1e-9 ? 0 : Math.round(value * 1e10) / 1e10);
  }
  if (ticks.length < 2) return [min, max];
  return ticks;
}

export function BarChart({
  categories,
  series,
  height = 240,
  stacked = false,
  horizontal = false,
  normalized = false,
  valueSuffix = "",
  valuePrefix = "",
  showValues,
  beginAtZero = true,
  yMin,
  yMax,
  referenceLines,
  style,
}: {
  categories: string[];
  series: Series[];
  height?: number;
  stacked?: boolean;
  horizontal?: boolean;
  normalized?: boolean;
  valueSuffix?: string;
  valuePrefix?: string;
  showValues?: boolean;
  beginAtZero?: boolean;
  yMin?: number;
  yMax?: number;
  referenceLines?: ReferenceLine[];
  style?: CSSProperties;
}) {
  const theme = useHostTheme();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const isStacked = stacked || normalized;
  const labelsOn =
    showValues ??
    (!isStacked && series.length === 1 && categories.length <= 8);
  const verticalLabelHeight = labelsOn ? 50 : 34;
  const verticalPlotHeight = Math.max(1, height - verticalLabelHeight - 6);
  const flat = categories.flatMap((_, index) => series.map((item) => item.data[index] ?? 0));
  const [min, max] = domain(
    [...flat, ...(referenceLines?.map((line) => line.value) ?? [])],
    beginAtZero || isStacked,
    isStacked ? 0 : yMin,
    yMax,
  );
  const span = max - min;

  const percent = (value: number) => `${Math.max(0, Math.min(100, ((value - min) / span) * 100))}%`;
  const hoveredTotal =
    hoveredIndex === null
      ? 1
      : series.reduce((sum, item) => sum + (item.data[hoveredIndex] ?? 0), 0) || 1;

  return (
    <div
      data-chart="bar"
      style={{ position: "relative", display: "flex", flexDirection: "column", gap: 8, ...style }}
    >
      <div
        onPointerLeave={() => setHoveredIndex(null)}
        style={{
          minHeight: horizontal ? height : undefined,
          height: horizontal ? undefined : height,
          display: "flex",
          flexDirection: horizontal ? "column" : "row",
          alignItems: "stretch",
          gap: horizontal ? 10 : 8,
          justifyContent: horizontal ? "space-evenly" : "flex-start",
        }}
      >
        {categories.map((category, categoryIndex) => {
          const values = series.map((item) => item.data[categoryIndex] ?? 0);
          const total = values.reduce((sum, value) => sum + value, 0) || 1;
          return (
            <div
              key={category}
              style={
                horizontal
                  ? {
                      display: "grid",
                      gridTemplateColumns: "minmax(160px, 1.15fr) minmax(0, 1.7fr) auto",
                      columnGap: 10,
                      alignItems: "center",
                    }
                  : {
                      flex: "1 1 0",
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      height: "100%",
                    }
              }
            >
              {horizontal ? (
                <div
                  style={{
                    fontFamily: fontStack,
                    fontSize: 12,
                    lineHeight: "16px",
                    color: theme.text.secondary,
                    textAlign: "right",
                  }}
                >
                  {category}
                </div>
              ) : null}
              <div
                style={
                  horizontal
                    ? {
                        height: 16,
                        borderRadius: 3,
                        background: theme.fill.tertiary,
                        display: "flex",
                        overflow: "hidden",
                      }
                    : {
                        flex: "0 0 auto",
                        display: "flex",
                        alignItems: "flex-end",
                        gap: isStacked ? 0 : 3,
                        height: verticalPlotHeight,
                      }
                }
              >
                {series.map((item, seriesIndex) => {
                  const value = values[seriesIndex] ?? 0;
                  const portion = normalized ? (value / total) * 100 : undefined;
                  const color = seriesColor(series, seriesIndex, categoryIndex);
                  return (
                    <div
                      key={item.name}
                      data-bar=""
                      title={`${item.name}: ${formatValue(value, valuePrefix, valueSuffix)}`}
                      onPointerEnter={() => setHoveredIndex(categoryIndex)}
                      onPointerMove={() => setHoveredIndex(categoryIndex)}
                      style={{
                        background: color,
                        height: horizontal ? "100%" : percent(value),
                        width: horizontal
                          ? normalized
                            ? `${portion}%`
                            : isStacked
                              ? percent(value)
                              : series.length === 1
                                ? percent(value)
                                : percent(value)
                          : isStacked
                            ? "100%"
                            : `${100 / series.length}%`,
                        minWidth: horizontal && value > 0 ? 2 : 0,
                        borderRadius: horizontal && !isStacked ? 3 : 3,
                      }}
                    />
                  );
                })}
              </div>
              {horizontal && labelsOn ? (
                <div
                  data-bar-value=""
                  style={{
                    fontFamily: fontStack,
                    fontSize: 12,
                    lineHeight: "16px",
                    color: theme.text.primary,
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "nowrap",
                  }}
                >
                  {formatValue(values[0] ?? 0, valuePrefix, valueSuffix)}
                </div>
              ) : null}
              {horizontal ? null : (
                <div
                  style={{
                    fontFamily: fontStack,
                    fontSize: 12,
                    lineHeight: "16px",
                    color: theme.text.secondary,
                    textAlign: "center",
                    overflowWrap: "anywhere",
                    height: verticalLabelHeight,
                    boxSizing: "border-box",
                    overflow: "hidden",
                  }}
                >
                  {category}
                  {labelsOn ? (
                    <div data-bar-value="" style={{ color: theme.text.primary }}>
                      {formatValue(values[0] ?? 0, valuePrefix, valueSuffix)}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {hoveredIndex !== null ? (
        <div
          data-chart-tooltip=""
          role="tooltip"
          style={{
            position: "absolute",
            zIndex: 1,
            top: horizontal
              ? `${((hoveredIndex + 0.5) / Math.max(1, categories.length)) * 100}%`
              : 8,
            left: horizontal
              ? "45%"
              : `${((hoveredIndex + 0.5) / Math.max(1, categories.length)) * 100}%`,
            transform: horizontal
              ? "translateY(-50%)"
              : hoveredIndex >= categories.length / 2
                ? "translateX(-100%)"
                : undefined,
            minWidth: 190,
            maxWidth: 280,
            boxSizing: "border-box",
            padding: "10px 12px",
            border: `1px solid ${theme.stroke.primary}`,
            borderRadius: 8,
            background: theme.bg.elevated,
            color: theme.text.primary,
            fontFamily: fontStack,
            fontSize: 12,
            lineHeight: "18px",
            pointerEvents: "none",
          }}
        >
          <div style={{ fontWeight: 590, marginBottom: 4 }}>{categories[hoveredIndex]}</div>
          {series.map((item, seriesIndex) => (
            <div
              key={item.name}
              style={{
                display: "grid",
                gridTemplateColumns: "10px minmax(0, 1fr) auto",
                alignItems: "center",
                gap: 7,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: seriesColor(series, seriesIndex, hoveredIndex),
                }}
              />
              <span style={{ color: theme.text.secondary }}>{item.name}</span>
              <span style={{ fontWeight: 590, fontVariantNumeric: "tabular-nums" }}>
                {formatValue(
                  normalized
                    ? ((item.data[hoveredIndex] ?? 0) / hoveredTotal) * 100
                    : item.data[hoveredIndex] ?? 0,
                  normalized ? "" : valuePrefix,
                  normalized ? "%" : valueSuffix,
                )}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {series.length > 1 ? <Legend series={series} /> : null}
    </div>
  );
}

function Legend({ series }: { series: Series[] }) {
  const theme = useHostTheme();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {series.map((item, index) => (
        <span
          key={item.name}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontFamily: fontStack,
            fontSize: 12,
            color: theme.text.secondary,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: seriesColor(series, index, 0),
            }}
          />
          {item.name}
        </span>
      ))}
    </div>
  );
}

export function LineChart({
  categories,
  series,
  height = 240,
  fill = false,
  valueSuffix = "",
  valuePrefix = "",
  showValues = false,
  showHoverGuide = true,
  beginAtZero = true,
  yMin,
  yMax,
  referenceLines,
  style,
}: {
  categories: string[];
  series: Series[];
  height?: number;
  fill?: boolean;
  valueSuffix?: string;
  valuePrefix?: string;
  showValues?: boolean;
  showHoverGuide?: boolean;
  beginAtZero?: boolean;
  yMin?: number;
  yMax?: number;
  referenceLines?: ReferenceLine[];
  style?: CSSProperties;
}) {
  const theme = useHostTheme();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const width = 640;
  const pad = { top: 16, right: 18, bottom: 28, left: 58 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const values = series.flatMap((item) => item.data);
  const [min, max] = domain(
    [...values, ...(referenceLines?.map((line) => line.value) ?? [])],
    beginAtZero,
    yMin,
    yMax,
  );
  const xAt = (index: number) =>
    pad.left + (categories.length <= 1 ? innerW / 2 : (index / (categories.length - 1)) * innerW);
  const yAt = (value: number) => pad.top + ((max - value) / (max - min)) * innerH;
  const ticks = axisTicks(min, max);
  const hoverX = hoveredIndex === null ? null : xAt(hoveredIndex);

  return (
    <div data-chart="line" style={{ position: "relative", ...style }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        width="100%"
        height={height}
        role="img"
        style={{ display: "block" }}
        onPointerLeave={() => setHoveredIndex(null)}
      >
        {ticks.map((tick) => (
          <g key={tick} data-y-tick={formatValue(tick, valuePrefix, valueSuffix)}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yAt(tick)}
              y2={yAt(tick)}
              stroke={theme.stroke.tertiary}
              strokeWidth="1"
            />
            <text
              x={pad.left - 10}
              y={yAt(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill={theme.text.tertiary}
              fontSize="11"
              fontFamily={fontStack}
            >
              {formatValue(tick, valuePrefix, valueSuffix)}
            </text>
          </g>
        ))}
        {referenceLines?.map((line, index) => (
          <g key={`${line.value}-${index}`} data-reference-line={line.label ?? line.value}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yAt(line.value)}
              y2={yAt(line.value)}
              stroke={line.tone ? toneColor[line.tone] : theme.text.tertiary}
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            {line.label ? (
              <text
                x={width - pad.right}
                y={yAt(line.value) - 5}
                textAnchor="end"
                fill={line.tone ? toneColor[line.tone] : theme.text.secondary}
                fontSize="11"
                fontFamily={fontStack}
              >
                {line.label}
              </text>
            ) : null}
          </g>
        ))}
        {series.map((item, seriesIndex) => {
          const color = seriesColor(series, seriesIndex, 0);
          const points = item.data.map((value, index) => `${xAt(index)},${yAt(value)}`).join(" ");
          const area = `${pad.left},${pad.top + innerH} ${points} ${xAt(item.data.length - 1)},${pad.top + innerH}`;
          return (
            <g key={item.name}>
              {fill ? <polygon points={area} fill={color} opacity={0.18} /> : null}
              <polyline points={points} fill="none" stroke={color} strokeWidth="2" />
              {item.data.map((value, index) => (
                <g key={index}>
                  <circle
                    data-line-point={`${seriesIndex}-${index}`}
                    cx={xAt(index)}
                    cy={yAt(value)}
                    r={hoveredIndex === index ? 4.5 : 3}
                    fill={color}
                  />
                  {showValues ? (
                    <text
                      x={xAt(index)}
                      y={yAt(value) - 8}
                      textAnchor="middle"
                      fill={theme.text.secondary}
                      fontSize="11"
                      fontFamily={fontStack}
                    >
                      {formatValue(value, valuePrefix, valueSuffix)}
                    </text>
                  ) : null}
                </g>
              ))}
            </g>
          );
        })}
        {hoverX !== null && showHoverGuide ? (
          <line
            data-hover-guide=""
            x1={hoverX}
            x2={hoverX}
            y1={pad.top}
            y2={pad.top + innerH}
            stroke={theme.accent.primary}
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
        ) : null}
        {categories.map((category, index) => (
          <text
            key={`${category}-${index}`}
            x={xAt(index)}
            y={height - 8}
            textAnchor="middle"
            fill={theme.text.tertiary}
            fontSize="11"
            fontFamily={fontStack}
          >
            {category}
          </text>
        ))}
        {categories.map((category, index) => {
          const previous = index === 0 ? pad.left : (xAt(index - 1) + xAt(index)) / 2;
          const next = index === categories.length - 1 ? width - pad.right : (xAt(index) + xAt(index + 1)) / 2;
          return (
            <rect
              key={`hover-${category}-${index}`}
              data-hover-column={index}
              x={previous}
              y={pad.top}
              width={Math.max(0, next - previous)}
              height={innerH}
              fill="transparent"
              onPointerEnter={() => setHoveredIndex(index)}
              onPointerMove={() => setHoveredIndex(index)}
            />
          );
        })}
      </svg>
      {hoveredIndex !== null ? (
        <div
          data-chart-tooltip=""
          role="tooltip"
          style={{
            position: "absolute",
            zIndex: 1,
            top: 8,
            left: `${(xAt(hoveredIndex) / width) * 100}%`,
            transform: hoveredIndex >= categories.length / 2 ? "translateX(-100%)" : undefined,
            minWidth: 190,
            maxWidth: 280,
            boxSizing: "border-box",
            padding: "10px 12px",
            border: `1px solid ${theme.stroke.primary}`,
            borderRadius: 8,
            background: theme.bg.elevated,
            color: theme.text.primary,
            fontFamily: fontStack,
            fontSize: 12,
            lineHeight: "18px",
            pointerEvents: "none",
          }}
        >
          <div style={{ fontWeight: 590, marginBottom: 4 }}>{categories[hoveredIndex]}</div>
          {series.map((item, seriesIndex) => (
            <div
              key={item.name}
              style={{
                display: "grid",
                gridTemplateColumns: "10px minmax(0, 1fr) auto",
                alignItems: "center",
                gap: 7,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: seriesColor(series, seriesIndex, 0),
                }}
              />
              <span style={{ color: theme.text.secondary }}>{item.name}</span>
              <span style={{ fontWeight: 590, fontVariantNumeric: "tabular-nums" }}>
                {formatValue(item.data[hoveredIndex] ?? 0, valuePrefix, valueSuffix)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {series.length > 1 ? <Legend series={series} /> : null}
    </div>
  );
}

export function PieChart({
  data,
  size = 200,
  donut = false,
  style,
}: {
  data: Array<{ label: string; value: number; tone?: ChartTone }>;
  size?: number;
  donut?: boolean;
  style?: CSSProperties;
}) {
  const theme = useHostTheme();
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1;
  const radius = size / 2 - 4;
  const center = size / 2;
  let cursor = -Math.PI / 2;
  const slices = data.map((item, index) => {
    const angle = (Math.max(0, item.value) / total) * Math.PI * 2;
    const start = cursor;
    cursor += angle;
    const large = angle > Math.PI ? 1 : 0;
    const x1 = center + radius * Math.cos(start);
    const y1 = center + radius * Math.sin(start);
    const x2 = center + radius * Math.cos(start + angle);
    const y2 = center + radius * Math.sin(start + angle);
    const path = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
    const color = item.tone ? toneColor[item.tone] : chartColorSequence[index % chartColorSequence.length];
    return { ...item, path, color };
  });

  return (
    <div data-chart="pie" style={{ display: "flex", gap: 16, alignItems: "center", ...style }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img">
        {slices.map((slice) => (
          <path key={slice.label} d={slice.path} fill={slice.color} />
        ))}
        {donut ? (
          <>
            <circle cx={center} cy={center} r={radius * 0.58} fill={theme.bg.editor} />
            <text
              x={center}
              y={center}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={theme.text.primary}
              fontSize="16"
              fontFamily={fontStack}
              fontWeight={590}
            >
              {total}
            </text>
          </>
        ) : null}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {slices.map((slice) => (
          <span
            key={slice.label}
            style={{
              display: "inline-flex",
              gap: 6,
              alignItems: "center",
              fontFamily: fontStack,
              fontSize: 12,
              color: theme.text.secondary,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: 2, background: slice.color }} />
            {slice.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export type ChartLabel = ReactNode;
