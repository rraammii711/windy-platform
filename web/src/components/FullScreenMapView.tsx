import React from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FullScreenMapView: React.FC = () => {
  const { lang, setActiveTab } = useApp();
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="relative w-full h-[calc(100vh-6rem)] md:h-[calc(100vh-5rem)] flex flex-col bg-[#050E1D]">
      {/* Top Floating Action Bar */}
      <div className="absolute top-3 right-3 left-3 z-30 flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-slate-900/85 hover:bg-slate-900 backdrop-blur-md border border-sky-400/30 px-4 py-2 text-xs font-bold text-white shadow-xl transition-all"
        >
          <BackIcon className="w-4 h-4 text-sky-400" />
          <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
        </button>

        <div className="pointer-events-auto bg-slate-900/85 backdrop-blur-md border border-sky-400/30 px-3 py-1.5 rounded-full text-[11px] font-bold text-sky-300 shadow-xl">
          {isAr ? 'خريطة رادار الطقس الحي' : 'Live Weather Radar Map'}
        </div>
      </div>

      {/* iframe for map.html */}
      <iframe
        src="/map.html"
        title="خريطة رادار طقس اليمن"
        className="w-full h-full border-0"
        allow="geolocation"
      />
    </div>
  );
};
