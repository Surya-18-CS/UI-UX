import { useState } from 'react';

export default function ElevationChart({ points, accent = '#22D3EE', checkpoints = [] }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const w = 520;
  const h = 150;
  const padX = 16;
  const padY = 20;

  const min = Math.min(...points) * 0.85;
  const max = Math.max(...points) * 1.08;

  const coords = points.map((val, idx) => {
    const x = padX + (idx / (points.length - 1)) * (w - padX * 2);
    const y = h - padY - ((val - min) / (max - min || 1)) * (h - padY * 2);
    return { x, y, val };
  });

  const linePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${h - 6} L ${coords[0].x.toFixed(1)} ${h - 6} Z`;

  const peakIdx = points.indexOf(Math.max(...points));
  const peak = coords[peakIdx];
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : peak;

  return (
    <div className="relative w-full">
      <div className="flex items-center justify-between text-[11px] font-mono-tech text-slate-400 mb-2">
        <span>ELEVATION TELEMETRY PROFILE</span>
        <span className="text-slate-200 font-semibold">
          {hoverIdx !== null ? `SECTOR ${hoverIdx + 1}: ` : 'SUMMIT CREST: '}
          <span style={{ color: accent }}>{activePoint.val.toLocaleString()}m</span>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-36 overflow-visible"
        onPointerLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={`elevGrad-${accent.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            x2={w - padX}
            y1={h * ratio}
            y2={h * ratio}
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="4 4"
          />
        ))}

        {/* Area & Stroke */}
        <path d={areaPath} fill={`url(#elevGrad-${accent.replace('#', '')})`} />
        <path
          d={linePath}
          fill="none"
          stroke={accent}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Interactive nodes */}
        {coords.map((pt, i) => (
          <g key={i} onPointerEnter={() => setHoverIdx(i)} className="cursor-pointer">
            <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
            {(i === peakIdx || i === hoverIdx) && (
              <>
                <line
                  x1={pt.x}
                  x2={pt.x}
                  y1={pt.y}
                  y2={h - 6}
                  stroke={accent}
                  strokeOpacity="0.35"
                  strokeDasharray="3 3"
                />
                <circle cx={pt.x} cy={pt.y} r="8" fill={accent} fillOpacity="0.22" />
              </>
            )}
            <circle
              cx={pt.x}
              cy={pt.y}
              r={i === peakIdx || i === hoverIdx ? 4.5 : 2.5}
              fill={i === peakIdx || i === hoverIdx ? '#ffffff' : accent}
              stroke={accent}
              strokeWidth="1.5"
            />
          </g>
        ))}
      </svg>

      {checkpoints.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
          {checkpoints.map((cp, idx) => (
            <div
              key={cp.name}
              className="rounded-lg bg-white/[0.03] border border-white/[0.07] px-2.5 py-2"
            >
              <div className="flex items-center justify-between font-mono-tech text-[10px] text-slate-400">
                <span>0{idx + 1}</span>
                <span style={{ color: accent }}>{cp.alt}</span>
              </div>
              <div className="text-xs font-medium text-slate-200 truncate mt-0.5">{cp.name}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
