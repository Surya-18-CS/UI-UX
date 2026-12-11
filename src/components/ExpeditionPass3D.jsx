import { useRef, useState } from 'react';
import { QrCode, ShieldCheck, Sparkles, Compass } from 'lucide-react';

export default function ExpeditionPass3D({
  expedition,
  travelerName,
  tier,
  days,
  guests,
  totalCost,
  confirmed,
}) {
  const cardRef = useRef(null);
  const [rot, setRot] = useState({ x: 6, y: -10 });
  const [shine, setShine] = useState({ x: 35, y: 30 });

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setRot({
      x: (0.5 - py) * 22,
      y: (px - 0.5) * 24,
    });
    setShine({ x: px * 100, y: py * 100 });
  };

  const handleLeave = () => {
    setRot({ x: 5, y: -8 });
  };

  return (
    <div className="perspective-1200 w-full max-w-[440px] mx-auto">
      <div
        ref={cardRef}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        data-cursor="TILT 3D PASS"
        style={{
          transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
          transition: 'transform 160ms ease-out',
        }}
        className="relative preserve-3d rounded-3xl p-[1.5px] shadow-[0_32px_90px_-18px_rgba(0,0,0,0.85)]"
      >
        {/* Dynamic holographic border */}
        <div
          className="absolute inset-0 rounded-3xl opacity-85"
          style={{
            background: `linear-gradient(${115 + rot.y * 2}deg, ${expedition.accent}, rgba(255,255,255,0.22), ${expedition.accentSecondary})`,
          }}
        />

        {/* Pass body */}
        <div className="relative rounded-[22px] bg-[#070d18] holo-gradient overflow-hidden p-6">
          {/* Specular mouse glare */}
          <div
            className="pointer-events-none absolute inset-0 mix-blend-screen"
            style={{
              background: `radial-gradient(circle 220px at ${shine.x}% ${shine.y}%, rgba(255,255,255,0.22), transparent 65%)`,
            }}
          />

          {/* Top Bar */}
          <div className="relative flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/15 bg-white/5"
                style={{ boxShadow: `0 0 22px ${expedition.accent}44` }}
              >
                <Compass className="w-4 h-4" style={{ color: expedition.accent }} />
              </div>
              <div>
                <div className="font-mono-tech text-[10px] tracking-[0.22em] text-slate-400">
                  TERRAVERSE // EXPEDITION PASS
                </div>
                <div className="font-display font-bold text-sm tracking-wide text-white">
                  {expedition.code} — {tier.name.toUpperCase()}
                </div>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-mono-tech font-semibold tracking-wider border ${
                confirmed
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-300'
              }`}
            >
              {confirmed ? <ShieldCheck className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
              {confirmed ? 'LOCKED' : 'LIVE PREVIEW'}
            </span>
          </div>

          {/* Destination Headline */}
          <div className="relative py-5">
            <div className="font-mono-tech text-[11px] text-slate-400 tracking-widest uppercase">
              {expedition.region}
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1 tracking-tight">
              {expedition.name}
            </div>
            <div className="flex flex-wrap gap-3 mt-3 font-mono-tech text-[11px] text-slate-300">
              <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/10">
                LAT {expedition.lat.toFixed(2)}°
              </span>
              <span className="px-2 py-0.5 rounded bg-white/[0.06] border border-white/10">
                LON {expedition.lon.toFixed(2)}°
              </span>
              <span
                className="px-2 py-0.5 rounded border font-semibold"
                style={{
                  borderColor: `${expedition.accent}55`,
                  backgroundColor: `${expedition.accent}18`,
                  color: expedition.accent,
                }}
              >
                MAX {expedition.elevation}
              </span>
            </div>
          </div>

          {/* Perforated divider */}
          <div className="relative my-2 flex items-center">
            <div className="w-4 h-4 -ml-8 rounded-full bg-[#05080f] border-r border-white/15" />
            <div className="flex-1 border-t border-dashed border-white/15 mx-2" />
            <div className="w-4 h-4 -mr-8 rounded-full bg-[#05080f] border-l border-white/15" />
          </div>

          {/* Metadata Footer */}
          <div className="relative pt-3 flex items-end justify-between gap-4">
            <div className="space-y-2.5 flex-1 min-w-0">
              <div>
                <div className="font-mono-tech text-[10px] text-slate-400">LEAD EXPLORER</div>
                <div className="text-sm font-semibold text-white truncate">
                  {travelerName.trim() || 'COMMANDER NOVA'}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="font-mono-tech text-[9px] text-slate-400">WINDOW</div>
                  <div className="text-xs font-semibold text-slate-100">{days} Days</div>
                </div>
                <div>
                  <div className="font-mono-tech text-[9px] text-slate-400">SQUAD</div>
                  <div className="text-xs font-semibold text-slate-100">
                    {guests} {guests === 1 ? 'Explorer' : 'Explorers'}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tech text-[9px] text-slate-400">TOTAL</div>
                  <div className="text-xs font-bold" style={{ color: expedition.accent }}>
                    ${totalCost.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 p-2 rounded-xl bg-white/95 text-[#05080f] shadow-lg">
              <QrCode className="w-12 h-12" strokeWidth={1.6} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
