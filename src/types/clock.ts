export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';
export type PhaseSetting = 'auto' | DayPhase;
export type PomodoroMode = 'focus' | 'short' | 'long';

export interface TimezoneOption {
  id: string;
  city: string;
  region: string;
}

export interface PhaseTheme {
  id: DayPhase;
  label: string;
  windowLabel: string;
  canvasBg: string;
  orbPrimary: string;
  orbSecondary: string;
  ringDay: string;
  ringHour: string;
  ringMinute: string;
  glowColor: string;
}

export const PHASE_THEMES: Record<DayPhase, PhaseTheme> = {
  morning: {
    id: 'morning',
    label: 'Morning',
    windowLabel: '05:00 – 11:59',
    canvasBg: '#11131C',
    orbPrimary: 'rgba(245, 158, 11, 0.24)',
    orbSecondary: 'rgba(56, 189, 248, 0.16)',
    ringDay: '#F59E0B',
    ringHour: '#FB7185',
    ringMinute: '#38BDF8',
    glowColor: 'rgba(245, 158, 11, 0.28)',
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    windowLabel: '12:00 – 16:59',
    canvasBg: '#0C1520',
    orbPrimary: 'rgba(14, 165, 233, 0.24)',
    orbSecondary: 'rgba(45, 212, 191, 0.18)',
    ringDay: '#0EA5E9',
    ringHour: '#2DD4BF',
    ringMinute: '#A7F3D0',
    glowColor: 'rgba(14, 165, 233, 0.28)',
  },
  evening: {
    id: 'evening',
    label: 'Evening',
    windowLabel: '17:00 – 20:59',
    canvasBg: '#15101C',
    orbPrimary: 'rgba(244, 114, 182, 0.24)',
    orbSecondary: 'rgba(251, 146, 60, 0.16)',
    ringDay: '#F472B6',
    ringHour: '#FB923C',
    ringMinute: '#C084FC',
    glowColor: 'rgba(244, 114, 182, 0.26)',
  },
  night: {
    id: 'night',
    label: 'Night',
    windowLabel: '21:00 – 04:59',
    canvasBg: '#090D16',
    orbPrimary: 'rgba(56, 189, 248, 0.2)',
    orbSecondary: 'rgba(129, 140, 248, 0.18)',
    ringDay: '#38BDF8',
    ringHour: '#818CF8',
    ringMinute: '#34D399',
    glowColor: 'rgba(56, 189, 248, 0.26)',
  },
};

export const WORLD_TIMEZONES: TimezoneOption[] = [
  { id: 'America/New_York', city: 'New York', region: 'Americas' },
  { id: 'America/Los_Angeles', city: 'San Francisco', region: 'Americas' },
  { id: 'America/Chicago', city: 'Chicago', region: 'Americas' },
  { id: 'America/Toronto', city: 'Toronto', region: 'Americas' },
  { id: 'America/Sao_Paulo', city: 'São Paulo', region: 'Americas' },
  { id: 'Europe/London', city: 'London', region: 'Europe' },
  { id: 'Europe/Paris', city: 'Paris', region: 'Europe' },
  { id: 'Europe/Berlin', city: 'Berlin', region: 'Europe' },
  { id: 'Europe/Zurich', city: 'Zurich', region: 'Europe' },
  { id: 'Europe/Stockholm', city: 'Stockholm', region: 'Europe' },
  { id: 'Asia/Dubai', city: 'Dubai', region: 'Middle East' },
  { id: 'Asia/Kolkata', city: 'Mumbai', region: 'Asia' },
  { id: 'Asia/Singapore', city: 'Singapore', region: 'Asia' },
  { id: 'Asia/Tokyo', city: 'Tokyo', region: 'Asia' },
  { id: 'Asia/Seoul', city: 'Seoul', region: 'Asia' },
  { id: 'Asia/Shanghai', city: 'Shanghai', region: 'Asia' },
  { id: 'Australia/Sydney', city: 'Sydney', region: 'Oceania' },
  { id: 'Pacific/Auckland', city: 'Auckland', region: 'Oceania' },
];

export function resolveDayPhase(hour: number): DayPhase {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}
