import React, { useEffect, useRef, useState } from 'react';
import { Layers, Pin, PinOff } from 'lucide-react';
import { OrbitalClock } from './components/OrbitalClock';
import { PomodoroTimer } from './components/PomodoroTimer';
import { WorldClocks } from './components/WorldClocks';
import { ElectronPackageModal } from './components/ElectronPackageModal';
import { DayPhase, PHASE_THEMES, PhaseSetting, resolveDayPhase } from './types/clock';

declare global {
  interface Window {
    electronAPI?: {
      toggleWidgetMode?: (enabled: boolean) => void;
      setAlwaysOnTop?: (enabled: boolean) => void;
      minimizeWindow?: () => void;
      closeWindow?: () => void;
    };
  }
}

export default function App() {
  const [phaseSetting, setPhaseSetting] = useState<PhaseSetting>('auto');
  const [autoPhase, setAutoPhase] = useState<DayPhase>(() =>
    resolveDayPhase(new Date().getHours())
  );
  const [use24Hour, setUse24Hour] = useState<boolean>(
    () => localStorage.getItem('meridian_24h') !== 'false'
  );
  const [showSeconds, setShowSeconds] = useState<boolean>(
    () => localStorage.getItem('meridian_seconds') !== 'false'
  );
  const [widgetMode, setWidgetMode] = useState<boolean>(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState<boolean>(true);
  const [glassOpacity, setGlassOpacity] = useState<number>(62);
  const [kitOpen, setKitOpen] = useState<boolean>(false);

  // Draggable offset for Widget Mode preview
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(
    null
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setAutoPhase(resolveDayPhase(new Date().getHours()));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const activePhase: DayPhase = phaseSetting === 'auto' ? autoPhase : phaseSetting;
  const theme = PHASE_THEMES[activePhase];

  const handleToggle24Hour = () => {
    setUse24Hour((prev) => {
      const next = !prev;
      localStorage.setItem('meridian_24h', String(next));
      return next;
    });
  };

  const handleToggleSeconds = () => {
    setShowSeconds((prev) => {
      const next = !prev;
      localStorage.setItem('meridian_seconds', String(next));
      return next;
    });
  };

  const toggleWidgetMode = () => {
    setWidgetMode((prev) => {
      const next = !prev;
      setDragOffset({ x: 0, y: 0 });
      window.electronAPI?.toggleWidgetMode?.(next);
      return next;
    });
  };

  const toggleAlwaysOnTop = () => {
    setAlwaysOnTop((prev) => {
      const next = !prev;
      window.electronAPI?.setAlwaysOnTop?.(next);
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!widgetMode) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: dragOffset.x,
      originY: dragOffset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    setDragOffset({
      x: dragStartRef.current.originX + dx,
      y: dragStartRef.current.originY + dy,
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const scrollToSection = (id: string) => {
    if (widgetMode) setWidgetMode(false);
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  return (
    <div
      className="relative min-h-screen w-full text-slate-100 overflow-x-hidden transition-colors duration-700 flex flex-col"
      style={{ backgroundColor: theme.canvasBg }}
    >
      {/* Soothing Time-of-Day Breathing Ambient Gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-40 -left-32 w-[560px] h-[560px] rounded-full blur-[110px] animate-ambient-breathe transition-colors duration-700"
          style={{ backgroundColor: theme.orbPrimary }}
        />
        <div
          className="absolute -bottom-44 -right-28 w-[520px] h-[520px] rounded-full blur-[110px] animate-ambient-drift transition-colors duration-700"
          style={{ backgroundColor: theme.orbSecondary }}
        />
        {widgetMode && (
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 25%, rgba(255,255,255,0.06) 0, transparent 45%), radial-gradient(circle at 80% 75%, rgba(255,255,255,0.05) 0, transparent 45%)',
            }}
          />
        )}
      </div>

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      {!widgetMode && (
        <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-white/[0.08]">
          <a
            href="#clock-section"
            className="font-display text-xl font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            Meridian
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm text-slate-400"
            aria-label="Primary"
          >
            <button
              type="button"
              onClick={() => scrollToSection('clock-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Orbital Clock
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('focus-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Focus Timer
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('zones-section')}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              World Zones
            </button>
            <button
              type="button"
              onClick={() => setKitOpen(true)}
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Desktop Code
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleWidgetMode}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-50 text-slate-950 text-xs font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              Widget Mode
            </button>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-8 flex items-center justify-center">
        {widgetMode ? (
          /* Simulated Always-on-Top Borderless Glassmorphic Desktop Widget */
          <div className="w-full flex flex-col items-center justify-center gap-6">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)`,
                backgroundColor: `rgba(12, 16, 26, ${glassOpacity / 100})`,
              }}
              className="w-full max-w-[380px] rounded-3xl border border-white/20 backdrop-blur-2xl shadow-2xl p-6 cursor-grab active:cursor-grabbing select-none transition-shadow"
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="font-display text-sm font-medium text-slate-200 whitespace-nowrap">
                  Meridian · {theme.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleAlwaysOnTop}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      alwaysOnTop
                        ? 'bg-white/18 text-slate-50'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/10'
                    }`}
                    title="Toggle Always on Top"
                  >
                    {alwaysOnTop ? (
                      <Pin className="w-3 h-3" />
                    ) : (
                      <PinOff className="w-3 h-3" />
                    )}
                    {alwaysOnTop ? 'Pinned' : 'Unpinned'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleWidgetMode}
                    className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Expand
                  </button>
                </div>
              </div>

              <OrbitalClock
                activePhase={activePhase}
                phaseSetting={phaseSetting}
                onPhaseSettingChange={setPhaseSetting}
                use24Hour={use24Hour}
                onToggle24Hour={handleToggle24Hour}
                showSeconds={showSeconds}
                onToggleSeconds={handleToggleSeconds}
                compact
              />
            </div>

            {/* Widget Transparency & Window Controls */}
            <div className="flex flex-wrap items-center justify-center gap-4 px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300">
              <span>Drag widget to reposition</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <span className="text-slate-400">Glass Opacity</span>
                <input
                  type="range"
                  min={30}
                  max={90}
                  value={glassOpacity}
                  onChange={(e) => setGlassOpacity(Number(e.target.value))}
                  className="w-24 accent-slate-100 cursor-pointer"
                />
                <span className="font-mono-tabular w-8 text-right">{glassOpacity}%</span>
              </label>
            </div>
          </div>
        ) : (
          /* Standard Desktop Application Layout */
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <section
              id="clock-section"
              className="lg:col-span-7 flex flex-col items-center justify-center"
            >
              <div className="mb-4 text-center">
                <p className="text-xs text-slate-400 tracking-wide">
                  {theme.label} Atmosphere · {theme.windowLabel}
                </p>
              </div>

              <OrbitalClock
                activePhase={activePhase}
                phaseSetting={phaseSetting}
                onPhaseSettingChange={setPhaseSetting}
                use24Hour={use24Hour}
                onToggle24Hour={handleToggle24Hour}
                showSeconds={showSeconds}
                onToggleSeconds={handleToggleSeconds}
              />
            </section>

            <aside className="lg:col-span-5 flex flex-col gap-6">
              <PomodoroTimer activePhase={activePhase} />
              <WorldClocks use24Hour={use24Hour} />
            </aside>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      {!widgetMode && (
        <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] text-xs text-slate-500">
          <span>Meridian Orbital Desktop Clock</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setKitOpen(true)}
              className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              View Electron Source &amp; Build Commands
            </button>
          </div>
        </footer>
      )}

      <ElectronPackageModal open={kitOpen} onClose={() => setKitOpen(false)} />
    </div>
  );
}
