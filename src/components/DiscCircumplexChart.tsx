import { useId, useState } from 'react';
import type {
  CircumplexPoint,
  CircumplexPriorityKey,
  ComparisonParticipantEntry,
  TeamCircumplexEntry,
} from '../types/disc';

interface DiscCircumplexChartProps {
  mode: 'personal' | 'team' | 'comparison';
  naturalPoint?: CircumplexPoint;
  adaptivePoint?: CircumplexPoint;
  showAdaptiveDot?: boolean;
  teamEntries?: TeamCircumplexEntry[];
  comparisonEntries?: ComparisonParticipantEntry[];
  highlightedPriorityKeys?: CircumplexPriorityKey[];
  onSelectParticipant?: (recordId: string) => void;
  sizeClassName?: string;
}

const CX = 220;
const CY = 220;
const R = 154;

function polarToSvg(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY - Math.sin(rad) * radius,
  };
}

/**
 * Generates an SVG arc path for curved outer priority text.
 * - Top half labels curve clockwise (left-to-right on top rim).
 * - Bottom half labels curve counter-clockwise (left-to-right upright on bottom rim, matching reference).
 */
function buildLabelArcPath(
  centerAngleDeg: number,
  spanDeg: number,
  radius: number,
  clockwise: boolean
): string {
  const half = spanDeg / 2;
  const startDeg = clockwise ? centerAngleDeg + half : centerAngleDeg - half;
  const endDeg = clockwise ? centerAngleDeg - half : centerAngleDeg + half;
  const start = polarToSvg(startDeg, radius);
  const end = polarToSvg(endDeg, radius);
  const sweepFlag = clockwise ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 0 ${sweepFlag} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const OUTER_LABELS: Array<{
  key: CircumplexPriorityKey;
  text: string;
  centerAngleDeg: number;
  spanDeg: number;
  radius: number;
  clockwise: boolean;
}> = [
  { key: 'ACTION', text: 'ACTION', centerAngleDeg: 90, spanDeg: 46, radius: R + 11, clockwise: true },
  {
    key: 'ENTHUSIASM',
    text: 'ENTHUSIASM',
    centerAngleDeg: 45,
    spanDeg: 66,
    radius: R + 11,
    clockwise: true,
  },
  {
    key: 'COLLABORATION',
    text: 'COLLABORATION',
    centerAngleDeg: 0,
    spanDeg: 76,
    radius: R + 11,
    clockwise: true,
  },
  {
    key: 'SUPPORT',
    text: 'SUPPORT',
    centerAngleDeg: 315,
    spanDeg: 58,
    radius: R + 21,
    clockwise: false,
  },
  {
    key: 'STABILITY',
    text: 'STABILITY',
    centerAngleDeg: 270,
    spanDeg: 58,
    radius: R + 21,
    clockwise: false,
  },
  {
    key: 'ACCURACY',
    text: 'ACCURACY',
    centerAngleDeg: 225,
    spanDeg: 60,
    radius: R + 21,
    clockwise: false,
  },
  {
    key: 'CHALLENGE',
    text: 'CHALLENGE',
    centerAngleDeg: 180,
    spanDeg: 62,
    radius: R + 11,
    clockwise: true,
  },
  {
    key: 'RESULTS',
    text: 'RESULTS',
    centerAngleDeg: 135,
    spanDeg: 56,
    radius: R + 11,
    clockwise: true,
  },
];

export function DiscCircumplexChart({
  mode,
  naturalPoint,
  adaptivePoint,
  showAdaptiveDot = true,
  teamEntries = [],
  comparisonEntries = [],
  highlightedPriorityKeys = [],
  onSelectParticipant,
  sizeClassName = 'w-full max-w-[360px]',
}: DiscCircumplexChartProps) {
  const uid = useId().replace(/:/g, '');
  const [hoveredEntry, setHoveredEntry] = useState<TeamCircumplexEntry | null>(null);
  const [hoveredComparison, setHoveredComparison] = useState<ComparisonParticipantEntry | null>(
    null
  );

  const naturalSvg = naturalPoint
    ? { x: CX + naturalPoint.x * R, y: CY - naturalPoint.y * R }
    : null;
  const adaptiveSvg = adaptivePoint
    ? { x: CX + adaptivePoint.x * R, y: CY - adaptivePoint.y * R }
    : null;

  const showConnector =
    mode === 'personal' &&
    showAdaptiveDot &&
    naturalSvg &&
    adaptiveSvg &&
    Math.hypot(naturalSvg.x - adaptiveSvg.x, naturalSvg.y - adaptiveSvg.y) > 14;

  const highlightSet = new Set(highlightedPriorityKeys);

  return (
    <div className={`relative mx-auto ${sizeClassName}`}>
      {/* Leaf-shaped white frame matching reference circumplex style */}
      <div className="rounded-tl-[72px] rounded-tr-xl rounded-br-[72px] rounded-bl-xl border border-slate-200/90 bg-white p-3 shadow-sm">
        <svg
          viewBox="0 0 440 440"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Peta Circumplex DISC 4 Kuadran dan 8 Prioritas"
        >
          <defs>
            {OUTER_LABELS.map((item) => (
              <path
                key={item.key}
                id={`arc-${uid}-${item.key}`}
                d={buildLabelArcPath(
                  item.centerAngleDeg,
                  item.spanDeg,
                  item.radius,
                  item.clockwise
                )}
                fill="none"
              />
            ))}
          </defs>

          {/* 4 Colored Quadrants matching attached reference */}
          {/* Top-Left: D Dominance (Green) */}
          <path
            d={`M ${CX} ${CY} L ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX} ${CY - R} Z`}
            fill="#88CC99"
          />
          {/* Top-Right: i Influence (Salmon/Coral) */}
          <path
            d={`M ${CX} ${CY} L ${CX} ${CY - R} A ${R} ${R} 0 0 1 ${CX + R} ${CY} Z`}
            fill="#F19B8B"
          />
          {/* Bottom-Right: S Steadiness (Sky Blue) */}
          <path
            d={`M ${CX} ${CY} L ${CX + R} ${CY} A ${R} ${R} 0 0 1 ${CX} ${CY + R} Z`}
            fill="#78BDE3"
          />
          {/* Bottom-Left: C Conscientiousness (Warm Gold/Yellow) */}
          <path
            d={`M ${CX} ${CY} L ${CX} ${CY + R} A ${R} ${R} 0 0 1 ${CX - R} ${CY} Z`}
            fill="#F7CC5E"
          />

          {/* Subtle Inner Concentric Rings for Intensity Reference */}
          <circle
            cx={CX}
            cy={CY}
            r={R * 0.36}
            fill="none"
            stroke="rgba(15, 23, 42, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R * 0.68}
            fill="none"
            stroke="rgba(15, 23, 42, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Outer Circle Border & Clean Quadrant Crosshairs */}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="#1E293B" strokeWidth="1.4" />
          <line x1={CX - R} y1={CY} x2={CX + R} y2={CY} stroke="#1E293B" strokeWidth="1.2" />
          <line x1={CX} y1={CY - R} x2={CX} y2={CY + R} stroke="#1E293B" strokeWidth="1.2" />

          {/* Quadrant Center Typography (D / i / S / C) */}
          <g textAnchor="middle" fill="#0F172A">
            {/* D - Top Left */}
            <text x={CX - 66} y={CY - 62} fontSize="42" fontWeight="500">
              D
            </text>
            <text x={CX - 66} y={CY - 45} fontSize="10.5" fontWeight="600" letterSpacing="0.06em">
              DOMINANCE
            </text>

            {/* i - Top Right */}
            <text x={CX + 66} y={CY - 62} fontSize="42" fontWeight="500">
              i
            </text>
            <text x={CX + 66} y={CY - 45} fontSize="10.5" fontWeight="600" letterSpacing="0.06em">
              INFLUENCE
            </text>

            {/* C - Bottom Left */}
            <text x={CX - 66} y={CY + 70} fontSize="42" fontWeight="500">
              C
            </text>
            <text x={CX - 66} y={CY + 87} fontSize="9.5" fontWeight="600" letterSpacing="0.04em">
              CONSCIENTIOUSNESS
            </text>

            {/* S - Bottom Right */}
            <text x={CX + 66} y={CY + 70} fontSize="42" fontWeight="500">
              S
            </text>
            <text x={CX + 66} y={CY + 87} fontSize="10.5" fontWeight="600" letterSpacing="0.06em">
              STEADINESS
            </text>
          </g>

          {/* 8 Curved Outer Circumplex Priority Labels */}
          {OUTER_LABELS.map((item) => {
            const isHighlighted = highlightSet.has(item.key);
            return (
              <text
                key={item.key}
                fontSize={isHighlighted ? '13.5' : '12.5'}
                fontWeight={isHighlighted ? '800' : '600'}
                letterSpacing="0.07em"
                fill={isHighlighted ? '#0F172A' : '#334155'}
              >
                <textPath
                  href={`#arc-${uid}-${item.key}`}
                  startOffset="50%"
                  textAnchor="middle"
                >
                  {item.text}
                </textPath>
              </text>
            );
          })}

          {/* Personal Mode: Solid Black Dot (Natural/Mirror G3) + White Dot (Adaptive/Mask G1) */}
          {mode === 'personal' && (
            <g>
              {showConnector && naturalSvg && adaptiveSvg && (
                <line
                  x1={naturalSvg.x}
                  y1={naturalSvg.y}
                  x2={adaptiveSvg.x}
                  y2={adaptiveSvg.y}
                  stroke="#0F172A"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  opacity="0.65"
                />
              )}

              {showAdaptiveDot && adaptiveSvg && (
                <g>
                  <circle
                    cx={adaptiveSvg.x}
                    cy={adaptiveSvg.y}
                    r="11.5"
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="2.2"
                  />
                  <title>
                    {`Profil Adaptif / Mask (G1): ${adaptivePoint?.quadrantLabel} · ${adaptivePoint?.primaryPriority.label}`}
                  </title>
                </g>
              )}

              {naturalSvg && (
                <g>
                  <circle
                    cx={naturalSvg.x}
                    cy={naturalSvg.y}
                    r="11.5"
                    fill="#0F172A"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <title>
                    {`Profil Aktual / Mirror (G3): ${naturalPoint?.quadrantLabel} · ${naturalPoint?.primaryPriority.label}`}
                  </title>
                </g>
              )}
            </g>
          )}

          {/* Team Mode (Administrator Dashboard): Plot All Participants */}
          {mode === 'team' && (
            <g>
              {teamEntries.map((entry) => {
                const px = CX + entry.displayX * R;
                const py = CY - entry.displayY * R;
                const isHovered = hoveredEntry?.record.id === entry.record.id;
                const dotRadius = teamEntries.length > 25 ? 8.5 : 11;

                return (
                  <g
                    key={entry.record.id}
                    className={onSelectParticipant ? 'cursor-pointer' : ''}
                    onMouseEnter={() => setHoveredEntry(entry)}
                    onMouseLeave={() =>
                      setHoveredEntry((prev) =>
                        prev?.record.id === entry.record.id ? null : prev
                      )
                    }
                    onClick={() => onSelectParticipant?.(entry.record.id)}
                  >
                    <circle
                      cx={px}
                      cy={py}
                      r={isHovered ? dotRadius + 2.5 : dotRadius}
                      fill={isHovered ? '#4F46E5' : '#0F172A'}
                      stroke="#FFFFFF"
                      strokeWidth={isHovered ? '2.5' : '1.8'}
                    />
                    <text
                      x={px}
                      y={py + 3.2}
                      textAnchor="middle"
                      fontSize={teamEntries.length > 25 ? '7.5' : '8.5'}
                      fontWeight="700"
                      fill="#FFFFFF"
                      className="pointer-events-none"
                    >
                      {teamEntries.length > 18 ? entry.index : entry.initials}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
          {/* Comparison Mode (1 Pimpinan + N Anggota A1..An) */}
          {mode === 'comparison' && (
            <g>
              {/* Draw Members first so Leader dot stays clearly on top */}
              {comparisonEntries
                .filter((e) => !e.isLeader)
                .map((entry) => {
                  const px = CX + entry.displayX * R;
                  const py = CY - entry.displayY * R;
                  const isHovered = hoveredComparison?.record.id === entry.record.id;
                  const dotR = comparisonEntries.length > 14 ? 10.5 : 12.5;

                  return (
                    <g
                      key={entry.record.id}
                      className={onSelectParticipant ? 'cursor-pointer' : ''}
                      onMouseEnter={() => setHoveredComparison(entry)}
                      onMouseLeave={() =>
                        setHoveredComparison((prev) =>
                          prev?.record.id === entry.record.id ? null : prev
                        )
                      }
                      onClick={() => onSelectParticipant?.(entry.record.id)}
                    >
                      <circle
                        cx={px}
                        cy={py}
                        r={isHovered ? dotR + 2.5 : dotR}
                        fill={entry.colorHex}
                        stroke="#FFFFFF"
                        strokeWidth={isHovered ? '2.8' : '2.2'}
                      />
                      <text
                        x={px}
                        y={py + 3.5}
                        textAnchor="middle"
                        fontSize={comparisonEntries.length > 14 ? '8' : '9.5'}
                        fontWeight="800"
                        fill="#FFFFFF"
                        className="pointer-events-none"
                      >
                        {entry.roleTag}
                      </text>
                    </g>
                  );
                })}

              {/* Leader (Pimpinan) — Solid Large Black Dot + Floating Name Label */}
              {comparisonEntries
                .filter((e) => e.isLeader)
                .map((leader) => {
                  const px = CX + leader.displayX * R;
                  const py = CY - leader.displayY * R;
                  const isHovered = hoveredComparison?.record.id === leader.record.id;
                  const firstName =
                    leader.record.participantName.trim().split(/\s+/)[0] || 'Pimpinan';
                  const tagText = `Pimpinan · ${firstName.slice(0, 12)}`;
                  const pillWidth = Math.max(76, tagText.length * 6.0 + 14);
                  // Keep floating name pill inside SVG viewBox
                  const labelAbove = py > CY - R + 32;
                  const pillY = labelAbove ? py - 34 : py + 18;
                  const pillX = Math.max(16, Math.min(424 - pillWidth, px - pillWidth / 2));

                  return (
                    <g
                      key={leader.record.id}
                      className={onSelectParticipant ? 'cursor-pointer' : ''}
                      onMouseEnter={() => setHoveredComparison(leader)}
                      onMouseLeave={() =>
                        setHoveredComparison((prev) =>
                          prev?.record.id === leader.record.id ? null : prev
                        )
                      }
                      onClick={() => onSelectParticipant?.(leader.record.id)}
                    >
                      <circle
                        cx={px}
                        cy={py}
                        r={isHovered ? 17 : 15}
                        fill="#0F172A"
                        stroke="#FFFFFF"
                        strokeWidth="2.8"
                      />
                      <circle
                        cx={px}
                        cy={py}
                        r={isHovered ? 19.5 : 17.5}
                        fill="none"
                        stroke="#0F172A"
                        strokeWidth="1.2"
                        strokeDasharray="3 2"
                        opacity="0.55"
                      />
                      <text
                        x={px}
                        y={py + 3.5}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="800"
                        fill="#FFFFFF"
                        className="pointer-events-none"
                      >
                        Lead
                      </text>

                      {/* Crisp Name Tag Label for Leader */}
                      <g className="pointer-events-none">
                        <rect
                          x={pillX}
                          y={pillY}
                          width={pillWidth}
                          height={18}
                          rx={5}
                          fill="#0F172A"
                          stroke="#FFFFFF"
                          strokeWidth="1.2"
                        />
                        <text
                          x={pillX + pillWidth / 2}
                          y={pillY + 12}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill="#FFFFFF"
                        >
                          {tagText}
                        </text>
                      </g>
                    </g>
                  );
                })}
            </g>
          )}
        </svg>
      </div>

      {/* Interactive Floating Tooltip for Admin Team Circumplex Dots */}
      {mode === 'team' && hoveredEntry && (
        <div className="no-print pointer-events-none absolute left-1/2 top-2 z-20 w-64 -translate-x-1/2 rounded-lg border border-slate-200 bg-slate-900/95 px-3.5 py-2.5 text-xs text-white shadow-lg">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-bold truncate">{hoveredEntry.record.participantName}</span>
            <span className="font-mono text-[11px] font-bold text-amber-300 shrink-0">
              {hoveredEntry.record.profileType}
            </span>
          </div>
          {hoveredEntry.record.roleDepartment && (
            <p className="mt-0.5 truncate text-[11px] text-slate-300">
              {hoveredEntry.record.roleDepartment}
            </p>
          )}
          <p className="mt-1 font-mono text-[10px] text-emerald-300">
            {hoveredEntry.point.quadrantLabel} · {hoveredEntry.point.primaryPriority.label}
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">Klik titik untuk buka Personal Report</p>
        </div>
      )}

      {/* Interactive Floating Tooltip for Comparison Mode */}
      {mode === 'comparison' && hoveredComparison && (
        <div className="no-print pointer-events-none absolute left-1/2 top-2 z-20 w-64 -translate-x-1/2 rounded-lg border border-slate-200 bg-slate-900/95 px-3.5 py-2.5 text-xs text-white shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-white/70 shrink-0"
                style={{ backgroundColor: hoveredComparison.colorHex }}
              />
              <span className="font-mono text-[11px] font-bold text-amber-300 shrink-0">
                [{hoveredComparison.roleTag}]
              </span>
              <span className="font-bold truncate">{hoveredComparison.record.participantName}</span>
            </div>
            <span className="font-mono text-[11px] font-bold text-white shrink-0">
              {hoveredComparison.record.profileType}
            </span>
          </div>
          {hoveredComparison.record.roleDepartment && (
            <p className="mt-0.5 truncate text-[11px] text-slate-300">
              {hoveredComparison.record.roleDepartment}
            </p>
          )}
          <p className="mt-1 font-mono text-[10px] text-emerald-300">
            {hoveredComparison.point.quadrantLabel} ·{' '}
            {hoveredComparison.point.primaryPriority.label} (
            {hoveredComparison.point.primaryPriority.indonesianLabel})
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">Klik titik untuk buka Personal Report</p>
        </div>
      )}
    </div>
  );
}
