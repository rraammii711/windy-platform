import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Compass, Eye, Pause, Play, RotateCcw} from 'lucide-react';
import type {HeritageSeasonId, MoonPhaseInfo, ShibamiStar} from '../../types/weather';
import {formatMmDdAr} from '../../utils/heritageCalendarLogic';
import {MoonDiscSvg} from './LunarPhaseVisual';

interface AnnualStarWheelProps {
  stars: ShibamiStar[];
  activeStarId: string;
  nextStarId: string;
  selectedStarId: string;
  onSelectStar: (star: ShibamiStar) => void;
  onOpenStarDetail: (star: ShibamiStar) => void;
  moon: MoonPhaseInfo;
  dayInStar: number;
  countdownToNext: number;
  compact?: boolean;
}

const SEASON_WHEEL_COLORS: Record<HeritageSeasonId, {fill: string; label: string}> = {
  winter: {fill: '#1D334A', label: 'الشتاء'},
  spring: {fill: '#52664A', label: 'الربيع'},
  summer: {fill: '#A87945', label: 'الصيف'},
  autumn: {fill: '#795238', label: 'الخريف'},
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
) {
  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, endAngle);
  const p3 = polarToCartesian(cx, cy, innerR, endAngle);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const AnnualStarWheel: React.FC<AnnualStarWheelProps> = ({
  stars,
  activeStarId,
  nextStarId,
  selectedStarId,
  onSelectStar,
  onOpenStarDetail,
  moon,
  dayInStar,
  countdownToNext,
  compact = false,
}) => {
  const orderedStars = useMemo(
    () => [...stars].sort((a, b) => a.orderIndex - b.orderIndex),
    [stars],
  );

  const activeIdx = Math.max(
    0,
    orderedStars.findIndex((s) => s.id === activeStarId),
  );
  const sliceDeg = 360 / Math.max(1, orderedStars.length);

  // Align active star at top (0 deg) by default
  const defaultRotationForActive = -(activeIdx * sliceDeg + sliceDeg / 2);

  const [rotationDeg, setRotationDeg] = useState<number>(defaultRotationForActive);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [spinSpeed, setSpinSpeed] = useState<'slow' | 'medium'>('slow');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<{
    dragging: boolean;
    startPointerAngle: number;
    startRotation: number;
    moved: boolean;
  }>({
    dragging: false,
    startPointerAngle: 0,
    startRotation: 0,
    moved: false,
  });

  useEffect(() => {
    setRotationDeg(defaultRotationForActive);
  }, [defaultRotationForActive]);

  useEffect(() => {
    if (!autoSpin) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const step = spinSpeed === 'slow' ? 0.18 : 0.45;
    const id = window.setInterval(() => {
      setRotationDeg((prev) => prev + step);
    }, 50);
    return () => window.clearInterval(id);
  }, [autoSpin, spinSpeed]);

  const getPointerAngle = (clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement)?.closest('[data-star-sector="true"]')) {
      // still allow drag if user moves cursor
    }
    const angle = getPointerAngle(e.clientX, e.clientY);
    dragStateRef.current = {
      dragging: true,
      startPointerAngle: angle,
      startRotation: rotationDeg,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStateRef.current.dragging) return;
    const angle = getPointerAngle(e.clientX, e.clientY);
    let delta = angle - dragStateRef.current.startPointerAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    if (Math.abs(delta) > 2) {
      dragStateRef.current.moved = true;
      setAutoSpin(false);
      setRotationDeg(dragStateRef.current.startRotation + delta);
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  const focusedStar =
    orderedStars.find((s) => s.id === selectedStarId) ||
    orderedStars[activeIdx] ||
    orderedStars[0];

  return (
    <div className="rounded-3xl bg-[#152435] text-[#F0E5CD] border border-[#C5A46D]/35 p-4 sm:p-6 shadow-xl relative overflow-hidden">
      {/* Subtle Shibami geometric background corners */}
      <div className="heritage-shibam-pattern absolute inset-0 pointer-events-none opacity-45" />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Top Wheel Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C5A46D]">
              <Compass className="w-3.5 h-3.5" />
              دائرة النجوم السنوية الشبامية (28 نجماً)
            </span>
            <p className="text-[11px] text-[#D6BD94] mt-0.5">
              اسحب الدائرة للتدوير أو اضغط على أي نجم لعرض خصائصه
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-white/10 hover:bg-white/15 border border-[#C5A46D]/30 px-2.5 py-1 text-[11px] font-bold text-[#F0E5CD] transition-colors"
            >
              {autoSpin ? <Pause className="w-3.5 h-3.5 text-[#C5A46D]" /> : <Play className="w-3.5 h-3.5 text-[#C5A46D]" />}
              <span>{autoSpin ? 'إيقاف' : 'تدوير'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSpinSpeed((s) => (s === 'slow' ? 'medium' : 'slow'))}
              className="min-h-[34px] rounded-xl bg-white/10 hover:bg-white/15 border border-[#C5A46D]/25 px-2.5 py-1 text-[11px] font-bold text-[#D6BD94] transition-colors"
            >
              {spinSpeed === 'slow' ? 'بطيء' : 'متوسط'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoSpin(false);
                setRotationDeg(defaultRotationForActive);
                if (orderedStars[activeIdx]) {
                  onSelectStar(orderedStars[activeIdx]);
                }
              }}
              className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-[#A87945] hover:bg-[#8E6538] px-2.5 py-1 text-[11px] font-bold text-[#F0E5CD] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>العودة لليوم</span>
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${compact ? '' : 'xl:grid-cols-12'} gap-5 items-center`}>
          {/* SVG Astrolabe Wheel */}
          <div className={`${compact ? '' : 'xl:col-span-7'} flex justify-center`}>
            <div className="relative w-full max-w-[460px] aspect-square select-none">
              <svg
                ref={svgRef}
                viewBox="0 0 560 560"
                className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
                data-testid="annual-star-wheel-svg"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                role="img"
                aria-label="دائرة النجوم الشبامية السنوية التفاعلية"
              >
                <defs>
                  <radialGradient id="brassRingGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="72%" stopColor="#152435" />
                    <stop offset="88%" stopColor="#34251B" />
                    <stop offset="96%" stopColor="#A87945" />
                    <stop offset="100%" stopColor="#C5A46D" />
                  </radialGradient>
                </defs>

                {/* Outer Brass Astrolabe Frame */}
                <circle cx="280" cy="280" r="274" fill="url(#brassRingGrad)" stroke="#C5A46D" strokeWidth="2.5" />
                <circle cx="280" cy="280" r="258" fill="#101D2B" stroke="#A87945" strokeOpacity="0.6" strokeWidth="1" />

                {/* Top Fixed Brass Pointer */}
                <polygon points="280,10 272,27 288,27" fill="#C5A46D" stroke="#34251B" strokeWidth="1" />

                {/* Rotating 28-Star Track + Seasonal Outer Arcs */}
                <g transform={`rotate(${rotationDeg.toFixed(2)} 280 280)`}>
                  {/* 4 Seasonal Outer Ring Arcs */}
                  {orderedStars.map((star, idx) => {
                    const startAngle = idx * sliceDeg;
                    const endAngle = (idx + 1) * sliceDeg;
                    const seasonColor = SEASON_WHEEL_COLORS[star.seasonId]?.fill || '#34251B';
                    const isActive = star.id === activeStarId;
                    const isSelected = star.id === selectedStarId;
                    const isNext = star.id === nextStarId;
                    const isPast = idx < activeIdx;

                    let sectorFill = '#192B3F';
                    let strokeColor = 'rgba(197, 164, 109, 0.32)';
                    let textFill = '#F0E5CD';

                    if (isActive) {
                      sectorFill = '#A87945';
                      strokeColor = '#F0E5CD';
                      textFill = '#152435';
                    } else if (isSelected) {
                      sectorFill = '#795238';
                      strokeColor = '#C5A46D';
                      textFill = '#F0E5CD';
                    } else if (isNext) {
                      sectorFill = '#2B3F54';
                      strokeColor = '#D6BD94';
                      textFill = '#F0E5CD';
                    } else if (isPast) {
                      sectorFill = '#132130';
                      strokeColor = 'rgba(214, 189, 148, 0.2)';
                      textFill = '#A69578';
                    }

                    const midAngle = startAngle + sliceDeg / 2;
                    const labelPos = polarToCartesian(280, 280, 193, midAngle);
                    const numPos = polarToCartesian(280, 280, 144, midAngle);

                    // Radial orientation readable around the circle
                    const rotateText =
                      midAngle > 90 && midAngle < 270 ? midAngle + 180 : midAngle;

                    return (
                      <g
                        key={star.id}
                        data-star-sector="true"
                        className="cursor-pointer"
                        onClick={() => {
                          if (!dragStateRef.current.moved) {
                            onSelectStar(star);
                          }
                        }}
                      >
                        {/* Outer Season Color Band */}
                        <path
                          d={describeAnnularSector(280, 280, 240, 255, startAngle + 0.3, endAngle - 0.3)}
                          fill={seasonColor}
                          opacity={isActive ? 1 : 0.78}
                        />
                        {/* Main Star Sector */}
                        <path
                          d={describeAnnularSector(280, 280, 128, 238, startAngle + 0.35, endAngle - 0.35)}
                          fill={sectorFill}
                          stroke={strokeColor}
                          strokeWidth={isActive || isSelected ? 1.8 : 0.8}
                        />
                        {/* Star Name */}
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          fill={textFill}
                          fontSize="10.2"
                          fontWeight={isActive || isSelected ? '800' : '600'}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${rotateText - 90} ${labelPos.x} ${labelPos.y})`}
                        >
                          {star.nameAr}
                        </text>
                        {/* Star Index */}
                        <text
                          x={numPos.x}
                          y={numPos.y}
                          fill={isActive ? '#F0E5CD' : '#C5A46D'}
                          fontSize="8.5"
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          opacity={isPast && !isSelected ? 0.6 : 0.95}
                        >
                          {star.orderIndex}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Inner Medallion Brass Rings */}
                <circle cx="280" cy="280" r="126" fill="#101D2B" stroke="#C5A46D" strokeWidth="2" />
                <circle cx="280" cy="280" r="118" fill="none" stroke="#A87945" strokeOpacity="0.4" strokeDasharray="3 3" />
              </svg>

              {/* Center Live Moon & Active Star Overlay */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <MoonDiscSvg ageDays={moon.ageDays} size={58} />
                <span className="text-[10px] font-bold text-[#C5A46D] mt-1">
                  نجم اليوم الشبامي
                </span>
                <span className="font-heritage text-lg sm:text-xl font-bold text-[#F0E5CD] leading-tight">
                  {orderedStars[activeIdx]?.nameAr}
                </span>
                <span className="text-[10px] text-[#D6BD94] tabular-nums">
                  اليوم {dayInStar} من {orderedStars[activeIdx]?.durationDays} · القادم خلال {countdownToNext} ي
                </span>
              </div>
            </div>
          </div>

          {/* Selected Star Quick Summary Panel */}
          {focusedStar && (
            <div className={`${compact ? '' : 'xl:col-span-5'} rounded-2xl bg-[#101D2B]/90 border border-[#C5A46D]/30 p-5 space-y-4`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-[#C5A46D]">
                    {focusedStar.id === activeStarId
                      ? 'النجم الحالي على المدار'
                      : focusedStar.id === nextStarId
                        ? 'النجم القادم'
                        : `نجم رقم ${focusedStar.orderIndex} من 28`}
                  </span>
                  <h3 className="font-heritage text-2xl font-bold text-[#F0E5CD] mt-0.5 flex items-center gap-2">
                    <span className="text-[#C5A46D]">{focusedStar.symbol}</span>
                    <span>{focusedStar.nameAr}</span>
                  </h3>
                  <p className="text-xs text-[#D6BD94] mt-0.5">{focusedStar.seasonAr}</p>
                </div>

                <div className="rounded-xl bg-[#795238]/40 border border-[#C5A46D]/30 px-3 py-1.5 text-center shrink-0">
                  <div className="text-[10px] text-[#D6BD94]">المدة</div>
                  <div className="text-sm font-extrabold text-[#F0E5CD] tabular-nums">
                    {focusedStar.durationDays} يوماً
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white/5 border border-[#C5A46D]/15 p-2.5">
                  <div className="text-[10px] text-[#D6BD94]">تاريخ الدخول</div>
                  <div className="font-bold text-[#F0E5CD] mt-0.5">
                    {formatMmDdAr(focusedStar.startMmDd)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/5 border border-[#C5A46D]/15 p-2.5">
                  <div className="text-[10px] text-[#D6BD94]">تاريخ الخروج</div>
                  <div className="font-bold text-[#F0E5CD] mt-0.5">
                    {formatMmDdAr(focusedStar.endMmDd)}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#F0E5CD]/90 leading-relaxed">
                {focusedStar.climateSummaryAr}
              </p>

              <div className="rounded-xl bg-[#34251B]/55 border border-[#C5A46D]/20 p-3">
                <div className="text-[10px] font-bold text-[#C5A46D] mb-1">مثل حضرمي مرتبط</div>
                <p className="font-heritage text-sm text-[#F0E5CD] leading-relaxed">
                  {focusedStar.proverbs[0]?.textAr}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2 text-[10px] text-[#D6BD94]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#A87945]" /> الحالي
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#2B3F54] border border-[#D6BD94]/50" /> القادم
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#52664A]" /> الربيع
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStarDetail(focusedStar)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#C5A46D] hover:bg-[#D6BD94] text-[#152435] px-4 py-2 text-xs font-extrabold transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>فتح صفحة النجم الكاملة</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
