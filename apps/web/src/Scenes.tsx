// Illustrated theme wallpapers, ported from EmberDeck (https://github.com/morty8170/EmberDeck, src/ui/src/Scenes.tsx and
// Backgrounds.tsx). Copyright (c) 2026 EmberDeck Contributors, MIT License: see licenses/EmberDeck-MIT.txt.
// Changes: no motion (the deck stays on all day on an older iPad), English names only, a Wallpaper wrapper.
import { useId, type CSSProperties, type ReactNode } from 'react';

export type Scheme = 'light' | 'dark';
export type SceneId = 'dusk' | 'black' | 'bearwood' | 'cabin' | 'grid' | 'catnap' | 'winter' | 'sakura' | 'ocean' | 'space';

/** Motion hook of the original; here a no-op, so every scene is a still picture. */
const m = (..._: unknown[]): { className?: string; style?: CSSProperties } => ({});

/** Deterministic pseudo-random numbers, so a scene looks the same on every start. */
function random(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const pine = (x: number, y: number, h: number, fill: string, snow?: string, key?: string | number) => {
  const w = h * .42;
  const tiers = [0, .3, .56].map((t, i) => {
    const top = y - h + t * h, base = y - h * (.38 - i * .12) + t * h * .35, half = w * (.55 + i * .22);
    return `M${x} ${top}L${x + half} ${base}L${x - half} ${base}Z`;
  }).join("");
  return <g key={key}>
    <rect x={x - h * .03} y={y - h * .12} width={h * .06} height={h * .14} fill={fill} />
    <path d={tiers} fill={fill} />
    {snow && <path d={`M${x} ${y - h}L${x + w * .22} ${y - h * .78}Q${x} ${y - h * .72} ${x - w * .22} ${y - h * .78}Z M${x - w * .5} ${y - h * .48}Q${x - w * .1} ${y - h * .44} ${x + w * .52} ${y - h * .5}L${x + w * .44} ${y - h * .45}Q${x} ${y - h * .4} ${x - w * .42} ${y - h * .44}Z`} fill={snow} />}
  </g>;
};

const stars = (seed: number, count: number, fill: string, area = { y: 0, h: 600 }) => {
  const r = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = r() * 1600, y = area.y + r() * area.h, size = .8 + r() * 1.9, o = .35 + r() * .6;
    const props = { opacity: o };
    return <circle key={i} cx={x} cy={y} r={size} fill={fill} {...props} />;
  });
};

const Sky = ({ id, top, bottom, mid }: { id: string; top: string; bottom: string; mid?: string }) => <>
  <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={top} />{mid && <stop offset=".55" stopColor={mid} />}<stop offset="1" stopColor={bottom} /></linearGradient></defs>
  <rect width="1600" height="1000" fill={`url(#${id})`} />
</>;

const glow = (id: string, color: string, opacity = 1) =>
  <radialGradient id={id}><stop stopColor={color} stopOpacity={opacity} /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>;

