import { useEffect, useState } from 'react';
import { DayPhase, PHASE_THEMES, PhaseSetting } from '../types/clock';

interface OrbitalClockProps {
  activePhase: DayPhase;
  phaseSetting: PhaseSetting;
  onPhaseSettingChange: (phase: PhaseSetting) => void;
  use24Hour: boolean;
  onToggle24Hour: () => void;
  showSeconds: boolean;
  onToggleSeconds: () => void;
  compact?: boolean;
}

const R_DAY = 144;
const R_HOUR = 122;
const R_MINUTE = 100;

const C_DAY = 2 * Math.PI * R_DAY;
const C_HOUR = 2 * Math.PI * R_HOUR;
const C_MINUTE = 2 * Math.PI * R_MINUTE;

export function OrbitalClock({
  activePhase,
  phaseSetting,
  onPhaseSettingChange,
  use24Hour,
  onToggle24Hour,
  showSeconds,
  onToggleSeconds,
  compact = false,
}: OrbitalClockProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 50);
    return () => window.clearInterval(id);
  }, []);

  const theme = PHASE_THEMES[activePhase];
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ms = now.getMilliseconds();

  const secFraction = (seconds + ms / 1000) / 60;
  const hourFraction = (minutes * 60 + seconds + ms / 1000) / 3600;
  const dayFraction = (hours * 3600 + minutes * 60 + seconds + ms / 1000) / 86400;

  const displayHour = use24Hour ? hours : hours % 12 || 12;
  const hourStr = String(displayHour).padStart(2, '0');
  const minStr = String(minutes).padStart(2, '0');
  const secStr = String(seconds).padStart(2, '0');
  const meridiem = use24Hour ? '' : hours >= 12 ? 'PM' : 'AM';

  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const sizeClass = compact ? 'w-60 h-60' : 'w-[300px] h-[300px] sm:w-[340px] sm:h-[340px]';

  return (
    <div className="flex flex-col items-center justify-center gap-6">
      <div className={`relative grid place-items-center ${sizeClass}`}>
        <svg
          className="w-full h-full -rotate-90"
          viewBox="0 0 320 320"
          aria-label="Orbital day, hour, and minute progress rings"
        >
          {/* Subtle 12-hour dial ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = 160 + Math.cos(angle) * 155;
            const y1 = 160 + Math.sin(angle) * 155;
            const x2 = 160 + Math.cos(angle) * 158;
            const y2 = 160 + Math.sin(angle) * 158;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}

          {/* Day Ring */}
          <circle
            cx="160"
            cy="160"
            r={R_DAY}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="7"
          />
          <circle
            cx="160"
            cy="160"
            r={R_DAY}
            fill="none"
            stroke={theme.ringDay}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${C_DAY} ${C_DAY}`}
            strokeDashoffset={C_DAY * (1 - dayFraction)}
            style={{
              filter: `drop-shadow(0 0 8px ${theme.glowColor})`,
              transition: 'stroke 0.6s ease',
            }}
          />

          {/* Hour Ring */}
          <circle
            cx="160"
            cy="160"
            r={R_HOUR}
            fill="none"
            stroke="rgba(255, 255, 255, 0.07)"
            strokeWidth="7"
          />
          <circle
            cx="160"
            cy="160"
            r={R_HOUR}
            fill="none"
            stroke={theme.ringHour}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${C_HOUR} ${C_HOUR}`}
            strokeDashoffset={C_HOUR * (1 - hourFraction)}
            style={{ transition: 'stroke 0.6s ease' }}
          />

          {/* Minute Ring */}
          <circle
            cx="160"
            cy="160"
            r={R_MINUTE}
            fill="none"
            stroke="rgba(255, 255, 255, 0.06)"
            strokeWidth="7"
          />
          <circle
            cx="160"
            cy="160"
            r={R_MINUTE}
            fill="none"
            stroke={theme.ringMinute}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${C_MINUTE} ${C_MINUTE}`}
            strokeDashoffset={C_MINUTE * (1 - secFraction)}
            style={{ transition: 'stroke 0.6s ease' }}
          />
        </svg>

        {/* Center Luminous Digital Clock */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <div className="flex items-baseline justify-center gap-1.5">
            <span
              className={`font-display font-medium tracking-tight text-slate-50 font-mono-tabular ${
                compact ? 'text-4xl' : 'text-5xl sm:text-6xl'
              }`}
              style={{ textShadow: `0 0 28px ${theme.glowColor}` }}
            >
              {hourStr}:{minStr}
            </span>
            {showSeconds && (
              <span className="font-mono-tabular text-sm sm:text-base text-slate-400">
                {secStr}
              </span>
            )}
            {!use24Hour && (
              <span className="font-mono-tabular text-xs font-medium text-slate-400 ml-0.5">
                {meridiem}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-400 tracking-wide">
            {dateLabel}
          </p>
        </div>
      </div>

      {/* Ring Progress Percentages */}
      <div className="flex items-center gap-5 px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-0.5 rounded-full"
            style={{ backgroundColor: theme.ringDay }}
            aria-hidden="true"
          />
          <span className="text-xs text-slate-400">Day</span>
          <span className="font-mono-tabular text-xs font-medium text-slate-100">
            {(dayFraction * 100).toFixed(1)}%
          </span>
        </div>

        <span className="w-px h-3.5 bg-white/10" aria-hidden="true" />

        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-0.5 rounded-full"
            style={{ backgroundColor: theme.ringHour }}
            aria-hidden="true"
          />
          <span className="text-xs text-slate-400">Hour</span>
          <span className="font-mono-tabular text-xs font-medium text-slate-100">
            {(hourFraction * 100).toFixed(1)}%
          </span>
        </div>

        <span className="w-px h-3.5 bg-white/10" aria-hidden="true" />

        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-0.5 rounded-full"
            style={{ backgroundColor: theme.ringMinute }}
            aria-hidden="true"
          />
          <span className="text-xs text-slate-400">Min</span>
          <span className="font-mono-tabular text-xs font-medium text-slate-100">
            {(secFraction * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Clock Format & Time-of-Day Ambient Selector */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-white/[0.04] border border-white/10">
            <button
              type="button"
              onClick={onToggle24Hour}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {use24Hour ? '24-Hour' : '12-Hour'}
            </button>
            <button
              type="button"
              onClick={onToggleSeconds}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showSeconds
                  ? 'bg-white/12 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Seconds
            </button>
          </div>

          <div
            className="flex items-center p-1 rounded-lg bg-white/[0.04] border border-white/10"
            role="group"
            aria-label="Time of day ambient gradient"
          >
            {(['auto', 'morning', 'afternoon', 'evening', 'night'] as PhaseSetting[]).map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPhaseSettingChange(item)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    phaseSetting === item
                      ? 'bg-white/15 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
