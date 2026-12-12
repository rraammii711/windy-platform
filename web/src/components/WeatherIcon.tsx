import React, {useId} from 'react';
import {classifyWmoCode} from '../utils/weatherLogic';

export const WeatherIcon: React.FC<{
  code: number | null | undefined;
  isDay?: boolean;
  className?: string;
}> = ({code, isDay = true, className = 'w-8 h-8'}) => {
  const uid = useId().replace(/:/g, '');
  const hasCode = typeof code === 'number' && Number.isFinite(code);
  const {category} = classifyWmoCode(code);

  const sunGrad = `sun-${uid}`;
  const cloudGrad = `cloud-${uid}`;
  const moonGrad = `moon-${uid}`;

  const renderSun = (cx: number, cy: number, r: number, withRays = true) => (
    <g>
      {withRays &&
        Array.from({length: 8}).map((_, idx) => {
          const angle = (idx * 45 * Math.PI) / 180;
          const x1 = cx + Math.cos(angle) * (r + 3.5);
          const y1 = cy + Math.sin(angle) * (r + 3.5);
          const x2 = cx + Math.cos(angle) * (r + 8);
          const y2 = cy + Math.sin(angle) * (r + 8);
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fbbf24"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          );
        })}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${sunGrad})`} />
    </g>
  );

  const renderCloud = (offsetY = 0, scale = 1, opacity = 1) => (
    <g transform={`translate(0, ${offsetY}) scale(${scale})`} opacity={opacity}>
      <path
        d="M20 50h26c6.1 0 11-4.7 11-10.5 0-5.4-4.2-9.8-9.6-10.4C45.9 21.8 39.4 17 31.8 17c-8.6 0-15.6 6.7-15.9 15.1C11.4 33.1 8 37.1 8 41.8 8 46.4 12.1 50 20 50z"
        fill={`url(#${cloudGrad})`}
      />
    </g>
  );

  const renderMoon = (cx = 32, cy = 32, scale = 1) => (
    <g transform={`translate(${cx - 32 * scale}, ${cy - 32 * scale}) scale(${scale})`}>
      <path
        d="M41.5 39.2c-9.1 0-16.5-7.4-16.5-16.5 0-3.4 1-6.6 2.8-9.2-7.8 1.8-13.6 8.8-13.6 17.2 0 9.8 7.9 17.7 17.7 17.7 6.8 0 12.7-3.8 15.6-9.5-1.9.2-3.9.3-6 .3z"
        fill={`url(#${moonGrad})`}
      />
    </g>
  );

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} drop-shadow-[0_4px_10px_rgba(15,23,42,0.22)]`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={sunGrad} cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
        <linearGradient id={cloudGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#eef4fb" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={moonGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      {!hasCode && renderCloud(5, 0.96, 0.55)}

      {hasCode && category === 'clear' && (isDay ? renderSun(32, 32, 14, true) : renderMoon(32, 32, 1.05))}

      {hasCode && category === 'partly-cloudy' && (
        <>
          {isDay ? renderSun(26, 25, 11.5, true) : renderMoon(26, 24, 0.78)}
          {renderCloud(4, 0.96)}
        </>
      )}

      {hasCode && category === 'cloudy' && (
        <>
          <g transform="translate(8, -4) scale(0.75)" opacity="0.72">
            {renderCloud(0, 1)}
          </g>
          {renderCloud(5, 0.96)}
        </>
      )}

      {hasCode && category === 'fog' && (
        <>
          {renderCloud(-2, 0.9, 0.92)}
          <line x1="12" y1="50" x2="52" y2="50" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="18" y1="57" x2="46" y2="57" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      {hasCode && (category === 'drizzle' || category === 'rain') && (
        <>
          {renderCloud(-3, 0.94)}
          <g stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round">
            <line x1="22" y1="50" x2="19" y2="57" />
            <line x1="32" y1="50" x2="29" y2="59" />
            <line x1="42" y1="50" x2="39" y2="57" />
            {category === 'rain' && (
              <>
                <line x1="27" y1="55" x2="25" y2="61" />
                <line x1="37" y1="55" x2="35" y2="61" />
              </>
            )}
          </g>
        </>
      )}

      {hasCode && category === 'thunderstorm' && (
        <>
          {renderCloud(-4, 0.94)}
          <polygon points="34,42 25,54 31,54 28,62 40,49 34,49" fill="#facc15" />
          <g stroke="#7dd3fc" strokeWidth="2.8" strokeLinecap="round">
            <line x1="20" y1="50" x2="17" y2="57" />
            <line x1="44" y1="50" x2="41" y2="57" />
          </g>
        </>
      )}
    </svg>
  );
};

export const BrandSkyLogo: React.FC<{className?: string}> = ({className = 'w-16 h-12'}) => (
  <svg viewBox="0 0 88 56" className={className} aria-hidden="true">
    {/* Rising Golden Sun behind Cloud */}
    <g stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round">
      <line x1="59" y1="6" x2="59" y2="11" />
      <line x1="71" y1="10" x2="67.5" y2="13.5" />
      <line x1="77" y1="22" x2="72" y2="22" />
      <line x1="47" y1="10" x2="50.5" y2="13.5" />
      <line x1="74" y1="32" x2="70" y2="30" />
    </g>
    <path
      d="M47 26a12 12 0 1 1 21 8"
      fill="none"
      stroke="#fbbf24"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Clean White Cloud Outline */}
    <path
      d="M21 48h41c6.6 0 12-5.2 12-11.6 0-5.8-4.4-10.6-10.1-11.4C62.1 17 55 11.5 46.5 11.5c-9.4 0-17.1 7.2-17.7 16.4-.8-.2-1.7-.3-2.6-.3-6.7 0-12.2 5.2-12.2 11.7 0 4.8 3 8.7 7 8.7z"
      fill="rgba(255,255,255,0.08)"
      stroke="#ffffff"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
