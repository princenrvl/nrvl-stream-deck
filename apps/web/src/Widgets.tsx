// Widget column beside the keys. Card designs follow EmberDeck's dashboard (clock, weather, load, volume);
// the data comes from this hub: the computer's status reports and the iPad's own clock. Weather is the only part
// that reaches the internet, straight from the iPad to Open-Meteo.
import { useEffect, useRef, useState } from 'react';
import type { Action, DeviceInfo } from '@nrvl/shared';
import { execute } from './conn.ts';

type Props = { mac?: DeviceInfo; notify: (error: string) => void };

export function WidgetColumn({ mac, notify }: Props) {
  async function run(type: Action['type'], params: Record<string, unknown> = {}) {
    if (!mac) return notify('No computer is paired');
    const r = await execute(mac.id, { type, params });
    if (!r.ok) notify(r.error ?? 'Failed');
  }
  return (
    <aside className="widgets">
      <ClockCard />
      <WeatherCard />
      <LoadCard mac={mac} />
      <MacCard mac={mac} run={run} />
    </aside>
  );
}

function useNow(everyMs: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

function ClockCard() {
  const now = useNow(5000);
  const parts = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).formatToParts(now);
  const time = parts.filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim();
  const period = parts.find((p) => p.type === 'dayPeriod')?.value;
  return (
    <section className="card clock" aria-label="Clock">
      <div className="time">{time}{period && <small>{period}</small>}</div>
      <div className="date">{now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
    </section>
  );
}

// ---------- weather (Open-Meteo, no key) ----------
export type Place = { name: string; lat: number; lon: number };
const PLACE_KEY = 'nrvl.weather';
export function loadPlace(): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(PLACE_KEY) ?? 'null');
    return p && typeof p.lat === 'number' && typeof p.lon === 'number' && typeof p.name === 'string' ? p : null;
  } catch {
    return null;
  }
}
export function savePlace(p: Place | null) {
  try {
    if (p) localStorage.setItem(PLACE_KEY, JSON.stringify(p));
    else localStorage.removeItem(PLACE_KEY);
  } catch { /* private mode: the place simply isn't remembered */ }
  window.dispatchEvent(new Event('nrvl-place'));
}

/** WMO weather code -> emoji and words (https://open-meteo.com/en/docs, "WMO Weather interpretation codes"). */
export function describeWeather(code: number, day = true): [string, string] {
  if (code === 0) return [day ? '☀️' : '🌙', 'Clear'];
  if (code === 1) return [day ? '🌤️' : '🌙', 'Mainly clear'];
  if (code === 2) return ['⛅', 'Partly cloudy'];
  if (code === 3) return ['☁️', 'Overcast'];
  if (code === 45 || code === 48) return ['🌫️', 'Fog'];
  if (code >= 51 && code <= 57) return ['🌦️', 'Drizzle'];
  if (code >= 61 && code <= 67) return ['🌧️', 'Rain'];
  if (code >= 71 && code <= 77) return ['🌨️', 'Snow'];
  if (code >= 80 && code <= 82) return ['🌦️', 'Showers'];
  if (code === 85 || code === 86) return ['🌨️', 'Snow showers'];
  if (code >= 95) return ['⛈️', 'Thunderstorm'];
  return ['🌡️', 'Weather'];
}

type Forecast = { temp: number; code: number; day: boolean; hours: { time: string; temp: number; code: number }[] };

export async function searchPlaces(query: string): Promise<Place[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Search failed');
  const body = (await res.json()) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] };
  return (body.results ?? []).map((r) => ({ name: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}

async function fetchForecast(p: Place): Promise<Forecast> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code&forecast_hours=5&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather unavailable');
  const b = await res.json();
  return {
    temp: b.current.temperature_2m, code: b.current.weather_code, day: b.current.is_day === 1,
    hours: (b.hourly.time as string[]).slice(1, 5).map((time, i) => ({ time: time.slice(11, 16), temp: b.hourly.temperature_2m[i + 1], code: b.hourly.weather_code[i + 1] })),
  };
}

function WeatherCard() {
  const [place, setPlace] = useState(loadPlace);
  const [data, setData] = useState<Forecast | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const onChange = () => setPlace(loadPlace());
    window.addEventListener('nrvl-place', onChange);
    return () => window.removeEventListener('nrvl-place', onChange);
  }, []);
  useEffect(() => {
    if (!place) return setData(null);
    let live = true;
    const load = () => fetchForecast(place).then((d) => live && (setData(d), setFailed(false)), () => live && setFailed(true));
    load();
    const t = setInterval(load, 15 * 60_000);
    return () => { live = false; clearInterval(t); };
  }, [place]);

  if (!place) return <section className="card weather empty-card"><h3>Weather</h3><p>Choose a place in Settings ⚙︎</p></section>;
  if (!data) return <section className="card weather empty-card"><h3>Weather</h3><p>{failed ? 'Weather unavailable (no internet?)' : 'Loading…'}</p></section>;
  const [icon, words] = describeWeather(data.code, data.day);
  return (
    <section className="card weather" aria-label="Weather">
      <div className="now">
        <span className="wicon">{icon}</span>
        <div><div className="temp">{Math.round(data.temp)}°</div><small>{place.name.split(',')[0]} · {words}{failed ? ' · offline' : ''}</small></div>
      </div>
      <div className="hours">
        {data.hours.map((h) => <div key={h.time}><small>{h.time}</small><span>{describeWeather(h.code)[0]}</span><b>{Math.round(h.temp)}°</b></div>)}
      </div>
    </section>
  );
}

