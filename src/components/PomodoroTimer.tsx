import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { DayPhase, PHASE_THEMES, PomodoroMode } from '../types/clock';

interface PomodoroTimerProps {
  activePhase: DayPhase;
}

const DURATIONS: Record<PomodoroMode, { label: string; seconds: number }> = {
  focus: { label: 'Focus', seconds: 25 * 60 },
  short: { label: 'Short Break', seconds: 5 * 60 },
  long: { label: 'Long Break', seconds: 15 * 60 },
};

function playCompletionTone() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [528, 660].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.16 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 1.15);
    });
  } catch {
    // Ignore when Web Audio is restricted
  }
}

export function PomodoroTimer({ activePhase }: PomodoroTimerProps) {
  const [mode, setMode] = useState<PomodoroMode>('focus');
  const [remaining, setRemaining] = useState<number>(DURATIONS.focus.seconds);
  const [running, setRunning] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [sessions, setSessions] = useState<number>(() => {
    const saved = localStorage.getItem('meridian_sessions');
    return saved ? Number(saved) || 0 : 0;
  });

  const intervalRef = useRef<number | null>(null);
  const theme = PHASE_THEMES[activePhase];
  const totalSeconds = DURATIONS[mode].seconds;
  const progress = Math.max(0, Math.min(1, 1 - remaining / totalSeconds));

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (soundEnabled) {
            playCompletionTone();
          }
          if (mode === 'focus') {
            setSessions((count) => {
              const next = count + 1;
              localStorage.setItem('meridian_sessions', String(next));
              return next;
            });
            setMode('short');
            return DURATIONS.short.seconds;
          }
          setMode('focus');
          return DURATIONS.focus.seconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
      }
    };
  }, [running, mode, soundEnabled]);

  const selectMode = (nextMode: PomodoroMode) => {
    setRunning(false);
    setMode(nextMode);
    setRemaining(DURATIONS[nextMode].seconds);
  };

  const resetTimer = () => {
    setRunning(false);
    setRemaining(DURATIONS[mode].seconds);
  };

  const skipTimer = () => {
    setRunning(false);
    const nextMode: PomodoroMode = mode === 'focus' ? 'short' : 'focus';
    setMode(nextMode);
    setRemaining(DURATIONS[nextMode].seconds);
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <section
      id="focus-section"
      className="rounded-2xl bg-white/[0.04] border border-white/10 p-6"
      aria-label="Pomodoro focus timer"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-base font-medium text-slate-100">
            Focus Session
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
            {sessions} {sessions === 1 ? 'session' : 'sessions'} completed today
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] transition-colors cursor-pointer"
          aria-label={soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
          title={soundEnabled ? 'Chime enabled' : 'Chime muted'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Mode Selector */}
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]"
        role="tablist"
      >
        {(Object.keys(DURATIONS) as PomodoroMode[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => selectMode(key)}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === key
                ? 'bg-white/14 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {DURATIONS[key].label}
          </button>
        ))}
      </div>

      {/* Countdown Readout */}
      <div className="my-6 text-center">
        <div
          className="font-mono-tabular text-5xl font-medium tracking-tight text-slate-50"
          style={{ textShadow: running ? `0 0 24px ${theme.glowColor}` : 'none' }}
        >
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>

        <div className="mt-4 h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress * 100}%`,
              backgroundColor: theme.ringDay,
            }}
          />
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 text-slate-950 text-sm font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {running ? (
            <>
              <Pause className="w-4 h-4" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Start
            </>
          )}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          className="px-3.5 py-2.5 rounded-xl border border-white/12 text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          aria-label="Reset timer"
          title="Reset timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={skipTimer}
          className="px-3.5 py-2.5 rounded-xl border border-white/12 text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          aria-label="Skip to next phase"
          title="Skip to next phase"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
