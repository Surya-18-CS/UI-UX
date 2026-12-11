import { useEffect, useState } from 'react';
import { Search, Compass, Mountain, Sliders, X, ArrowRight } from 'lucide-react';

export default function CommandPalette({
  open,
  onClose,
  expeditions,
  onSelectExpedition,
  onJumpSection,
  onSetTerrainMode,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = expeditions.filter(
    (e) =>
      e.name.toLowerCase().includes(q) ||
      e.region.toLowerCase().includes(q) ||
      e.code.toLowerCase().includes(q)
  );

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md flex items-start justify-center pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl glass-panel rounded-2xl overflow-hidden border border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search className="w-4 h-4 text-cyan-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to expedition, 3D terrain mode, or builder..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          <div>
            <div className="px-2.5 py-1 font-mono-tech text-[10px] tracking-widest text-slate-400 uppercase">
              3D Globe Targets
            </div>
            {filtered.map((exp) => (
              <button
                key={exp.id}
                onClick={() => {
                  onSelectExpedition(exp.id);
                  onJumpSection('hero');
                  onClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.06] text-left transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: exp.accent, boxShadow: `0 0 10px ${exp.accent}` }}
                  />
                  <div>
                    <div className="text-sm font-semibold text-white">{exp.name}</div>
                    <div className="text-xs text-slate-400">
                      {exp.region} • {exp.elevation}
                    </div>
                  </div>
                </div>
                <span className="font-mono-tech text-[11px] text-slate-400 flex items-center gap-1">
                  {exp.code} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>

          <div className="border-t border-white/10 pt-2">
            <div className="px-2.5 py-1 font-mono-tech text-[10px] tracking-widest text-slate-400 uppercase">
              SaaS Workspace & 3D Modes
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 px-1">
              <button
                onClick={() => {
                  onSetTerrainMode('topo');
                  onJumpSection('studio');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-xs text-slate-200"
              >
                <Compass className="w-3.5 h-3.5 text-cyan-400" /> Topographic Wire
              </button>
              <button
                onClick={() => {
                  onSetTerrainMode('glacier');
                  onJumpSection('studio');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-xs text-slate-200"
              >
                <Mountain className="w-3.5 h-3.5 text-sky-300" /> Glacier Relief
              </button>
              <button
                onClick={() => {
                  onJumpSection('builder');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-xs text-slate-200"
              >
                <Sliders className="w-3.5 h-3.5 text-orange-400" /> Trip Builder
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
