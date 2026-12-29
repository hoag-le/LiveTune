import { useId } from 'react';

const palettes = {
  'mua-dau-mua': ['#063940', '#afd786', '#e7facb', '#2c7771', '#14434a', '#06232a'],
  'gio-bien': ['#1460a6', '#adebea', '#fff4c5', '#228cc3', '#005784', '#052f57'],
  'pho-dem': ['#27184e', '#ff7582', '#ffc984', '#ad425f', '#49235a', '#180f36'],
  'mien-yen-tinh': ['#6764aa', '#f1c4eb', '#fff0e5', '#a689cb', '#695799', '#392e61'],
  'nang-san-thuong': ['#d74924', '#ffd976', '#fff69a', '#ed8724', '#a13124', '#4b1c26'],
};

const colors = Object.values(palettes);

function paletteFor(id) {
  if (Object.hasOwn(palettes, id)) return palettes[id];
  let index = 0;
  for (const char of String(id)) index = (index * 31 + char.codePointAt(0)) % colors.length;
  return colors[index];
}

function Forest({ fill, y, step }) {
  return Array.from({ length: Math.ceil(220 / step) }, (_, i) => {
    const x = i * step;
    const height = step * (1.4 + (Math.sin(i * 45) + 1) * 1.4);
    const top = y + 16 * Math.sin(i * step / 52) - height;
    return <path key={i} transform={`translate(${x} ${top}) scale(${step / 10} ${height / 38})`}
      d="M0 0L-4 14H-2L-6 25H-3L-8 38H8L3 25H6L2 14H4Z M-6 36H6V250H-6Z" fill={fill} />;
  });
}

function Skyline({ fill, y, step }) {
  return Array.from({ length: 17 }, (_, i) => {
    const h = 20 + (1 + Math.sin(i * 4.72)) * 28;
    return <g key={i} transform={`translate(${i * step} ${y - h})`}>
      <path fill={fill} d={`M0 0h${step + 1}v160H0Z M4 0v-9h1v9Z`} />
      <path stroke="#ffdf8b" strokeWidth="2" d="M3 6h3m1 6h3m-7 7h3" />
    </g>;
  });
}

export function Cover({ song, thumbnail = false }) {
  const uid = useId();
  const [sky, haze, sun, back, mid, front] = paletteFor(song.id);
  const water = song.id === 'gio-bien';
  const city = song.id === 'pho-dem' || song.id === 'nang-san-thuong';
  return <svg className="cover" aria-hidden="true" viewBox="0 0 200 200">
    <defs>
      <linearGradient id={uid} x2="0" y2="1">
        <stop stopColor={sky} /><stop offset=".67" stopColor={haze} />
      </linearGradient>
      {!thumbnail && <filter id={uid + '-noise'}>
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" stitchTiles="stitch" />
      </filter>}
    </defs>
    <rect width="200" height="200" fill={`url(#${uid})`} />
    <circle cx={city ? 98 : 129} cy="74" r={city ? 46 : 32} fill={sun} />
    {city ? <>
      <Skyline fill={back} y={154} step={13} />
      <Skyline fill={mid} y={184} step={18} />
      <Skyline fill={front} y={211} step={24} />
    </> : <>
      <path fill={back} d="M0 75L40 98 56 94 96 112 135 89 148 92 200 64V200H0Z" />
      <path fill={mid} d="M0 85L48 123 81 132 118 124 148 103 180 100 200 85V200H0Z" />
      {water ? <>
        <path fill={back} d="M0 126H200V200H0Z" />
        <path fill={sun} d="M52 139l24-49v49zM79 106l16 33H79zM45 142h54l-11 6H54z" />
        <path stroke={haze} strokeWidth="2" d="M99 133h55m-28 6h33m-55 7h39m-81 8h75m-95 6h31m25 8h27m-12 10h39" />
      </> : <>
        <Forest fill={mid} step={6} y={139} />
        <Forest fill={front} step={14} y={184} />
      </>}
      <path d="M38 55q7 1 10 6q3-5 9-5M67 45q4 0 7 4q3-4 7-4" stroke={front} strokeWidth="2" fill="none" />
    </>}
    {song.id === 'mua-dau-mua' && Array.from({ length: 140 }, (_, i) =>
      <path key={i} d={`M${i * 79 % 206} ${i * i % 199}l-4 10`} stroke="#fff" opacity=".18" />)}
    {!thumbnail && <rect width="200" height="200" opacity=".18" filter={`url(#${uid}-noise)`} />}
  </svg>;
}
