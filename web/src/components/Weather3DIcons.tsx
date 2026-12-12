import React, {useId} from 'react';
import {classifyWmoCode} from '../utils/weatherLogic';

export const Hero3DWeatherIcon: React.FC<{
  code: number | null | undefined;
  isDay?: boolean;
  className?: string;
}> = ({code, isDay = true, className = 'w-20 h-20'}) => {
  const uid = useId().replace(/:/g, '');
  const hasCode = typeof code === 'number' && Number.isFinite(code);
  const {category} = classifyWmoCode(code);

  const isRain = hasCode && (category === 'rain' || category === 'drizzle' || category === 'thunderstorm');
  const isStorm = hasCode && category === 'thunderstorm';
  const showSun = hasCode && isDay && (category === 'clear' || category === 'partly-cloudy');
  const showMoon = hasCode && !isDay && (category === 'clear' || category === 'partly-cloudy');

  return (
    <svg viewBox="0 0 96 96" className={`${className} animate-float-3d`} aria-hidden="true">
      <defs>
        <radialGradient id={`h-sun-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF8BC" />
          <stop offset="55%" stopColor="#FFB547" />
          <stop offset="100%" stopColor="#E67E12" />
        </radialGradient>
        <linearGradient id={`h-moon-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#F8FCFF" />
          <stop offset="100%" stopColor="#A9D9F7" />
        </linearGradient>
        <linearGradient id={`h-cloud-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#EBF7FF" />
          <stop offset="100%" stopColor="#C1E3F8" />
        </linearGradient>
        <linearGradient id={`h-drop-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#99EBFF" />
          <stop offset="100%" stopColor="#13B9F4" />
        </linearGradient>
        <filter id={`h-shadow-${uid}`} x="-20%" y="-20%" width="145%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#042C47" floodOpacity="0.28" />
        </filter>
      </defs>

      {showSun && (
        <g filter={`url(#h-shadow-${uid})`}>
          <circle
            cx={category === 'clear' ? 48 : 34}
            cy={category === 'clear' ? 46 : 34}
            r={category === 'clear' ? 23 : 17}
            fill={`url(#h-sun-${uid})`}
          />
          <circle
            cx={category === 'clear' ? 40 : 28}
            cy={category === 'clear' ? 37 : 27}
            r={category === 'clear' ? 7 : 5}
            fill="#FFFFFF"
            fillOpacity="0.48"
          />
        </g>
      )}

      {showMoon && (
        <g filter={`url(#h-shadow-${uid})`}>
          <path
            d="M55 21c-10.5 2-18 11.4-17.2 22.1 0.8 10.6 9.8 18.8 20.4 18.6 5.2-.1 9.9-2.1 13.5-5.4-9.7 1.3-18.7-5.6-20-15.4-1.1-8.2 3.4-16 10.7-19.5-2.4-.6-4.9-.8-7.4-.4z"
            transform={category === 'clear' ? 'translate(-6, 4) scale(1.06)' : 'translate(-18, -2) scale(0.86)'}
            fill={`url(#h-moon-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          <circle
            cx={category === 'clear' ? 46 : 29}
            cy={category === 'clear' ? 49 : 36}
            r="2.4"
            fill="#FFFFFF"
            fillOpacity="0.4"
          />
          <circle
            cx={category === 'clear' ? 67 : 49}
            cy={category === 'clear' ? 28 : 22}
            r="2"
            fill="#FFF7AE"
          />
          <circle
            cx={category === 'clear' ? 73 : 56}
            cy={category === 'clear' ? 39 : 30}
            r="1.3"
            fill="#FFFFFF"
            fillOpacity="0.85"
          />
        </g>
      )}

      {category !== 'clear' && (
        <g filter={`url(#h-shadow-${uid})`}>
          <path
            d="M25 66h45c9.4 0 17-7.2 17-16.2 0-8.2-6.3-15-14.6-16C69.6 22.8 59.8 15 48 15c-13.6 0-24.8 10.5-25.6 24-1.3-.3-2.6-.5-4-.5-9.5 0-17.2 7.4-17.2 16.5 0 6.2 4.1 11 10.3 11H25z"
            transform="translate(8, 10) scale(0.84)"
            fill={`url(#h-cloud-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />
          <path
            d="M32 31c6-6 17-7 25-2"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeOpacity="0.82"
          />
        </g>
      )}

      {isRain && (
        <g filter={`url(#h-shadow-${uid})`}>
          <path d="M33 69c0 0-4.2 5.4-4.2 8.2a4.2 4.2 0 0 0 8.4 0C37.2 74.4 33 69 33 69z" fill={`url(#h-drop-${uid})`} />
          <path d="M49 71c0 0-4.2 5.4-4.2 8.2a4.2 4.2 0 0 0 8.4 0C53.2 76.4 49 71 49 71z" fill={`url(#h-drop-${uid})`} />
          <path d="M64 68c0 0-3.8 4.8-3.8 7.3a3.8 3.8 0 0 0 7.6 0C67.8 72.8 64 68 64 68z" fill={`url(#h-drop-${uid})`} />
        </g>
      )}

      {isStorm && (
        <polygon
          points="51,54 41,69 49,69 45,83 61,65 53,65"
          fill="#FFB547"
          stroke="#FFF6D1"
          strokeWidth="1.2"
          filter={`url(#h-shadow-${uid})`}
        />
      )}
    </svg>
  );
};
