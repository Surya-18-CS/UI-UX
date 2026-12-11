import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Compass,
  Mountain,
  Wind,
  Thermometer,
  Sparkles,
  ArrowUpRight,
  Command,
  Play,
  Pause,
  Layers,
  Check,
  Radio,
  Users,
  Calendar,
  Sliders,
  ShieldCheck,
  MapPin,
  Gauge,
} from 'lucide-react';
import { EXPEDITIONS, GEAR_ADDONS, TIERS } from './data/expeditions';
import GlobeHeroCanvas from './components/GlobeHeroCanvas';
import TerrainStudio3D from './components/TerrainStudio3D';
import MagneticCursor from './components/MagneticCursor';
import TiltCard from './components/TiltCard';
import ElevationChart from './components/ElevationChart';
import ExpeditionPass3D from './components/ExpeditionPass3D';
import CommandPalette from './components/CommandPalette';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const rootRef = useRef(null);
  const [activeId, setActiveId] = useState(EXPEDITIONS[0].id);
  const [terrainMode, setTerrainMode] = useState('glacier');
  const [altitudeAmp, setAltitudeAmp] = useState(1.15);
  const [flyoverActive, setFlyoverActive] = useState(false);
  const [filterCat, setFilterCat] = useState('all');
  const [cmdOpen, setCmdOpen] = useState(false);

  // Trip Builder SaaS State
  const [selectedTierId, setSelectedTierId] = useState('apex');
  const [days, setDays] = useState(EXPEDITIONS[0].defaultDays);
  const [guests, setGuests] = useState(2);
  const [selectedAddons, setSelectedAddons] = useState(['satcom', 'drone']);
  const [travelerName, setTravelerName] = useState('ARIA VANCE');
  const [bookingLocked, setBookingLocked] = useState(false);

  const activeExp = useMemo(
    () => EXPEDITIONS.find((e) => e.id === activeId) || EXPEDITIONS[0],
    [activeId]
  );

  const activeTier = useMemo(
    () => TIERS.find((t) => t.id === selectedTierId) || TIERS[1],
    [selectedTierId]
  );

  const handleSelectExpedition = (id) => {
    setActiveId(id);
    const found = EXPEDITIONS.find((e) => e.id === id);
    if (found) {
      setDays(found.defaultDays);
    }
    setBookingLocked(false);
  };

  const toggleAddon = (id) => {
    setBookingLocked(false);
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalCost = useMemo(() => {
    const base = activeExp.pricePerDay * days * guests * activeTier.multiplier;
    const addonsCost = GEAR_ADDONS.filter((a) => selectedAddons.includes(a.id)).reduce(
      (sum, a) => sum + a.price * (a.id === 'bio' ? guests : 1),
      0
    );
    return Math.round(base + addonsCost);
  }, [activeExp, days, guests, activeTier, selectedAddons]);

  const filteredExpeditions = useMemo(() => {
    if (filterCat === 'all') return EXPEDITIONS;
    if (filterCat === 'extreme') return EXPEDITIONS.filter((e) => e.difficultyScore >= 85);
    if (filterCat === 'alpine')
      return EXPEDITIONS.filter((e) => e.difficultyScore >= 75 && e.difficultyScore < 85);
    return EXPEDITIONS.filter((e) => e.difficultyScore < 75);
  }, [filterCat]);

  const jumpTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  // Cmd+K shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // GSAP Entrance & ScrollTrigger Choreography
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 32,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
      });

      gsap.utils.toArray('.scroll-section').forEach((sec) => {
        gsap.from(sec, {
          y: 44,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sec,
            start: 'top 82%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-screen bg-[#05080f] text-slate-100 overflow-x-hidden">
      <MagneticCursor />

      {/* Persistent 3D WebGL Globe + Starfield Backdrop */}
      <GlobeHeroCanvas
        expeditions={EXPEDITIONS}
        activeId={activeId}
        onSelectExpedition={handleSelectExpedition}
      />

      {/* Ambient Atmospheric Vignette + Tactical Grid */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-grid-tactical opacity-50" />
      <div
        className="pointer-events-none fixed inset-0 z-[1] transition-colors duration-700"
        style={{
          background: `radial-gradient(circle 680px at 78% 36%, ${activeExp.accent}18, transparent 70%)`,
        }}
      />

      {/* Command Palette */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        expeditions={EXPEDITIONS}
        onSelectExpedition={handleSelectExpedition}
        onJumpSection={jumpTo}
        onSetTerrainMode={setTerrainMode}
      />

      {/* Sticky Glass SaaS Navigation */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-7xl">
        <div className="glass-panel rounded-2xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/15 bg-white/[0.05]"
              style={{ boxShadow: `0 0 24px ${activeExp.accent}35` }}
            >
              <Compass className="w-4 h-4" style={{ color: activeExp.accent }} />
            </div>
            <div>
              <div className="font-display font-extrabold text-sm tracking-[0.14em] text-white">
                TERRAVERSE
              </div>
              <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                EXPEDITION OS v4.2
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-white/[0.03] border border-white/[0.07] p-1">
            {[
              { id: 'hero', label: '3D Globe' },
              { id: 'studio', label: 'Terrain Studio' },
              { id: 'expeditions', label: 'Expeditions' },
              { id: 'builder', label: 'Trip Builder' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => jumpTo(item.id)}
                data-cursor="JUMP"
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] transition-all"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setCmdOpen(true)}
              data-cursor="SEARCH"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-pill text-xs text-slate-300 hover:text-white hover:border-white/25 transition-all"
            >
              <Command className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-mono-tech text-[11px]">⌘K</span>
            </button>

            <button
              onClick={() => jumpTo('builder')}
              data-cursor="LAUNCH"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#05080f] transition-transform hover:scale-[1.03] active:scale-[0.97]"
              style={{
                background: `linear-gradient(135deg, ${activeExp.accent}, #f8fafc)`,
                boxShadow: `0 0 28px ${activeExp.accent}55`,
              }}
            >
              <span>Deploy Trip</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT LAYER */}
      <main className="relative z-10 pointer-events-none">
        {/* ================= SECTION 1: HERO + 3D GLOBE HUD ================= */}
        <section
          id="hero"
          className="min-h-screen flex flex-col justify-between pt-28 pb-8 px-4 sm:px-8 max-w-7xl mx-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto py-8">
            {/* Left Editorial + SaaS Telemetry HUD */}
            <div className="lg:col-span-6 space-y-6 pointer-events-auto">
              <div className="hero-reveal inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-pill">
                <Radio className="w-3.5 h-3.5 animate-pulse" style={{ color: activeExp.accent }} />
                <span className="font-mono-tech text-[11px] tracking-[0.16em] text-slate-200 uppercase">
                  LIVE ORBITAL LOCK // {activeExp.code}
                </span>
              </div>

              <h1 className="hero-reveal font-display font-extrabold text-4xl sm:text-6xl xl:text-[64px] leading-[0.98] tracking-tight text-white">
                ENGINEER YOUR{' '}
                <span
                  className="bg-clip-text text-transparent transition-all duration-500"
                  style={{
                    backgroundImage: `linear-gradient(120deg, #ffffff 10%, ${activeExp.accent} 55%, ${activeExp.accentSecondary} 100%)`,
                  }}
                >
                  NEXT FRONTIER
                </span>
              </h1>

              <p className="hero-reveal text-sm sm:text-base text-slate-300/90 max-w-xl leading-relaxed">
                Real-time 3D topographic intelligence, autonomous alpine routing, and holographic
                expedition passes. Spin the globe, inspect live LiDAR ridges, and deploy your
                mission in seconds.
              </p>

              {/* Quick Globe Destination Switcher Pills */}
              <div className="hero-reveal space-y-2">
                <div className="font-mono-tech text-[10px] tracking-[0.2em] text-slate-400 uppercase">
                  CLICK PIN ON 3D GLOBE OR SELECT SECTOR
                </div>
                <div className="flex flex-wrap gap-2">
                  {EXPEDITIONS.map((exp) => {
                    const selected = exp.id === activeId;
                    return (
                      <button
                        key={exp.id}
                        onClick={() => handleSelectExpedition(exp.id)}
                        data-cursor="LOCK PIN"
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-2 border ${
                          selected
                            ? 'bg-white/12 text-white border-white/30 shadow-lg'
                            : 'bg-white/[0.03] text-slate-300 border-white/[0.08] hover:bg-white/[0.08]'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: exp.accent,
                            boxShadow: selected ? `0 0 12px ${exp.accent}` : 'none',
                          }}
                        />
                        {exp.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Target Live Telemetry Card */}
              <div className="hero-reveal glass-panel rounded-2xl p-4 sm:p-5 border border-white/10">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/10">
                  <div>
                    <div className="font-mono-tech text-[10px] tracking-widest text-slate-400 uppercase">
                      {activeExp.region} • {activeExp.lat.toFixed(2)}°, {activeExp.lon.toFixed(2)}°
                    </div>
                    <div className="font-display text-xl font-bold text-white mt-0.5">
                      {activeExp.name}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">{activeExp.tagline}</p>
                  </div>
                  <span
                    className="font-mono-tech text-[11px] font-semibold px-2.5 py-1 rounded-lg border"
                    style={{
                      color: activeExp.accent,
                      borderColor: `${activeExp.accent}55`,
                      backgroundColor: `${activeExp.accent}15`,
                    }}
                  >
                    {activeExp.difficulty}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                    <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-slate-400">
                      <Mountain className="w-3 h-3 text-cyan-400" /> SUMMIT
                    </div>
                    <div className="font-display font-bold text-base text-white mt-0.5">
                      {activeExp.elevation}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                    <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-slate-400">
                      <Wind className="w-3 h-3 text-sky-400" /> WIND
                    </div>
                    <div className="font-display font-bold text-base text-white mt-0.5">
                      {activeExp.wind}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                    <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-slate-400">
                      <Thermometer className="w-3 h-3 text-orange-400" /> TEMP
                    </div>
                    <div className="font-display font-bold text-base text-white mt-0.5">
                      {activeExp.temp}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] px-3 py-2">
                    <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-slate-400">
                      <Gauge className="w-3 h-3 text-emerald-400" /> ROUTE
                    </div>
                    <div className="font-display font-bold text-base text-white mt-0.5">
                      {activeExp.distanceKm} km
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.07]">
                  <span className="font-mono-tech text-[11px] text-slate-400">
                    {activeExp.telemetrySummary}
                  </span>
                  <button
                    onClick={() => jumpTo('studio')}
                    data-cursor="OPEN 3D"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                    style={{ color: activeExp.accent }}
                  >
                    Inspect 3D Ridge <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right column intentionally lets the interactive 3D Globe shine + floating drag hint */}
            <div className="lg:col-span-6 hidden lg:flex flex-col items-end justify-end min-h-[420px]">
              <div className="glass-pill rounded-full px-4 py-2 flex items-center gap-2.5 text-xs text-slate-300 pointer-events-auto">
                <span className="relative flex h-2.5 w-2.5">
                  <span
                    className="animate-radar absolute inline-flex h-full w-full rounded-full opacity-75"
                    style={{ backgroundColor: activeExp.accent }}
                  />
                  <span
                    className="relative inline-flex rounded-full h-2.5 w-2.5"
                    style={{ backgroundColor: activeExp.accent }}
                  />
                </span>
                <span className="font-mono-tech text-[11px]">
                  DRAG TO ORBIT EARTH • CLICK BEACONS TO LOCK
                </span>
              </div>
            </div>
          </div>

          {/* Kinetic Telemetry Marquee Strip */}
          <div className="pointer-events-auto glass-panel rounded-2xl py-2.5 overflow-hidden border border-white/10">
            <div className="animate-marquee flex items-center gap-8 px-4 font-mono-tech text-[11px] tracking-wider text-slate-300">
              {[...EXPEDITIONS, ...EXPEDITIONS].map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  onClick={() => handleSelectExpedition(item.id)}
                  className="flex items-center gap-2.5 hover:text-white transition-colors whitespace-nowrap"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.accent }}
                  />
                  <span className="font-bold text-white">{item.code}</span>
                  <span>{item.name.toUpperCase()}</span>
                  <span className="text-slate-500">//</span>
                  <span style={{ color: item.accent }}>{item.elevation}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-400">{item.slotsLeft} SLOTS</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ================= SECTION 2: 3D TERRAIN & ROUTE STUDIO ================= */}
        <section id="studio" className="scroll-section py-20 px-4 sm:px-8 max-w-7xl mx-auto pointer-events-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] text-cyan-400 uppercase mb-2">
                <Layers className="w-3.5 h-3.5" /> 02 // REAL-TIME 3D ROUTE STUDIO
              </div>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight">
                Interactive LiDAR Terrain Engine
              </h2>
            </div>
            <p className="text-sm text-slate-300 max-w-md">
              Inspect procedural 3D mountain ridges, switch LiDAR shaders, amplify elevation relief,
              or engage autonomous drone flyover along the expedition ribbon.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 3D Terrain WebGL Viewport */}
            <div className="lg:col-span-7 glass-panel rounded-3xl p-3 sm:p-4 flex flex-col">
              {/* Top Studio Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 px-1">
                <div className="flex flex-wrap items-center gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/[0.08]">
                  {[
                    { id: 'glacier', label: 'Glacier Relief' },
                    { id: 'topo', label: 'Topographic Wire' },
                    { id: 'thermal', label: 'Thermal LiDAR' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setTerrainMode(m.id)}
                      data-cursor="SHADER"
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        terrainMode === m.id
                          ? 'bg-white text-[#05080f] shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setFlyoverActive((f) => !f)}
                  data-cursor={flyoverActive ? 'STOP CAM' : 'FLYOVER'}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    flyoverActive
                      ? 'bg-cyan-400/20 border-cyan-300/60 text-cyan-200'
                      : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {flyoverActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {flyoverActive ? 'Drone Chase Active' : 'Simulate Flyover'}
                </button>
              </div>

              {/* 3D Canvas Container */}
              <div className="relative flex-1 h-[400px] sm:h-[440px] rounded-2xl bg-[#04070e] border border-white/[0.07] overflow-hidden">
                <TerrainStudio3D
                  expedition={activeExp}
                  renderMode={terrainMode}
                  altitudeAmp={altitudeAmp}
                  flyoverActive={flyoverActive}
                />

                {/* Bottom Overlay Slider */}
                <div className="absolute bottom-3 left-3 right-3 glass-pill rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 font-mono-tech text-[11px] text-slate-300">
                    <Sliders className="w-3.5 h-3.5" style={{ color: activeExp.accent }} />
                    <span>RIDGE AMPLITUDE</span>
                    <span className="text-white font-bold">{altitudeAmp.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.75"
                    step="0.05"
                    value={altitudeAmp}
                    onChange={(e) => setAltitudeAmp(parseFloat(e.target.value))}
                    className="w-44 sm:w-56 accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Right Telemetry & Elevation Profile */}
            <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <div className="font-mono-tech text-[10px] tracking-widest text-slate-400">
                      ACTIVE CORRIDOR // {activeExp.code}
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white">
                      {activeExp.name}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-tech text-[10px] text-slate-400">BASE RATE</div>
                    <div className="font-display text-xl font-extrabold" style={{ color: activeExp.accent }}>
                      ${activeExp.pricePerDay}
                      <span className="text-xs font-normal text-slate-400">/day</span>
                    </div>
                  </div>
                </div>

                <ElevationChart
                  points={activeExp.elevationProfile}
                  accent={activeExp.accent}
                  checkpoints={activeExp.checkpoints}
                />
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tech text-slate-400">TERRAIN INDEX</span>
                  <span className="font-mono-tech font-bold text-white">
                    {activeExp.difficultyScore} / 100
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${activeExp.difficultyScore}%`,
                      background: `linear-gradient(90deg, ${activeExp.accent}, ${activeExp.accentSecondary})`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-300">
                    {activeExp.slotsLeft} autonomous permits left this window
                  </span>
                  <button
                    onClick={() => jumpTo('builder')}
                    data-cursor="CONFIGURE"
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#05080f] transition-transform hover:scale-105"
                    style={{ backgroundColor: activeExp.accent }}
                  >
                    Configure
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 3: 3D TILT EXPEDITION MATRIX ================= */}
        <section
          id="expeditions"
          className="scroll-section py-20 px-4 sm:px-8 max-w-7xl mx-auto pointer-events-auto"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="font-mono-tech text-xs tracking-[0.2em] text-orange-400 uppercase mb-2">
                03 // GLOBAL EXPEDITION MATRIX
              </div>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight">
                Curated High-Output Routes
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/[0.08]">
              {[
                { id: 'all', label: 'All Sectors' },
                { id: 'extreme', label: 'Apex Extreme' },
                { id: 'alpine', label: 'Alpine Ridge' },
                { id: 'desert', label: 'Volcanic & Desert' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterCat(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    filterCat === tab.id
                      ? 'bg-white text-[#05080f]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExpeditions.map((exp) => {
              const isSelected = exp.id === activeId;
              return (
                <TiltCard
                  key={exp.id}
                  accent={exp.accent}
                  cursorLabel="LOAD 3D"
                  onClick={() => {
                    handleSelectExpedition(exp.id);
                    jumpTo('studio');
                  }}
                  className={`glass-panel rounded-3xl p-6 cursor-pointer border transition-colors ${
                    isSelected ? 'border-white/35' : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono-tech text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.05] text-slate-300">
                      {exp.code}
                    </span>
                    <span
                      className="font-mono-tech text-[11px] font-semibold px-2.5 py-1 rounded-full"
                      style={{
                        color: exp.accent,
                        backgroundColor: `${exp.accent}18`,
                      }}
                    >
                      {exp.difficulty}
                    </span>
                  </div>

                  <div className="font-mono-tech text-[11px] text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3" style={{ color: exp.accent }} />
                    {exp.region}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white mt-1">{exp.name}</h3>
                  <p className="text-xs text-slate-300/90 mt-1.5 leading-relaxed">{exp.tagline}</p>

                  {/* Mini SVG Elevation Sparkline */}
                  <div className="my-5 rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                    <svg viewBox="0 0 220 44" className="w-full h-11 overflow-visible">
                      <path
                        d={exp.elevationProfile
                          .map((v, i) => {
                            const x = (i / (exp.elevationProfile.length - 1)) * 220;
                            const min = Math.min(...exp.elevationProfile);
                            const max = Math.max(...exp.elevationProfile);
                            const y = 38 - ((v - min) / (max - min || 1)) * 30;
                            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke={exp.accent}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="flex justify-between font-mono-tech text-[10px] text-slate-400 mt-1">
                      <span>{exp.distanceKm} KM TRAVERSE</span>
                      <span className="text-white">{exp.elevation} MAX</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                    <div>
                      <span className="font-display text-lg font-extrabold text-white">
                        ${exp.pricePerDay}
                      </span>
                      <span className="text-xs text-slate-400"> / day</span>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold"
                      style={{ color: exp.accent }}
                    >
                      {isSelected ? 'Active on 3D Globe' : 'Inspect 3D Terrain'}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </section>

        {/* ================= SECTION 4: SAAS TRIP BUILDER + 3D PASS ================= */}
        <section
          id="builder"
          className="scroll-section py-20 pb-28 px-4 sm:px-8 max-w-7xl mx-auto pointer-events-auto"
        >
          <div className="mb-10">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] text-emerald-400 uppercase mb-2">
              <Sparkles className="w-3.5 h-3.5" /> 04 // AUTONOMOUS MISSION CONFIGURATOR
            </div>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight">
              Build & Mint Your 3D Expedition Pass
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left SaaS Configurator Controls */}
            <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 space-y-7">
              {/* Step 1: Explorer Name & Sector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono-tech text-[11px] text-slate-400 mb-2">
                    LEAD EXPLORER CALLSIGN
                  </label>
                  <input
                    type="text"
                    value={travelerName}
                    onChange={(e) => {
                      setTravelerName(e.target.value.toUpperCase());
                      setBookingLocked(false);
                    }}
                    placeholder="ENTER NAME"
                    className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block font-mono-tech text-[11px] text-slate-400 mb-2">
                    TARGET EXPEDITION
                  </label>
                  <select
                    value={activeId}
                    onChange={(e) => handleSelectExpedition(e.target.value)}
                    className="w-full rounded-xl bg-[#0b1322] border border-white/15 px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-cyan-400"
                  >
                    {EXPEDITIONS.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.code} — {e.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Step 2: Sliders for Days & Squad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-1.5 font-mono-tech text-[11px] text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" /> DURATION
                    </span>
                    <span className="font-display font-bold text-white">{days} Days</span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="14"
                    value={days}
                    onChange={(e) => {
                      setDays(Number(e.target.value));
                      setBookingLocked(false);
                    }}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-1.5 font-mono-tech text-[11px] text-slate-300">
                      <Users className="w-3.5 h-3.5 text-orange-400" /> SQUAD SIZE
                    </span>
                    <span className="font-display font-bold text-white">
                      {guests} {guests === 1 ? 'Explorer' : 'Explorers'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    value={guests}
                    onChange={(e) => {
                      setGuests(Number(e.target.value));
                      setBookingLocked(false);
                    }}
                    className="w-full accent-orange-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Step 3: Tier Selector */}
              <div>
                <div className="font-mono-tech text-[11px] text-slate-400 mb-3">
                  OPERATIONAL SUPPORT TIER
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {TIERS.map((tier) => {
                    const active = tier.id === selectedTierId;
                    return (
                      <button
                        key={tier.id}
                        onClick={() => {
                          setSelectedTierId(tier.id);
                          setBookingLocked(false);
                        }}
                        className={`text-left rounded-2xl p-4 border transition-all ${
                          active
                            ? 'bg-white/10 border-cyan-300/60 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                            : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="font-mono-tech text-[10px] text-cyan-300 uppercase">
                          {tier.badge}
                        </div>
                        <div className="font-display font-bold text-sm text-white mt-1">
                          {tier.name}
                        </div>
                        <ul className="mt-2.5 space-y-1 text-[11px] text-slate-300">
                          {tier.perks.map((p) => (
                            <li key={p} className="flex items-center gap-1.5">
                              <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 4: Tactical Hardware & Airlift Add-ons */}
              <div>
                <div className="font-mono-tech text-[11px] text-slate-400 mb-3">
                  TACTICAL TELEMETRY & AIRLIFT MODULES
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {GEAR_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        onClick={() => toggleAddon(addon.id)}
                        className={`text-left rounded-2xl p-3.5 border transition-all flex items-start justify-between gap-3 ${
                          checked
                            ? 'bg-cyan-400/10 border-cyan-300/50'
                            : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-tech text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-cyan-300">
                              {addon.tag}
                            </span>
                            <span className="text-xs font-semibold text-white">{addon.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{addon.desc}</p>
                        </div>
                        <span className="font-mono-tech text-xs font-bold text-white shrink-0">
                          +${addon.price}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Holographic Pass + Dispatch Action */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
              <ExpeditionPass3D
                expedition={activeExp}
                travelerName={travelerName}
                tier={activeTier}
                days={days}
                guests={guests}
                totalCost={totalCost}
                confirmed={bookingLocked}
              />

              <div className="glass-panel rounded-3xl p-5 space-y-4 max-w-[440px] mx-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono-tech text-[10px] text-slate-400">
                      ESTIMATED MISSION TOTAL
                    </div>
                    <div className="font-display text-3xl font-extrabold text-white">
                      ${totalCost.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right font-mono-tech text-[11px] text-emerald-400">
                    INSTANT PERMIT SYNC
                    <div className="text-slate-400">FREE 72H RESCHEDULE</div>
                  </div>
                </div>

                <button
                  onClick={() => setBookingLocked(true)}
                  data-cursor="DISPATCH"
                  className="w-full py-3.5 rounded-2xl font-display font-bold text-sm text-[#05080f] transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                  style={{
                    background: bookingLocked
                      ? 'linear-gradient(135deg, #10b981, #34d399)'
                      : `linear-gradient(135deg, ${activeExp.accent}, #f8fafc)`,
                    boxShadow: `0 12px 36px -8px ${
                      bookingLocked ? '#10b98188' : `${activeExp.accent}88`
                    }`,
                  }}
                >
                  {bookingLocked ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      MISSION PASS LOCKED // DISPATCHED
                    </>
                  ) : (
                    <>
                      LOCK & DISPATCH EXPEDITION PASS
                      <ArrowUpRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {bookingLocked && (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-4 py-3 text-xs text-emerald-200 font-mono-tech text-center">
                    TELEMETRY UPLINK CONFIRMED • REF #{activeExp.code}-{days}D-{guests}X
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.08] py-8 px-4 sm:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div className="font-mono-tech">
          TERRAVERSE // AUTONOMOUS EXPEDITION & ADVENTURE SAAS PROTOTYPE
        </div>
        <div className="font-mono-tech text-slate-500">
          THREE.JS WEBGL • GLSL FRESNEL SHADERS • GSAP SCROLLTRIGGER
        </div>
      </footer>
    </div>
  );
}
