const AVAILABLE_ZONES = [
  { id: 'America/New_York', city: 'New York' },
  { id: 'Europe/London', city: 'London' },
  { id: 'Asia/Tokyo', city: 'Tokyo' },
  { id: 'America/Los_Angeles', city: 'San Francisco' },
  { id: 'Europe/Paris', city: 'Paris' },
  { id: 'Asia/Singapore', city: 'Singapore' },
  { id: 'Australia/Sydney', city: 'Sydney' },
  { id: 'Asia/Dubai', city: 'Dubai' },
];

const POMO_MODES = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

let use24Hour = localStorage.getItem('meridian_24h') !== 'false';
let selectedZones = JSON.parse(
  localStorage.getItem('meridian_zones') ||
    '["America/New_York","Europe/London","Asia/Tokyo"]'
);

let pomoMode = 'focus';
let pomoRemaining = POMO_MODES.focus;
let pomoRunning = false;
let pomoInterval = null;
let sessionsCompleted = Number(localStorage.getItem('meridian_sessions') || '0');

const ringDay = document.getElementById('ring-day');
const ringHour = document.getElementById('ring-hour');
const ringMinute = document.getElementById('ring-minute');

const clockHm = document.getElementById('clock-hm');
const clockSec = document.getElementById('clock-sec');
const clockDate = document.getElementById('clock-date');
const phaseLabel = document.getElementById('phase-label');

const pctDay = document.getElementById('pct-day');
const pctHour = document.getElementById('pct-hour');
const pctMinute = document.getElementById('pct-minute');

const btnFormat = document.getElementById('btn-format');
const btnPin = document.getElementById('btn-pin');
const btnWidget = document.getElementById('btn-widget');
const btnMin = document.getElementById('btn-min');
const btnClose = document.getElementById('btn-close');

const pomoDisplay = document.getElementById('pomo-display');
const pomoToggle = document.getElementById('pomo-toggle');
const pomoReset = document.getElementById('pomo-reset');
const sessionCount = document.getElementById('session-count');
const zonesList = document.getElementById('zones-list');
const zonesDialog = document.getElementById('zones-dialog');
const zonesPicker = document.getElementById('zones-picker');
const btnEditZones = document.getElementById('btn-edit-zones');

function configureRing(circle, radius) {
  const circumference = 2 * Math.PI * radius;
  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  return circumference;
}

const CIRC_DAY = configureRing(ringDay, 144);
const CIRC_HOUR = configureRing(ringHour, 122);
const CIRC_MINUTE = configureRing(ringMinute, 100);

function setRingProgress(circle, circumference, fraction) {
  const clamped = Math.max(0, Math.min(1, fraction));
  circle.style.strokeDashoffset = `${circumference * (1 - clamped)}`;
}

function getDayPhase(hour) {
  if (hour >= 5 && hour < 12) return { id: 'morning', label: 'Morning · Ambient' };
  if (hour >= 12 && hour < 17) return { id: 'afternoon', label: 'Afternoon · Ambient' };
  if (hour >= 17 && hour < 21) return { id: 'evening', label: 'Evening · Ambient' };
  return { id: 'night', label: 'Night · Ambient' };
}

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.2);
  } catch {
    // Audio playback may require user gesture in some environments
  }
}

