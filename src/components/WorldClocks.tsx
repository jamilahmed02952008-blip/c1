import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { WORLD_TIMEZONES } from '../types/clock';

interface WorldClocksProps {
  use24Hour: boolean;
}

const DEFAULT_ZONES = ['America/New_York', 'Europe/London', 'Asia/Tokyo'];

function getOffsetDiffLabel(targetZone: string, referenceDate: Date): string {
  try {
    const localFmt = new Intl.DateTimeFormat('en-US', {
      timeZoneName: 'shortOffset',
    });
    const targetFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: targetZone,
      timeZoneName: 'shortOffset',
    });

    const parseOffsetMinutes = (parts: Intl.DateTimeFormatPart[]) => {
      const tz = parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT';
      const match = tz.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
      if (!match) return 0;
      const sign = match[1] === '-' ? -1 : 1;
      const hrs = Number(match[2]);
      const mins = Number(match[3] || '0');
      return sign * (hrs * 60 + mins);
    };

    const localMin = parseOffsetMinutes(localFmt.formatToParts(referenceDate));
    const targetMin = parseOffsetMinutes(targetFmt.formatToParts(referenceDate));
    const diffHours = (targetMin - localMin) / 60;

    if (diffHours === 0) return 'Local';
    const sign = diffHours > 0 ? '+' : '';
    const formatted = Number.isInteger(diffHours)
      ? `${sign}${diffHours}h`
      : `${sign}${diffHours.toFixed(1)}h`;
    return formatted;
  } catch {
    return '';
  }
}

export function WorldClocks({ use24Hour }: WorldClocksProps) {
  const [selectedZones, setSelectedZones] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('meridian_world_zones');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_ZONES;
  });

  const [now, setNow] = useState<Date>(() => new Date());
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const persistZones = (next: string[]) => {
    setSelectedZones(next);
    localStorage.setItem('meridian_world_zones', JSON.stringify(next));
  };

  const toggleZone = (zoneId: string) => {
    if (selectedZones.includes(zoneId)) {
      if (selectedZones.length <= 1) return;
      persistZones(selectedZones.filter((id) => id !== zoneId));
    } else {
      if (selectedZones.length >= 4) return;
      persistZones([...selectedZones, zoneId]);
    }
  };

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WORLD_TIMEZONES;
    return WORLD_TIMEZONES.filter(
      (z) =>
        z.city.toLowerCase().includes(q) ||
        z.region.toLowerCase().includes(q) ||
        z.id.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <section
      id="zones-section"
      className="rounded-2xl bg-white/[0.04] border border-white/10 p-6"
      aria-label="Multi-timezone world clocks"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-base font-medium text-slate-100">
            World Clocks
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {selectedZones.length} of 4 zones active
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {editing ? (
            <>
              <X className="w-3.5 h-3.5" />
              Done
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              Customize
            </>
          )}
        </button>
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter cities or regions..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-white/[0.05] border border-white/10 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
            {filteredOptions.map((zone) => {
              const active = selectedZones.includes(zone.id);
              const disabled = !active && selectedZones.length >= 4;
              return (
                <button
                  key={zone.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleZone(zone.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/12 text-slate-50'
                      : disabled
                      ? 'opacity-40 cursor-not-allowed text-slate-500'
                      : 'text-slate-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <div>
                    <span className="font-medium">{zone.city}</span>
                    <span className="text-slate-500 ml-2">{zone.region}</span>
                  </div>
                  {active && <Check className="w-3.5 h-3.5 text-slate-200" />}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.07]">
          {selectedZones.map((zoneId) => {
            const meta = WORLD_TIMEZONES.find((z) => z.id === zoneId) || {
              id: zoneId,
              city: zoneId.split('/').pop()?.replace('_', ' ') || zoneId,
              region: '',
            };
            const timeStr = now.toLocaleTimeString(undefined, {
              timeZone: meta.id,
              hour: '2-digit',
              minute: '2-digit',
              hour12: !use24Hour,
            });
            const dayStr = now.toLocaleDateString(undefined, {
              timeZone: meta.id,
              weekday: 'short',
            });
            const diffStr = getOffsetDiffLabel(meta.id, now);

            return (
              <div
                key={meta.id}
                className="flex items-center justify-between py-3 first:pt-1 last:pb-1"
              >
                <div>
                  <div className="text-sm font-medium text-slate-100">
                    {meta.city}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {dayStr}
                    {diffStr ? ` · ${diffStr}` : ''}
                  </div>
                </div>
                <div className="font-mono-tabular text-base font-medium text-slate-100">
                  {timeStr}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