/* ---------------- Bärenwald ---------------- */
function Bearwood({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "light"
    ? { top: "#f8f0e3", bottom: "#f0dfc5", sun: "#f3c165", far: "#e9d4b4", mid: "#dbbd96", near: "#c9a074", front: "#b0835a", tree1: "#d3b38b", tree2: "#b48a5e", tree3: "#8d633f", bear: "#6e472b", snout: "#a57a55", cloud: "#fffaf2", grass: "#9a7148", flower: "#fff4dc" }
    : { top: "#21180f", bottom: "#3a2b1f", sun: "#f1dfb9", far: "#3d2d21", mid: "#33261c", near: "#2b2018", front: "#231a13", tree1: "#35281e", tree2: "#2b2018", tree3: "#1f1710", bear: "#140e0a", snout: "#2d2118", cloud: "#4a3a2c", grass: "#2a1f16", flower: "#7d6a52" };
  const r = random(7);
  return <>
    <Sky id={`${k}-sky`} top={c.top} bottom={c.bottom} />
    <defs>{glow(`${k}-sun`, c.sun, .55)}</defs>
    {scheme === "dark" && <g>{stars(11, 70, "#f6e7c8", { y: 0, h: 520 })}</g>}
    <circle cx="1180" cy="270" r="240" fill={`url(#${k}-sun)`} {...m("breathe", 30, { "--o1": .7, "--o2": 1 })} />
    <circle cx="1180" cy="270" r="92" fill={c.sun} opacity={scheme === "light" ? .9 : .95} />
    {([[260, 230, 1], [760, 170, .8], [1450, 380, .7]] as [number, number, number][]).map(([x, y, s], i) =>
      <g key={i} {...m("pan", 70 + i * 20, { "--p1": `${-90 - i * 30}px`, "--p2": `${110 + i * 20}px` })} opacity={scheme === "light" ? .9 : .5}>
        <ellipse cx={x} cy={y} rx={110 * s} ry={34 * s} fill={c.cloud} /><ellipse cx={x - 50 * s} cy={y - 16 * s} rx={60 * s} ry={34 * s} fill={c.cloud} /><ellipse cx={x + 40 * s} cy={y - 24 * s} rx={54 * s} ry={38 * s} fill={c.cloud} />
      </g>)}
    <path d="M-80 600C180 520 330 560 560 500S930 450 1140 520 1460 560 1680 480V1010H-80Z" fill={c.far} {...m("drift-a", 80)} />
    <g {...m("drift-b", 66)}>
      <path d="M-80 690C210 610 420 660 640 620S1010 560 1250 640 1500 650 1680 600V1010H-80Z" fill={c.mid} />
      {Array.from({ length: 16 }, (_, i) => pine(40 + i * 104 + r() * 40, 650 + Math.sin(i) * 26, 120 + r() * 70, i % 2 ? c.tree1 : c.tree2, undefined, i))}
    </g>
    <g {...m("drift-c", 50)}>
      <path d="M-80 780C240 720 520 800 820 760S1300 700 1680 760V1010H-80Z" fill={c.near} />
      {[90, 230, 1480, 1560].map((x, i) => pine(x, 790 - (i % 2) * 20, 230 + i * 18, c.tree3, undefined, i))}
    </g>
    {/* The bear sits on the front hill and looks towards the sun. */}
    <g transform="translate(1180 820)">
      <g {...m("bob", 9, { "--by1": "0px", "--by2": "-4px" })}>
        <ellipse cx="0" cy="-70" rx="92" ry="98" fill={c.bear} />
        <ellipse cx="-42" cy="12" rx="40" ry="22" fill={c.bear} /><ellipse cx="46" cy="12" rx="40" ry="22" fill={c.bear} />
        <circle cx="10" cy="-188" r="62" fill={c.bear} />
        <circle cx="-34" cy="-238" r="22" fill={c.bear} /><circle cx="54" cy="-238" r="22" fill={c.bear} />
        <circle cx="-34" cy="-238" r="10" fill={c.snout} opacity=".6" /><circle cx="54" cy="-238" r="10" fill={c.snout} opacity=".6" />
        <ellipse cx="44" cy="-176" rx="26" ry="20" fill={c.snout} opacity=".7" />
        <circle cx="-8" cy="-200" r="6" fill="#24160d" /><circle cx="32" cy="-202" r="6" fill="#24160d" /><ellipse cx="58" cy="-180" rx="8" ry="6" fill="#24160d" />
        <ellipse cx="-30" cy="-60" rx="38" ry="48" fill={c.snout} opacity=".35" />
        {/* honey pot in the paws */}
        <path d="M-20 -40h56l6 46c0 14-68 14-68 0Z" fill={c.sun} opacity=".9" /><rect x="-24" y="-48" width="64" height="12" rx="6" fill={c.snout} />
      </g>
    </g>
    <path d="M-80 880C300 830 640 900 980 860S1400 820 1680 870V1010H-80Z" fill={c.front} />
    {Array.from({ length: 26 }, (_, i) => { const x = r() * 1600, y = 880 + r() * 90; return <g key={i}>
      <path d={`M${x} ${y}q-4 -18 -10 -26M${x} ${y}q2 -20 6 -30M${x} ${y}q6 -14 14 -20`} stroke={c.grass} strokeWidth="3" fill="none" strokeLinecap="round" />
      {i % 3 === 0 && <circle cx={x + 6} cy={y - 30} r="5" fill={c.flower} />}
    </g>; })}
  </>;
}

/* ---------------- Kaminabend ---------------- */
function Cabin({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "dark"
    ? { wall: "#2a1b14", wall2: "#1c120d", plank: "#ffffff06", frame: "#4a3222", frameHi: "#6a4a33", skyTop: "#121c2c", skyBottom: "#2a3550", city: ["#ffb35c", "#ff8f6b", "#6fd3ff", "#ffe08a"], rain: "#a9c4e8", sill: "#5a3d29", fire: "#ff8a3d", floor: "#1a110c", rug: "#5b2f24", plant: "#2f4a2c", pot: "#7a4a32", wire: "#3b2a20" }
    : { wall: "#f1e2cd", wall2: "#e6d1b6", plank: "#00000008", frame: "#a8794f", frameHi: "#c49a70", skyTop: "#b9c6d2", skyBottom: "#e3e7ea", city: ["#ffcf8a", "#ffb39a", "#a9d8f0", "#fff0b8"], rain: "#ffffff", sill: "#b88a5e", fire: "#ffb066", floor: "#d6bf9f", rug: "#c47e62", plant: "#5d8a4e", pot: "#b5643e", wire: "#8a6a4d" };
  const r = random(21);
  const bulbs = Array.from({ length: 19 }, (_, i) => { const x = 20 + i * 88, t = (x % 520) / 520; return { x, y: 96 + Math.sin(t * Math.PI) * 70 }; });
  return <>
    <Sky id={`${k}-wall`} top={c.wall} bottom={c.wall2} />
    <defs>
      <linearGradient id={`${k}-pane`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c.skyTop} /><stop offset="1" stopColor={c.skyBottom} /></linearGradient>
      {glow(`${k}-fire`, c.fire, scheme === "dark" ? .55 : .35)}
      {glow(`${k}-bulb`, "#ffd28a", .9)}
      <clipPath id={`${k}-window`}><rect x="190" y="170" width="560" height="520" rx="10" /></clipPath>
      <pattern id={`${k}-rain`} width="160" height="130" patternUnits="userSpaceOnUse">
        {([[12, 8], [58, 70], [96, 22], [130, 92], [34, 104], [148, 46], [76, 4]] as [number, number][]).map(([x, y], i) => <path key={i} d={`M${x} ${y}l-8 26`} stroke={c.rain} strokeWidth="2" strokeLinecap="round" opacity=".38" />)}
      </pattern>
      <pattern id={`${k}-planks`} width="120" height="1000" patternUnits="userSpaceOnUse"><rect x="118" width="2" height="1000" fill={c.plank} /></pattern>
    </defs>
    <rect width="1600" height="1000" fill={`url(#${k}-planks)`} />
    {/* window with night (or rainy day) outside */}
    <rect x="170" y="150" width="600" height="560" rx="16" fill={c.frame} />
    <g clipPath={`url(#${k}-window)`}>
      <rect x="190" y="170" width="560" height="520" fill={`url(#${k}-pane)`} />
      <path d="M190 560h40v-60h50v40h60v-90h46v70h70v-40h56v80h50v-50h60v60h40v130H190Z" fill={scheme === "dark" ? "#0d1420" : "#9aa8b6"} opacity=".9" />
      {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={200 + r() * 540} cy={430 + r() * 170} r={6 + r() * 12} fill={c.city[i % 4]} opacity={scheme === "dark" ? .35 : .25} {...m("twinkle", 6 + r() * 8, { "--o1": .12, "--o2": .45, animationDelay: `${-r() * 9}s` })} />)}
      {/* A repeating tile of drops moves down by exactly one tile height: seamless rain. */}
      <rect x="150" y="-90" width="640" height="800" fill={`url(#${k}-rain)`} {...m("loop", 5, { "--ly": "130px" })} />
    </g>
    <path d="M470 170v520M190 430h560" stroke={c.frame} strokeWidth="14" />
    <rect x="150" y="700" width="640" height="30" rx="8" fill={c.sill} />
    {/* plant and candle on the sill */}
    <path d="M250 700l-12-60h64l-12 60Z" fill={c.pot} />
    <g {...m("tail", 11, { "--r1": "-3deg", "--r2": "3deg", "--ox": "50%", "--oy": "100%" })}>
      {[-50, -20, 10, 40].map((a, i) => <path key={i} d={`M270 642q${a * .6} -70 ${a * 1.4} -${110 + i * 12}q${-a * .2} 40 ${-a * 1.2} ${110 + i * 12}`} fill={c.plant} />)}
    </g>
    <rect x="640" y="650" width="30" height="50" rx="4" fill="#f3e6cf" />
    <path d="M655 650c-8-12-4-24 0-34 4 10 8 22 0 34Z" fill="#ffc163" {...m("flicker", 2.6)} />
    <circle cx="655" cy="630" r="40" fill={`url(#${k}-bulb)`} opacity=".45" {...m("flicker", 3.4)} />
    {/* fairy lights */}
    <path d={"M0 100 " + bulbs.map((b) => `L${b.x} ${b.y}`).join(" ")} stroke={c.wire} strokeWidth="3" fill="none" />
    {bulbs.map((b, i) => <g key={i}>
      <circle cx={b.x} cy={b.y + 14} r="26" fill={`url(#${k}-bulb)`} {...m("twinkle", 3 + (i % 4), { "--o1": .25, "--o2": .8, animationDelay: `${-i * .7}s` })} />
      <ellipse cx={b.x} cy={b.y + 12} rx="6" ry="9" fill={["#ffd28a", "#ffb08a", "#ffe6a8"][i % 3]} />
    </g>)}
    {/* fireplace light from the right */}
    <ellipse cx="1420" cy="900" rx="620" ry="460" fill={`url(#${k}-fire)`} {...m("flicker", 3.8)} />
    <rect y="860" width="1600" height="140" fill={c.floor} />
    <ellipse cx="900" cy="930" rx="420" ry="46" fill={c.rug} opacity=".75" />
    <path d="M1250 640h260v40h-260Z M1270 560h18v80h-18Z M1300 590h16v50h-16Z M1330 575h20v65h-20Z M1360 600h14v40h-14Z" fill={c.frame} opacity=".85" />
  </>;
}

/* ---------------- Neon-Horizont ---------------- */
function Grid({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "dark"
    ? { top: "#05070f", mid: "#120d33", bottom: "#2a1250", sunA: "#ff4fd8", sunB: "#ffb347", city: "#0a0d22", city2: "#140f33", ground: "#04050c", line: "#22e4ff", window: ["#22e4ff", "#ff4fd8", "#ffd23f"], ring: "#22e4ff" }
    : { top: "#f3f8fd", mid: "#e2ecf7", bottom: "#d4e0f1", sunA: "#ff9be9", sunB: "#ffd59e", city: "#c2d2e6", city2: "#d3dff0", ground: "#e8f0f8", line: "#0a86b0", window: ["#0a86b0", "#d14fbf", "#d1a21f"], ring: "#0a86b0" };
  const r = random(5);
  const horizon = 620;
  return <>
    <Sky id={`${k}-sky`} top={c.top} mid={c.mid} bottom={c.bottom} />
    <defs>
      <linearGradient id={`${k}-sun`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c.sunA} /><stop offset="1" stopColor={c.sunB} /></linearGradient>
      <mask id={`${k}-cuts`}><rect width="1600" height="1000" fill="white" />{Array.from({ length: 7 }, (_, i) => <rect key={i} x="0" y={470 + i * 22} width="1600" height={4 + i * 2} fill="black" />)}</mask>
      {glow(`${k}-halo`, c.sunA, .35)}
      <linearGradient id={`${k}-fade`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c.ground} stopOpacity="0" /><stop offset=".35" stopColor={c.ground} stopOpacity="0" /><stop offset="1" stopColor={c.ground} /></linearGradient>
    </defs>
    {scheme === "dark" && stars(31, 60, "#cfe9ff", { y: 0, h: 420 })}
    <circle cx="800" cy="470" r="420" fill={`url(#${k}-halo)`} {...m("breathe", 18, { "--o1": .7, "--o2": 1 })} />
    <circle cx="800" cy="470" r="200" fill={`url(#${k}-sun)`} mask={`url(#${k}-cuts)`} />
    {/* HUD rings */}
    <g {...m("turn", 60)} style={{ ...m("turn", 60).style, transformOrigin: "240px 260px" }} opacity=".5">
      <circle cx="240" cy="260" r="120" fill="none" stroke={c.ring} strokeWidth="2" strokeDasharray="6 10" />
      <circle cx="240" cy="260" r="86" fill="none" stroke={c.ring} strokeWidth="1.5" strokeDasharray="120 40 30 40" />
      <path d="M240 120v30M240 370v30M100 260h30M350 260h30" stroke={c.ring} strokeWidth="2" />
    </g>
    {/* skyline */}
    <path d={"M0 " + horizon + Array.from({ length: 30 }, () => { const w = 40 + r() * 30, h = 60 + r() * 170; return `h${w * .2}v-${h}h${w * .8}v${h}`; }).join("") + `V${horizon}H0Z`} fill={c.city2} opacity=".9" />
    <g>{Array.from({ length: 26 }, (_, i) => { const x = i * 64 + r() * 20, h = 40 + r() * 120, w = 34 + r() * 22; return <g key={i}>
      <rect x={x} y={horizon - h} width={w} height={h} fill={c.city} />
      {Array.from({ length: Math.floor(h / 26) }, (_, j) => r() > .55 && <rect key={j} x={x + 6 + (j % 2) * 12} y={horizon - h + 10 + j * 22} width="6" height="4" fill={c.window[(i + j) % 3]} {...m("twinkle", 5 + r() * 6, { "--o1": .2, "--o2": .9, animationDelay: `${-r() * 9}s` })} />)}
    </g>; })}</g>
    <rect y={horizon} width="1600" height="400" fill={c.ground} />
    {/* perspective grid; the horizontal lines run towards the viewer */}
    <g stroke={c.line} strokeWidth="2" opacity={scheme === "dark" ? .55 : .4}>
      {Array.from({ length: 23 }, (_, i) => { const x = -1400 + i * 200; return <line key={i} x1="800" y1={horizon} x2={x} y2="1000" />; })}
    </g>
    <g stroke={c.line} strokeWidth="2" opacity={scheme === "dark" ? .5 : .35}>
      <g {...m("bob", 8, { "--by1": "0px", "--by2": "26px" })}>
        {Array.from({ length: 12 }, (_, i) => { const y = horizon + 6 + (i * i) * 3.2; return <line key={i} x1="0" y1={y} x2="1600" y2={y} />; })}
      </g>
    </g>
    <rect y={horizon} width="1600" height="380" fill={`url(#${k}-fade)`} opacity=".35" />
    <line x1="0" y1={horizon} x2="1600" y2={horizon} stroke={c.sunA} strokeWidth="3" opacity=".8" />
  </>;
}

/* ---------------- Katzenfenster ---------------- */
const sittingCat = (fill: string) => <>
  <path d="M0 0C-70 0-78-70-62-120c10-34 30-60 62-60s52 26 62 60C78-70 70 0 0 0Z" fill={fill} />
  <path d="M-38-170c0-36 14-58 38-58s38 22 38 58c0 20-16 30-38 30s-38-10-38-30Z" fill={fill} />
  <path d="M-36-200l-6-48 30 26Z M36-200l6-48-30 26Z" fill={fill} />
</>;
function Catnap({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "light"
    ? { wall: "#f4ecf9", wall2: "#e8dcf2", dot: "#d9c6ea", frame: "#fdfaff", frameShade: "#e3d3ef", skyTop: "#ffd8e6", skyBottom: "#d6e2ff", moon: "#fff5d6", cat: "#5c4473", cat2: "#7a5c93", sill: "#dcc8ec", floor: "#e2d2ee", yarn: "#e98bb0", plant: "#7fae8e", pot: "#d9906f", cloud: "#ffffff" }
    : { wall: "#251a31", wall2: "#1a1224", dot: "#33264a", frame: "#3e2e52", frameShade: "#2c2040", skyTop: "#221c46", skyBottom: "#4b3a7c", moon: "#fff1c7", cat: "#0e0914", cat2: "#160f1f", sill: "#3a2b4e", floor: "#1d1528", yarn: "#c26a93", plant: "#3e6b52", pot: "#7a4a5e", cloud: "#5b4a8a" };
  const r = random(3);
  return <>
    <Sky id={`${k}-wall`} top={c.wall} bottom={c.wall2} />
    <defs>
      <pattern id={`${k}-paws`} width="140" height="140" patternUnits="userSpaceOnUse">
        <g fill={c.dot} opacity=".55" transform="translate(40 50) rotate(-18)"><ellipse cx="0" cy="8" rx="10" ry="8" /><circle cx="-10" cy="-6" r="4" /><circle cx="-3" cy="-11" r="4" /><circle cx="5" cy="-11" r="4" /><circle cx="11" cy="-5" r="4" /></g>
        <g fill={c.dot} opacity=".4" transform="translate(110 115) rotate(14) scale(.8)"><ellipse cx="0" cy="8" rx="10" ry="8" /><circle cx="-10" cy="-6" r="4" /><circle cx="-3" cy="-11" r="4" /><circle cx="5" cy="-11" r="4" /><circle cx="11" cy="-5" r="4" /></g>
      </pattern>
      <linearGradient id={`${k}-sky`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c.skyTop} /><stop offset="1" stopColor={c.skyBottom} /></linearGradient>
      <clipPath id={`${k}-arch`}><path d="M300 700V330a250 250 0 0 1 500 0V700Z" /></clipPath>
      {glow(`${k}-moon`, c.moon, .5)}
    </defs>
    <rect width="1600" height="1000" fill={`url(#${k}-paws)`} />
    <path d="M270 720V330a280 280 0 0 1 560 0V720Z" fill={c.frame} />
    <g clipPath={`url(#${k}-arch)`}>
      <rect x="300" y="60" width="500" height="660" fill={`url(#${k}-sky)`} />
      {scheme === "dark" && stars(9, 40, "#fff3d6", { y: 80, h: 400 })}
      <circle cx="640" cy="250" r="150" fill={`url(#${k}-moon)`} {...m("breathe", 22, { "--o1": .6, "--o2": 1 })} />
      <circle cx="640" cy="250" r="58" fill={c.moon} />
      <g {...m("pan", 60, { "--p1": "-60px", "--p2": "80px" })} opacity={scheme === "light" ? .9 : .5}>
        <ellipse cx="420" cy="420" rx="90" ry="26" fill={c.cloud} /><ellipse cx="460" cy="404" rx="50" ry="26" fill={c.cloud} />
      </g>
      <path d="M300 640q120-50 250-10t250-20V720H300Z" fill={c.frameShade} opacity=".7" />
    </g>
    <path d="M550 100v620M300 470h500" stroke={c.frame} strokeWidth="12" />
    <rect x="240" y="700" width="620" height="34" rx="10" fill={c.sill} />
    {/* cat 1 sits and looks outside; its tail hangs over the sill */}
    <g transform="translate(450 700)">{sittingCat(c.cat)}</g>
    <path d="M500 712c30 10 34 60 18 100s4 70 24 80" stroke={c.cat} strokeWidth="16" fill="none" strokeLinecap="round" {...m("tail", 5, { "--r1": "-10deg", "--r2": "12deg", "--ox": "0%", "--oy": "0%" })} />
    {/* cat 2 sleeps curled up and breathes */}
    <g transform="translate(700 700)">
      <g {...m("bob", 4, { "--by1": "0px", "--by2": "-3px" })}>
        <path d="M-80 0c0-50 40-74 86-74s80 26 80 74Z" fill={c.cat2} />
        <circle cx="-56" cy="-30" r="30" fill={c.cat2} /><path d="M-78-50l-8-30 24 16Z M-44-56l6-30 14 26Z" fill={c.cat2} />
        <path d="M86 0c10-22-6-40-30-34" stroke={c.cat2} strokeWidth="14" fill="none" strokeLinecap="round" />
      </g>
    </g>
    {/* plant, picture frames and the yarn ball */}
    <path d="M1000 860l-16-90h92l-16 90Z" fill={c.pot} />
    {[-60, -25, 10, 45].map((a, i) => <path key={i} d={`M1030 772q${a * .5} -90 ${a * 1.3} -${150 + i * 16}q${-a * .3} 50 ${-a * 1.1} ${150 + i * 16}`} fill={c.plant} {...m("tail", 12 + i, { "--r1": "-2deg", "--r2": "2deg", "--ox": "50%", "--oy": "100%" })} />)}
    {([[1180, 250, 130, 160], [1360, 300, 110, 110]] as [number, number, number, number][]).map(([x, y, w, h], i) => <g key={i}>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={c.frame} stroke={c.frameShade} strokeWidth="8" />
      <g transform={`translate(${x + w / 2} ${y + h - 14}) scale(${h / 330})`} opacity=".8">{sittingCat(c.cat2)}</g>
    </g>)}
    <rect y="880" width="1600" height="120" fill={c.floor} />
    <g transform="translate(1340 880)" {...m("bob", 6, { "--by1": "0px", "--by2": "-2px" })}>
      <circle cx="0" cy="-40" r="42" fill={c.yarn} />
      <path d="M-34-62q34 20 68 0M-40-36q40 22 80 0M-30-14q30 14 60 0M-20-78q20 40 0 76" stroke="#ffffff55" strokeWidth="3" fill="none" />
      <path d="M38-24c60 10 90 30 150 20" stroke={c.yarn} strokeWidth="4" fill="none" />
    </g>
    {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={1450 + r() * 120} cy={920 + r() * 60} r="3" fill={c.yarn} opacity=".5" />)}
  </>;
}

/* ---------------- Winterwald ---------------- */
function Winter({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "dark"
    ? { top: "#07101f", mid: "#10213b", bottom: "#1f3a5c", aurora1: "#6fffc8", aurora2: "#6fa8ff", mountain: "#1d3350", cap: "#c4d8ee", snow1: "#9fb7d1", snow2: "#b9cde3", snow3: "#d7e4f2", tree: "#0e1d31", treeSnow: "#d6e4f3", moon: "#eaf4ff", cabin: "#2a1d18", light: "#ffcf7a" }
    : { top: "#cfe3f5", mid: "#e4f0fa", bottom: "#f7fbff", aurora1: "#bdf5e4", aurora2: "#c6dcff", mountain: "#b2c9df", cap: "#ffffff", snow1: "#dde9f4", snow2: "#ebf3fa", snow3: "#ffffff", tree: "#4c6e8c", treeSnow: "#ffffff", moon: "#fffdf3", cabin: "#7b5643", light: "#ffcf7a" };
  const r = random(13);
  return <>
    <Sky id={`${k}-sky`} top={c.top} mid={c.mid} bottom={c.bottom} />
    <defs>
      <linearGradient id={`${k}-aurora`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c.aurora2} stopOpacity="0" /><stop offset=".5" stopColor={c.aurora1} stopOpacity=".55" /><stop offset="1" stopColor={c.aurora1} stopOpacity="0" /></linearGradient>
      {glow(`${k}-moon`, c.moon, .45)}{glow(`${k}-light`, c.light, .8)}
    </defs>
    {scheme === "dark" && stars(17, 90, "#eaf4ff", { y: 0, h: 560 })}
    <circle cx="1260" cy="210" r="180" fill={`url(#${k}-moon)`} />
    <circle cx="1260" cy="210" r="56" fill={c.moon} />
    <path d="M-100 360C200 200 420 380 700 260S1200 160 1700 300L1700 420C1200 300 980 420 700 380S220 330-100 470Z" fill={`url(#${k}-aurora)`} {...m("aurora", 26)} />
    <path d="M100 260C400 140 640 300 900 200S1360 120 1700 200L1700 280C1360 220 1100 330 880 290S420 220 100 340Z" fill={`url(#${k}-aurora)`} opacity=".7" {...m("aurora", 34, { animationDelay: "-9s" })} />
    {/* Caps drift with their mountains. */}
    <g {...m("drift-a", 90)}>
      <path d="M-80 640L180 380 330 520 520 300 760 600 980 420 1160 560 1380 340 1680 620V1010H-80Z" fill={c.mountain} />
      <path d="M180 380l-58 58 40-6 30 24 28-28Z M520 300l-80 84 50-10 36 30 34-40Z M1380 340l-70 70 44-8 30 26 40-36Z" fill={c.cap} opacity=".9" />
    </g>
    <g {...m("drift-b", 70)}>
      <path d="M-80 700C240 640 520 700 820 660S1320 610 1680 660V1010H-80Z" fill={c.snow1} />
      {Array.from({ length: 18 }, (_, i) => pine(30 + i * 92 + r() * 30, 690 + Math.sin(i * 1.7) * 16, 110 + r() * 60, c.tree, c.treeSnow, i))}
    </g>
    {/* little cabin with a lit window */}
    <g transform="translate(1180 760)">
      <circle cx="40" cy="-40" r="110" fill={`url(#${k}-light)`} {...m("flicker", 5)} />
      <rect x="-10" y="-80" width="110" height="80" fill={c.cabin} /><path d="M-26-78L45-130 116-78Z" fill={c.treeSnow} />
      <rect x="26" y="-56" width="30" height="26" fill={c.light} />
      <rect x="76" y="-150" width="14" height="40" fill={c.cabin} />
    </g>
    <g {...m("drift-c", 54)}>
      <path d="M-80 800C300 740 600 820 960 780S1400 740 1680 790V1010H-80Z" fill={c.snow2} />
      {[60, 210, 1470, 1580].map((x, i) => pine(x, 820 - (i % 2) * 24, 260 + i * 20, c.tree, c.treeSnow, i))}
    </g>
    <path d="M-80 900C360 860 760 930 1160 890S1500 870 1680 900V1010H-80Z" fill={c.snow3} />
  </>;
}

/* ---------------- Kirschblüte ---------------- */
function Sakura({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "light"
    ? { top: "#fbe1e9", bottom: "#fff7f3", sun: "#ffc9d6", mountain: "#dcc6d8", cap: "#ffffff", hills: "#e9d2dc", water: "#f6e4ea", line: "#ffffff", branch: "#6b4650", blossom: ["#f6b3c7", "#f9cbd7", "#ef90ae", "#fde2ea"] }
    : { top: "#1d1226", bottom: "#4e2b45", sun: "#ffd9a8", mountain: "#3b2738", cap: "#d8c2d6", hills: "#2e1d2c", water: "#2a1a28", line: "#ff9fbf", branch: "#120a10", blossom: ["#e8749d", "#f59bba", "#c9527e", "#ffc2d6"] };
  const r = random(29);
  const cluster = (x: number, y: number, s: number, key: number) => <g key={key}>{Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2, d = s * (.3 + r() * .7);
    return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d} r={s * (.35 + r() * .25)} fill={c.blossom[(i + key) % 4]} opacity=".92" />;
  })}</g>;
  return <>
    <Sky id={`${k}-sky`} top={c.top} bottom={c.bottom} />
    <defs>{glow(`${k}-sun`, c.sun, .6)}</defs>
    {scheme === "dark" && stars(23, 40, "#ffe7f0", { y: 0, h: 420 })}
    <circle cx="1080" cy="340" r="300" fill={`url(#${k}-sun)`} {...m("breathe", 26, { "--o1": .7, "--o2": 1 })} />
    <circle cx="1080" cy="340" r="130" fill={c.sun} opacity=".85" />
    <g {...m("drift-a", 100)}>
      <path d="M300 660L760 300 1240 660Z" fill={c.mountain} />
      <path d="M760 300l-110 86 40-10 36 26 34-30 40 28 30-24 40 8Z" fill={c.cap} opacity=".95" />
    </g>
    <path d="M-80 660C200 610 420 650 700 630S1200 600 1680 640V720H-80Z" fill={c.hills} {...m("drift-b", 80)} />
    <rect y="700" width="1600" height="300" fill={c.water} />
    <g {...m("shimmer", 14, { "--o1": .25, "--o2": .6 })}>
      {Array.from({ length: 14 }, (_, i) => { const y = 730 + i * 20, x = 200 + r() * 1100; return <line key={i} x1={x} y1={y} x2={x + 80 + r() * 160} y2={y} stroke={c.line} strokeWidth="3" strokeLinecap="round" opacity=".6" />; })}
    </g>
    {/* branches from the upper corners */}
    <g {...m("tail", 16, { "--r1": "-1.2deg", "--r2": "1.4deg", "--ox": "0%", "--oy": "0%" })}>
      <path d="M-40 90C120 120 240 200 360 190S560 150 700 210M240 170C280 250 260 320 330 380M480 175C520 120 600 100 660 70" stroke={c.branch} strokeWidth="16" fill="none" strokeLinecap="round" />
      {([[120, 110, 34], [230, 150, 40], [340, 190, 36], [300, 330, 30], [450, 170, 32], [560, 150, 30], [640, 90, 28], [690, 210, 34], [190, 60, 26]] as [number, number, number][]).map(([x, y, s], i) => cluster(x, y, s, i))}
    </g>
    <g {...m("tail", 19, { "--r1": "1.4deg", "--r2": "-1deg", "--ox": "100%", "--oy": "0%" })}>
      <path d="M1680 60C1500 110 1420 150 1330 140S1200 100 1120 130M1420 140C1400 220 1430 260 1380 320" stroke={c.branch} strokeWidth="14" fill="none" strokeLinecap="round" />
      {([[1520, 90, 32], [1420, 130, 36], [1320, 140, 30], [1200, 110, 28], [1400, 250, 30], [1380, 320, 26]] as [number, number, number][]).map(([x, y, s], i) => cluster(x, y, s, i + 20))}
    </g>
  </>;
}

/* ---------------- Tiefsee ---------------- */
const jelly = (x: number, y: number, s: number, fill: string, key: number) => <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
  <g {...m("bob", 7 + key * 2, { "--by1": "18px", "--by2": "-26px", animationDelay: `${-key * 3}s` })}>
    <circle cx="0" cy="-10" r="90" fill={fill} opacity=".18" />
    <path d="M-50 0C-50-46-26-64 0-64S50-46 50 0C34 8 18-4 0 6S-34 8-50 0Z" fill={fill} opacity=".75" />
    <path d="M-34 6c-6 40 10 70-4 110M-12 8c4 50-8 80 6 130M12 8c-6 46 8 76-4 120M34 6c6 36-8 66 4 100" stroke={fill} strokeWidth="4" fill="none" opacity=".55" strokeLinecap="round" />
  </g>
</g>;
function Ocean({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "dark"
    ? { top: "#0f4a5e", mid: "#082a3a", bottom: "#03121c", ray: "#bff7ff", weed1: "#0d5546", weed2: "#137060", rock: "#052029", coral: "#6b2f4f", jelly: "#ff9fd6", jelly2: "#9fb7ff", fish: "#5fd8d0", sand: "#0a2530" }
    : { top: "#bff1ef", mid: "#8fdcdc", bottom: "#62c3c9", ray: "#ffffff", weed1: "#3a9c80", weed2: "#4fb293", rock: "#3e8f8f", coral: "#ff9f8a", jelly: "#ff8fc4", jelly2: "#8aa8ff", fish: "#ffb36b", sand: "#f1e1bd" };
  const r = random(41);
  return <>
    <Sky id={`${k}-water`} top={c.top} mid={c.mid} bottom={c.bottom} />
    <defs><linearGradient id={`${k}-ray`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={c.ray} stopOpacity=".28" /><stop offset="1" stopColor={c.ray} stopOpacity="0" /></linearGradient></defs>
    {([[200, 140], [520, 90], [860, 160], [1180, 110], [1440, 130]] as [number, number][]).map(([x, w], i) =>
      <path key={i} d={`M${x} -20h${w}L${x + w * 2.6 + 120} 900H${x + 60}Z`} fill={`url(#${k}-ray)`} {...m("breathe", 9 + i * 3, { "--o1": .35, "--o2": 1, animationDelay: `${-i * 4}s` })} />)}
    <g {...m("shimmer", 8, { "--o1": .2, "--o2": .45 })}>
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${r() * 1600} ${30 + r() * 120}q30 -12 60 0t60 0`} stroke={c.ray} strokeWidth="3" fill="none" opacity=".5" />)}
    </g>
    {/* a school of small fish crossing slowly */}
    <g {...m("pan", 50, { "--p1": "-260px", "--p2": "320px" })}>
      {Array.from({ length: 14 }, (_, i) => { const x = 560 + (i % 5) * 46 + r() * 20, y = 330 + Math.floor(i / 5) * 34 + r() * 14; return <path key={i} d={`M${x} ${y}q16-12 30 0q-14 12-30 0Zm30 0l12-8v16Z`} fill={c.fish} opacity=".75" />; })}
    </g>
    {jelly(1180, 300, 1.1, c.jelly, 1)}{jelly(330, 420, .8, c.jelly2, 2)}{jelly(1420, 520, .6, c.jelly, 3)}
    <path d="M-80 880C200 830 480 880 780 850S1300 820 1680 860V1010H-80Z" fill={c.sand} />
    <path d="M-60 900c40-90 160-110 230-60s70 120 0 140Z M1320 910c30-70 150-90 220-40s60 110 0 130Z" fill={c.rock} />
    {/* coral */}
    <g fill="none" stroke={c.coral} strokeWidth="14" strokeLinecap="round">
      <path d="M1180 900v-80m0 30l-36-40m36 10l34-50m-34 90l50-20" /><path d="M260 900v-70m0 24l-30-34m30 6l30-44" />
    </g>
    {Array.from({ length: 16 }, (_, i) => { const x = 40 + i * 100 + r() * 40, h = 160 + r() * 240;
      return <path key={i} d={`M${x} 1000C${x - 30} ${1000 - h * .3} ${x + 30} ${1000 - h * .6} ${x} ${1000 - h}`} stroke={i % 2 ? c.weed1 : c.weed2} strokeWidth={10 + r() * 8} fill="none" strokeLinecap="round"
        {...m("tail", 6 + r() * 5, { "--r1": "-6deg", "--r2": "6deg", "--ox": "50%", "--oy": "100%", animationDelay: `${-r() * 6}s` })} />; })}
  </>;
}

/* ---------------- Sternennacht ---------------- */
function Space({ k, scheme }: { k: string; scheme: Scheme }) {
  const c = scheme === "dark"
    ? { top: "#07051a", bottom: "#1d1640", nebula1: "#ff5fd2", nebula2: "#5f8bff", star: "#f4f0ff", planetA: "#8a6cff", planetB: "#24164f", ring: "#d9ccff", moon: "#cfc6e8", moonShade: "#7d72a6" }
    : { top: "#efeafc", bottom: "#d7cdf3", nebula1: "#ffb3e6", nebula2: "#a9c1ff", star: "#7d6bc4", planetA: "#b8a3f2", planetB: "#7d64c9", ring: "#6b4fd1", moon: "#ffffff", moonShade: "#c9bfe8" };
  return <>
    <Sky id={`${k}-sky`} top={c.top} bottom={c.bottom} />
    <defs>
      {glow(`${k}-n1`, c.nebula1, scheme === "dark" ? .28 : .45)}{glow(`${k}-n2`, c.nebula2, scheme === "dark" ? .3 : .45)}
      <radialGradient id={`${k}-planet`} cx=".35" cy=".3" r=".8"><stop stopColor={c.planetA} /><stop offset="1" stopColor={c.planetB} /></radialGradient>
      <clipPath id={`${k}-front`}><rect x="0" y="860" width="1600" height="400" /></clipPath>
    </defs>
    <ellipse cx="420" cy="320" rx="520" ry="260" fill={`url(#${k}-n1)`} {...m("float", 90)} />
    <ellipse cx="1100" cy="520" rx="620" ry="300" fill={`url(#${k}-n2)`} {...m("float-r", 110)} />
    {stars(51, 150, c.star, { y: 0, h: 1000 })}
    <g transform="translate(260 230)"><circle r="46" fill={c.moon} /><circle cx="14" cy="-8" r="40" fill={c.moonShade} opacity=".35" /><circle cx="-14" cy="10" r="7" fill={c.moonShade} opacity=".5" /><circle cx="10" cy="-18" r="5" fill={c.moonShade} opacity=".5" /></g>
    {/* ringed planet; the ring's front half is drawn over the planet */}
    <g transform="translate(1260 860)">
      <g {...m("bob", 20, { "--by1": "6px", "--by2": "-10px" })}>
        <ellipse rx="430" ry="90" fill="none" stroke={c.ring} strokeWidth="18" opacity=".35" transform="rotate(-14)" />
        <circle r="250" fill={`url(#${k}-planet)`} />
        <path d="M-240-40c120 30 340 20 480-30M-220 60c140 26 300 10 440-40" stroke={c.ring} strokeWidth="10" fill="none" opacity=".18" />
        <path d="M-420 102A430 90 0 0 0 420-102" fill="none" stroke={c.ring} strokeWidth="18" opacity=".55" transform="rotate(-14)" />
      </g>
    </g>
  </>;
}



/* ---------------- Dämmerung (Ember's default background, from Backgrounds.tsx) ---------------- */
function Dusk({ k }: { k: string; scheme: Scheme }) {
  return <>
    <defs>
      <linearGradient id={`${k}-fade`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--wall-a)" stopOpacity=".8" /><stop offset=".5" stopColor="var(--wall-b)" /><stop offset="1" stopColor="var(--wall-base)" /></linearGradient>
      <radialGradient id={`${k}-sky`} cx=".6" cy=".35" r=".82"><stop stopColor="var(--wall-a)" /><stop offset=".24" stopColor="var(--wall-b)" /><stop offset=".68" stopColor="var(--wall-c)" /><stop offset="1" stopColor="var(--wall-base)" /></radialGradient>
      <linearGradient id={`${k}-ridge`} x2=".22" y2="1"><stop stopColor="var(--wall-a)" stopOpacity=".78" /><stop offset=".18" stopColor="var(--wall-b)" /><stop offset="1" stopColor="var(--wall-base)" /></linearGradient>
    </defs>
    <rect width="1600" height="1000" fill={`url(#${k}-sky)`} />
    <path d="M-80 638C170 535 290 577 512 509S835 414 1055 498 1400 588 1680 426V1010H-80Z" fill={`url(#${k}-fade)`} opacity=".82" />
    <path d="M-80 694C165 748 345 643 554 624S891 710 1107 656 1423 487 1680 531V1010H-80Z" fill={`url(#${k}-ridge)`} />
    <path d="M-80 845C203 714 431 795 662 832S1000 862 1228 750 1508 699 1680 711V1010H-80Z" fill="var(--wall-c)" />
    <path d="M-80 932C235 864 500 972 835 885S1374 804 1680 908V1010H-80Z" fill="var(--wall-base)" opacity=".8" />
  </>;
}
const Black = () => <rect width="1600" height="1000" fill="var(--wall-base)" />;

const scenes: Record<SceneId, (p: { k: string; scheme: Scheme }) => ReactNode> = {
  dusk: Dusk, black: Black, bearwood: Bearwood, cabin: Cabin, grid: Grid, catnap: Catnap, winter: Winter, sakura: Sakura, ocean: Ocean, space: Space,
};

/** The full-screen picture behind the deck, cropped like a photo. */
export function Wallpaper({ id, scheme }: { id: SceneId; scheme: Scheme }) {
  const k = 'wall-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const Scene = scenes[id];
  return <svg className="wallpaper" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Scene k={k} scheme={scheme} /></svg>;
}
