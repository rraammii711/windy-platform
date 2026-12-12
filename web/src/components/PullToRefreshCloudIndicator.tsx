import React from 'react';
import {AlertCircle, CheckCircle2} from 'lucide-react';
import type {Language} from '../types/weather';
import type {PullToRefreshPhase} from '../utils/pullToRefreshLogic';

interface PullToRefreshCloudIndicatorProps {
  phase: PullToRefreshPhase;
  pullPx: number;
  progress: number;
  cityName: string;
  isOffline?: boolean;
  errorMessage?: string | null;
  statusDetail?: string | null;
  lang: Language;
}

export const PullToRefreshCloudIndicator: React.FC<PullToRefreshCloudIndicatorProps> = ({
  phase,
  pullPx,
  progress,
  cityName,
  isOffline = false,
  errorMessage,
  statusDetail,
  lang,
}) => {
  const visible = phase !== 'idle' || pullPx > 4;
  if (!visible) return null;

  const isRefreshing = phase === 'refreshing';
  const isReady = phase === 'ready';
  const isSuccess = phase === 'success';
  const isError = phase === 'error';

  const translateY =
    isRefreshing || isSuccess || isError
      ? 0
      : Math.max(-28, Math.min(18, pullPx * 0.42 - 22));

  const label = isRefreshing
    ? lang === 'ar'
      ? `جارٍ تحديث طقس ${cityName}...`
      : `Refreshing ${cityName}...`
    : isReady
      ? lang === 'ar'
        ? `أفلت لتحديث طقس ${cityName}`
        : `Release to refresh ${cityName}`
      : isSuccess
        ? statusDetail ||
          (lang === 'ar' ? `تم تحديث طقس ${cityName}` : `${cityName} weather updated`)
        : isError
          ? errorMessage ||
            (lang === 'ar'
              ? 'تعذر تحديث الطقس — تم الاحتفاظ بالبيانات الحالية'
              : 'Refresh failed — keeping previous weather data')
          : lang === 'ar'
            ? 'اسحب للأسفل لتحديث الطقس'
            : 'Pull down to refresh';

  const borderTone = isError
    ? 'border-rose-300/60 bg-rose-950/92'
    : isSuccess
      ? 'border-emerald-300/60 bg-[#08223C]/92'
      : isReady || isRefreshing
        ? 'border-[#FDE047]/70 bg-[#091E42]/92'
        : 'border-[#E5C17A]/45 bg-[#091E42]/86';

  const topPositionClass = isOffline
    ? 'top-[calc(3.5rem+env(safe-area-inset-top,0px))] md:top-[7.25rem]'
    : 'top-[calc(0.75rem+env(safe-area-inset-top,0px))] md:top-20';

  return (
    <div
      data-testid="ptr-indicator"
      data-phase={phase}
      role="status"
      aria-live="polite"
      style={{
        transform: `translate3d(0, ${translateY}px, 0)`,
        opacity: isRefreshing || isSuccess || isError ? 1 : Math.min(1, Math.max(0.25, progress * 1.15)),
      }}
      className={`pointer-events-none fixed ${topPositionClass} inset-x-0 z-[75] flex justify-center px-4 transition-all duration-200 ease-out`}
    >
      <div
        className={`inline-flex items-center gap-2.5 max-w-[92vw] sm:max-w-md rounded-full backdrop-blur-2xl border px-3.5 py-2 text-white shadow-[0_14px_34px_rgba(3,12,32,0.58)] ${borderTone}`}
      >
        {/* Cloud + Golden Lightning Emblem matching Hero Card */}
        <div className="relative w-8 h-7 shrink-0 flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 44 36"
            className={`w-8 h-7 overflow-visible ${isRefreshing ? 'animate-pulse' : ''}`}
          >
            <defs>
              <linearGradient id="ptr-cloud-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
                <stop offset="100%" stopColor="rgba(56,189,248,0.22)" />
              </linearGradient>
              <linearGradient id="ptr-bolt-fill" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="50%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <path
              d="M11 25 C6 25, 4 21, 5 17 C6 13, 9 11, 12 10 C13 5, 18 3, 23 5 C27 3, 33 5, 35 10 C39 11, 41 15, 40 20 C39 24, 36 25, 32 25 Z"
              fill="url(#ptr-cloud-fill)"
              stroke={isReady || isRefreshing ? '#FDE047' : 'rgba(229,193,122,0.85)'}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {isSuccess ? null : isError ? null : (
              <path
                d="M23 19 L18 26 L22 26 L19 34 L28 24 L24 24 L27 19 Z"
                fill="url(#ptr-bolt-fill)"
                stroke="#FFFBEB"
                strokeWidth="0.8"
                strokeLinejoin="round"
                style={{
                  transformOrigin: '22px 25px',
                  transform: isRefreshing
                    ? 'scale(1.06)'
                    : `scale(${0.72 + progress * 0.34})`,
                  opacity: isRefreshing ? 1 : 0.55 + progress * 0.45,
                }}
                className={isRefreshing || isReady ? 'animate-hero-bolt' : ''}
              />
            )}
          </svg>
          {isSuccess && (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 absolute -bottom-0.5 -end-0.5 drop-shadow" />
          )}
          {isError && (
            <AlertCircle className="w-4 h-4 text-rose-300 absolute -bottom-0.5 -end-0.5 drop-shadow" />
          )}
          {isRefreshing && (
            <span
              aria-hidden="true"
              className="absolute -inset-0.5 rounded-full border-2 border-transparent border-t-[#FDE047] border-e-sky-300/80 animate-spin"
            />
          )}
        </div>

        <span className="text-xs font-extrabold tracking-tight truncate [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
          {label}
        </span>

        {!isRefreshing && !isSuccess && !isError && (
          <span
            aria-hidden="true"
            className="text-[10px] font-mono font-bold text-[#FDE047] tabular-nums shrink-0"
          >
            {Math.round(progress * 100)}%
          </span>
        )}
      </div>
    </div>
  );
};
