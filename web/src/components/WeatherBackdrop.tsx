import React from 'react';

interface Props {
  weatherCode?: number;
  isDay?: boolean;
  theme: 'light' | 'dark';
  isCoastal?: boolean;
  isHubMode?: boolean;
}

export const WeatherBackdrop: React.FC<Props> = ({
  weatherCode = 0,
  isDay = true,
  theme,
  isCoastal = false,
  isHubMode = false,
}) => {
  if (isHubMode) {
    return (
      <div
        aria-hidden="true"
        data-testid="hub-backdrop"
        className={`pointer-events-none fixed inset-0 -z-10 transition-colors duration-500 ${
          theme === 'dark' ? 'bg-[#081B33]' : 'bg-[#F5F9FC]'
        }`}
      />
    );
  }

  const isRainOrStorm = weatherCode >= 51;
  const isDark = theme === 'dark';

  return (
    <div
      aria-hidden="true"
      data-testid="royal-backdrop"
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b transition-colors duration-700 ${
        isDark
          ? isRainOrStorm
            ? 'from-[#030B18] via-[#06142A] to-[#091E3C]'
            : 'from-[#040E1F] via-[#071833] to-[#0B234A]'
          : isRainOrStorm
            ? 'from-[#E5EDF6] via-[#DCE7F4] to-[#D1DFEE]'
            : 'from-[#F2F7FC] via-[#E8F1FA] to-[#DCE8F6]'
      }`}
    >
      {/* Atmospheric Horizon & Sunlight / Moonlight Diffusion */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          backgroundImage: isDark
            ? isCoastal
              ? 'radial-gradient(ellipse 86% 48% at 50% -8%, rgba(14, 165, 233, 0.22), rgba(2, 132, 199, 0.08) 46%, transparent 76%), radial-gradient(circle at 15% 88%, rgba(20, 184, 166, 0.12), transparent 52%), radial-gradient(circle at 88% 82%, rgba(56, 189, 248, 0.1), transparent 48%)'
              : 'radial-gradient(ellipse 86% 48% at 50% -8%, rgba(56, 189, 248, 0.2), rgba(29, 78, 216, 0.08) 46%, transparent 76%), radial-gradient(circle at 18% 86%, rgba(14, 165, 233, 0.1), transparent 52%), radial-gradient(circle at 86% 78%, rgba(229, 193, 122, 0.06), transparent 48%)'
            : isDay && !isRainOrStorm
              ? 'radial-gradient(ellipse 88% 52% at 50% -8%, rgba(255, 255, 255, 0.92), rgba(186, 230, 253, 0.35) 48%, transparent 76%), radial-gradient(circle at 14% 88%, rgba(56, 189, 248, 0.12), transparent 54%), radial-gradient(circle at 86% 80%, rgba(253, 230, 138, 0.16), transparent 50%)'
              : 'radial-gradient(ellipse 88% 52% at 50% -8%, rgba(224, 242, 254, 0.78), rgba(148, 163, 184, 0.18) 48%, transparent 76%), radial-gradient(circle at 14% 88%, rgba(14, 165, 233, 0.1), transparent 54%)',
        }}
      />

      {/* Precision Meteorological Coordinate Grid & Contour Texture */}
      <div
        className={`atmos-grid-pattern absolute inset-0 ${
          isDark ? 'opacity-35' : 'opacity-45'
        }`}
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 50% 35%, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 68%, rgba(0,0,0,0.95) 100%)',
          maskImage:
            'radial-gradient(circle at 50% 35%, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.75) 68%, rgba(0,0,0,0.95) 100%)',
        }}
      />

      {/* Subtle Horizon Hairline & Soft Depth Vignette */}
      <div
        className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
          isDark ? 'via-sky-400/35' : 'via-sky-500/30'
        } to-transparent`}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(circle at 50% 42%, transparent 52%, rgba(2, 6, 18, 0.42) 100%)'
            : 'radial-gradient(circle at 50% 42%, transparent 55%, rgba(11, 35, 74, 0.06) 100%)',
        }}
      />
    </div>
  );
};