function updateClock() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ms = now.getMilliseconds();

  const secFraction = (seconds + ms / 1000) / 60;
  const hourFraction = (minutes * 60 + seconds + ms / 1000) / 3600;
  const dayFraction = (hours * 3600 + minutes * 60 + seconds + ms / 1000) / 86400;

  setRingProgress(ringDay, CIRC_DAY, dayFraction);
  setRingProgress(ringHour, CIRC_HOUR, hourFraction);
  setRingProgress(ringMinute, CIRC_MINUTE, secFraction);

  pctDay.textContent = `${(dayFraction * 100).toFixed(1)}%`;
  pctHour.textContent = `${(hourFraction * 100).toFixed(1)}%`;
  pctMinute.textContent = `${(secFraction * 100).toFixed(0)}%`;

  const displayHour = use24Hour ? hours : hours % 12 || 12;
  clockHm.textContent = `${String(displayHour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  clockSec.textContent = `${String(seconds).padStart(2, '0')}${use24Hour ? '' : hours >= 12 ? ' PM' : ' AM'}`;

  clockDate.textContent = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const phase = getDayPhase(hours);
  if (document.body.dataset.phase !== phase.id) {
    document.body.dataset.phase = phase.id;
    phaseLabel.textContent = phase.label;
  }
}

function renderWorldClocks() {
  const now = new Date();
  zonesList.innerHTML = '';

  selectedZones.forEach((zoneId) => {
    const meta = AVAILABLE_ZONES.find((z) => z.id === zoneId) || { id: zoneId, city: zoneId };
    const timeText = now.toLocaleTimeString(undefined, {
      timeZone: meta.id,
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24Hour,
    });
    const dayText = now.toLocaleDateString(undefined, {
      timeZone: meta.id,
      weekday: 'short',
    });

    const row = document.createElement('div');
    row.className = 'zone-row';
    row.innerHTML = `
      <div>
        <div class="zone-city">${meta.city}</div>
        <div class="zone-offset">${dayText}</div>
      </div>
      <div class="zone-time">${timeText}</div>
    `;
    zonesList.appendChild(row);
  });
}

function renderPomodoro() {
  const mins = Math.floor(pomoRemaining / 60);
  const secs = pomoRemaining % 60;
  pomoDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  pomoToggle.textContent = pomoRunning ? 'Pause' : 'Start';
  sessionCount.textContent = `${sessionsCompleted} ${sessionsCompleted === 1 ? 'session' : 'sessions'}`;
}

function togglePomodoro() {
  if (pomoRunning) {
    clearInterval(pomoInterval);
    pomoRunning = false;
  } else {
    pomoRunning = true;
    pomoInterval = setInterval(() => {
      if (pomoRemaining > 0) {
        pomoRemaining -= 1;
        renderPomodoro();
      } else {
        clearInterval(pomoInterval);
        pomoRunning = false;
        if (pomoMode === 'focus') {
          sessionsCompleted += 1;
          localStorage.setItem('meridian_sessions', String(sessionsCompleted));
        }
        playChime();
        pomoRemaining = POMO_MODES[pomoMode];
        renderPomodoro();
      }
    }, 1000);
  }
  renderPomodoro();
}

document.querySelectorAll('.mode-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.mode-tab').forEach((el) => el.classList.remove('active'));
    tab.classList.add('active');
    clearInterval(pomoInterval);
    pomoRunning = false;
    pomoMode = tab.dataset.mode;
    pomoRemaining = POMO_MODES[pomoMode];
    renderPomodoro();
  });
});

pomoToggle.addEventListener('click', togglePomodoro);
pomoReset.addEventListener('click', () => {
  clearInterval(pomoInterval);
  pomoRunning = false;
  pomoRemaining = POMO_MODES[pomoMode];
  renderPomodoro();
});

btnFormat.textContent = use24Hour ? '24H' : '12H';
btnFormat.addEventListener('click', () => {
  use24Hour = !use24Hour;
  localStorage.setItem('meridian_24h', String(use24Hour));
  btnFormat.textContent = use24Hour ? '24H' : '12H';
  updateClock();
  renderWorldClocks();
});

let isPinned = false;
let isWidget = false;

btnPin.addEventListener('click', () => {
  isPinned = !isPinned;
  btnPin.classList.toggle('active', isPinned);
  window.electronAPI?.setAlwaysOnTop(isPinned);
});

btnWidget.addEventListener('click', () => {
  isWidget = !isWidget;
  document.body.classList.toggle('widget-mode', isWidget);
  btnWidget.classList.toggle('active', isWidget);
  window.electronAPI?.toggleWidgetMode(isWidget);
});

btnMin.addEventListener('click', () => window.electronAPI?.minimizeWindow());
btnClose.addEventListener('click', () => window.electronAPI?.closeWindow());

window.electronAPI?.onWindowStateUpdated((state) => {
  isPinned = state.alwaysOnTop;
  isWidget = state.widgetMode;
  btnPin.classList.toggle('active', isPinned);
  btnWidget.classList.toggle('active', isWidget);
  document.body.classList.toggle('widget-mode', isWidget);
});

btnEditZones.addEventListener('click', () => {
  zonesPicker.innerHTML = '';
  AVAILABLE_ZONES.forEach((zone) => {
    const label = document.createElement('label');
    label.className = 'picker-item';
    const checked = selectedZones.includes(zone.id);
    label.innerHTML = `<span>${zone.city}</span><input type="checkbox" ${checked ? 'checked' : ''} />`;
    const checkbox = label.querySelector('input');
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        if (selectedZones.length >= 3) {
          checkbox.checked = false;
          return;
        }
        selectedZones.push(zone.id);
      } else if (selectedZones.length > 1) {
        selectedZones = selectedZones.filter((id) => id !== zone.id);
      } else {
        checkbox.checked = true;
        return;
      }
      localStorage.setItem('meridian_zones', JSON.stringify(selectedZones));
      renderWorldClocks();
    });
    zonesPicker.appendChild(label);
  });
  zonesDialog.showModal();
});

renderPomodoro();
renderWorldClocks();
setInterval(updateClock, 50);
setInterval(renderWorldClocks, 15000);
updateClock();
