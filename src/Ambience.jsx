import { Music, Music2 } from 'lucide-react';

// Stable positions and negative delays keep the scene continuous across navigation.
const lights = Array.from({ length: 44 }, (_, i) => ({
  left: ((i * 61.8 + 3) % 100) + '%',
  top: ((i * 37 + i * i * 3 + 9) % 101) + '%',
  '--size': 1.5 + (i % 4) * 0.7 + 'px',
  '--drift': 14 + (i % 7) * 5 + 'px',
  animationDuration: 12 + (i % 9) * 2 + 's',
  animationDelay: -((i * 7) % 23) + 's',
}));

function Equalizer() {
  return (
    <span className="ambient-eq">
      {[6, 13, 8, 21, 34, 19, 27, 11, 16, 8, 4].map((height, i) => (
        <i key={i} style={{ height, animationDelay: -i * 0.37 + 's' }} />
      ))}
    </span>
  );
}

export default function Ambience() {
  return (
    <div className="ambience" aria-hidden="true">
      <svg className="soundscape" viewBox="0 0 1440 320" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="spectrum">
            <stop stopColor="#a476ff" />
            <stop offset=".36" stopColor="#9857ff" stopOpacity=".2" />
            <stop offset=".65" stopColor="#8172ff" />
            <stop offset="1" stopColor="#45ceff" />
          </linearGradient>
        </defs>
        <g stroke="url(#spectrum)" strokeWidth=".9">
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={`M-20 ${50 + i * 9} C260 ${310 - i * 7} 370 ${100 + i * 6} 620 ${186 + i * 4} S970 ${370 - i * 15} 1200 ${160 + i * 5} S1420 ${25 + i * 7} 1500 ${70 + i * 9}`}
            />
          ))}
        </g>
      </svg>
      <div className="lights">
        {lights.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
      <div className="accents">
        <Music2 />
        <Music />
        <Music2 />
        <Music />
        <Music2 />
        <Equalizer />
        <Equalizer />
      </div>
    </div>
  );
}