// ---------- processor, graphics and memory ----------
function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return <svg className="spark" viewBox="0 0 100 30" aria-hidden="true" />;
  const step = 100 / (values.length - 1);
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(30 - (v / 100) * 28).toFixed(1)}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,30 ${pts} 100,30`} className="area" />
      <polyline points={pts} className="line" />
    </svg>
  );
}

const GB = 1024 ** 3;
function LoadCard({ mac }: { mac?: DeviceInfo }) {
  const s = mac?.online ? mac.status : null;
  const mem = s?.memUsed != null && s.memTotal ? (s.memUsed / s.memTotal) * 100 : null;
  const history = useRef<{ cpu: number[]; gpu: number[]; mem: number[] }>({ cpu: [], gpu: [], mem: [] });
  const [, redraw] = useState(0);
  useEffect(() => {
    if (s?.cpu == null || mem == null) return;
    const h = history.current;
    h.cpu = [...h.cpu, s.cpu].slice(-40);
    if (s.gpu != null) h.gpu = [...h.gpu, s.gpu].slice(-40);
    h.mem = [...h.mem, mem].slice(-40);
    redraw((n) => n + 1);
  }, [s?.cpu, s?.gpu, mem]);
  if (!s || s.cpu == null && mem == null) {
    return <section className="card load empty-card"><h3>Load</h3><p>{mac ? (mac.online ? 'Update the computer’s agent to see load' : `${mac.name} is offline`) : 'No computer paired'}</p></section>;
  }
  return (
    <section className="card load" aria-label="Processor, graphics and memory">
      <div>
        <h3>Processor</h3>
        <div className="big">{s.cpu ?? '–'}<small>%</small></div>
        <Spark values={history.current.cpu} />
      </div>
      {s.gpu != null && (
        <div>
          <h3>GPU</h3>
          <div className="big">{s.gpu}<small>%</small></div>
          <Spark values={history.current.gpu} />
        </div>
      )}
      <div>
        <h3>Memory</h3>
        <div className="big">{mem == null ? '–' : Math.round(mem)}<small>%</small></div>
        {s.memUsed != null && s.memTotal != null && <small className="sub">{(s.memUsed / GB).toFixed(1)} / {Math.round(s.memTotal / GB)} GB</small>}
        <Spark values={history.current.mem} />
      </div>
    </section>
  );
}

// ---------- sound: speaker, microphone, volume and switches ----------
/** Also lists the chosen device while it is unplugged, so a picker never shows a different one than is set. */
export function DeviceOptions({ devices = [], current }: { devices?: { id: string; name: string }[]; current?: string | null }) {
  return (
    <>
      {!devices.some((d) => d.id === current) && <option value={current ?? ''}>{current ? 'Not connected' : 'Choose…'}</option>}
      {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
    </>
  );
}

function MacCard({ mac, run }: { mac?: DeviceInfo; run: (t: Action['type'], p?: Record<string, unknown>) => void }) {
  const s = mac?.online ? mac.status : null;
  const [drag, setDrag] = useState<number | null>(null);
  const volume = drag ?? (s?.volume != null ? Math.round(s.volume) : null);
  const commit = () => {
    if (drag != null) run('volume.set', { level: drag });
    setDrag(null);
  };
  const can = (t: string) => !!s && !!mac?.capabilities.includes(t);
  return (
    <section className="card mac" aria-label={mac?.name ?? 'Computer'}>
      {s?.outputs?.length ? (
        <div className="devices">
          <label>Speaker
            <select value={s.output ?? ''} onChange={(e) => run('audio.output', { device: e.target.value })}><DeviceOptions devices={s.outputs} current={s.output} /></select>
          </label>
          <label>Microphone
            <select value={s.input ?? ''} onChange={(e) => run('audio.input', { device: e.target.value })}><DeviceOptions devices={s.inputs} current={s.input} /></select>
          </label>
        </div>
      ) : <h3><span className={`dot ${mac?.online ? 'on' : 'off'}`} />{mac?.name ?? 'No computer'}{mac && !mac.online && ' · offline'}</h3>}
      <div className="vol">
        <span aria-hidden="true">{s?.muted ? '🔇' : '🔊'}</span>
        <input type="range" min={0} max={100} value={volume ?? 0} disabled={volume == null} aria-label="Volume"
          onChange={(e) => setDrag(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={() => setDrag(null)} />
        <b>{volume == null ? '–' : `${volume}%`}</b>
      </div>
      <div className="switches">
        <button className={s?.muted ? 'on' : ''} disabled={!can('volume.mute')} onClick={() => run('volume.mute')}>Sound<small>{s?.muted ? 'Muted' : 'On'}</small></button>
        <button className={s?.micMuted ? 'on' : ''} disabled={!can('mic.mute') || s?.micMuted == null} onClick={() => run('mic.mute')}>Mic<small>{s?.micMuted == null ? 'No mute' : s.micMuted ? 'Muted' : 'On'}</small></button>
        <button className={s?.stayAwake ? 'on' : ''} disabled={!can('system.stayAwake')} onClick={() => run('system.stayAwake')}>Awake<small>{s?.stayAwake ? 'On' : 'Off'}</small></button>
      </div>
    </section>
  );
}
