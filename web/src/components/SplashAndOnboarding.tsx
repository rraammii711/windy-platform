import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, ArrowLeft, ArrowRight, CheckCircle, Compass, Waves, Wind, Thermometer, Wrench, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../utils/i18n';
import { BrandSkyLogo } from './WeatherIcon';
import { hapticImpactLight, hapticSelection } from '../utils/haptics';
import onboardingCoastImg from '../assets/images/hadramout_coast_mukalla_1795127102270.webp';
import logoMarkImg from '../assets/images/sama_logo_mark_1795127101858.webp';

export const SplashScreen: React.FC = () => {
  const { lang, setShowSplash } = useApp();
  const copy = t(lang);

  return (
    <div
      data-testid="splash-screen"
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-gradient-to-b from-[#0c54b5] via-[#1262c7] to-[#083c87] text-white p-6"
    >
      <div className="mb-3">
        <BrandSkyLogo className="w-24 h-16 drop-shadow-[0_6px_16px_rgba(0,0,0,0.25)]" />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight">{copy.appName}</h1>
      <p className="mt-1 text-sm text-sky-100">{copy.appNameEn}</p>
      <div className="mt-3 flex items-center justify-center gap-3 w-64">
        <span className="h-px flex-1 bg-white/35" />
        <p className="text-xs text-white/95 whitespace-nowrap">{copy.tagline}</p>
        <span className="h-px flex-1 bg-white/35" />
      </div>
      <button
        type="button"
        onClick={() => {
          hapticImpactLight();
          setShowSplash(false);
        }}
        className="mt-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-6 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
      >
        {copy.skip}
      </button>
    </div>
  );
};

export const OnboardingScreen: React.FC = () => {
  const { lang, setLang, completeOnboarding } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mapLayer, setMapLayer] = useState<'temp' | 'wind' | 'rain'>('temp');
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const skipped = localStorage.getItem('taqs_onboarding_skipped');
    if (skipped === 'true') {
      completeOnboarding(false);
    }
  }, []);

  const handleSkip = () => {
    localStorage.setItem('taqs_onboarding_skipped', 'true');
    completeOnboarding(false);
  };

  const mapLayerData = {
    temp: { sanaa: '22°C', aden: '31°C', socotra: '28°C', caption: isAr ? 'درجات الحرارة المباشرة عبر الهضاب الجبلية والمواقع الساحلية وشواطئ الجزر.' : 'Live temperatures across highlands, coastlines and island beaches.' },
    wind: { sanaa: '12 km/h', aden: '24 km/h', socotra: '34 km/h', caption: isAr ? 'سرعة الرياح في البحر الأحمر وخليج عدن لتخطيط الرحلات الساحلية والملاحة البحرية.' : 'Wind speeds in Red Sea and Gulf of Aden for coastal and marine navigation.' },
    rain: { sanaa: '15%', aden: '5%', socotra: '10%', caption: isAr ? 'احتمالات هطول الأمطار الموسمية وتكوّن السحب الرعدية على المرتفعات.' : 'Monsoon rain probabilities and convective cloud formation over highlands.' }
  };

  const currentLayer = mapLayerData[mapLayer];

  return (
    <div
      data-testid="onboarding-screen"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-gradient-to-br from-[#0B1316] via-[#121D21] to-[#0B1316] text-[#F7F3EB] p-4 overflow-y-auto"
      dir="rtl"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#121D21] border border-[#5E4D2D] p-6 shadow-2xl flex flex-col justify-between my-auto">
        
        {/* Header */}
        <header className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#18262B] border border-[#5E4D2D] text-[#D8B36A]">
              <Sun className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-[#D8B36A]">
              {step === 1 ? 'طقس اليمن الوطني' : step === 2 ? 'طقس اليمن · خرائط' : 'طقس اليمن · المحافظات'}
            </span>
          </div>
          <span className="text-xs text-[#B8C2C4]">
            {isAr ? `الخطوة ${step} من 3` : `Step ${step} of 3`}
          </span>
        </header>

        {/* Step 1: Welcome to Luxury */}
        {step === 1 && (
          <section className="flex flex-col gap-4">
            <figure className="rounded-2xl overflow-hidden bg-[#18262B] border border-[#5E4D2D] shadow-lg">
              <img src={onboardingCoastImg} alt="اليمن" className="w-full h-48 object-cover" />
              <figcaption className="px-4 py-2 bg-[#121D21] border-t border-[#293B40] flex items-center justify-between text-xs text-[#B8C2C4]">
                <span>{isAr ? 'من الساحل إلى المرتفعات' : 'From Coast to Highlands'}</span>
                <span className="font-mono text-[#D8B36A]">12°N – 19°N</span>
              </figcaption>
            </figure>

            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold font-serif text-[#F7F3EB]">
                {isAr ? 'سماء اليمن كلها، في لمحة واحدة' : "All of Yemen's skies, in one glance"}
              </h1>
              <p className="text-sm text-[#B8C2C4] leading-relaxed">
                {isAr ? 'من سواحل البحر الأحمر وخليج عدن إلى قمم حراز، احصل على توقعات يومية دقيقة مصممة لتضاريس اليمن المتنوعة.' : 'Get precise daily forecasts designed for Yemen diverse terrain.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#18262B] border border-[#293B40] p-3">
                <span className="text-xs text-[#B8C2C4]">صنعاء</span>
                <div className="text-sm font-mono font-bold text-[#D8B36A] mt-1">22°C</div>
              </div>
              <div className="rounded-xl bg-[#18262B] border border-[#293B40] p-3">
                <span className="text-xs text-[#B8C2C4]">عدن</span>
                <div className="text-sm font-mono font-bold text-[#F7F3EB] mt-1">31°C</div>
              </div>
              <div className="rounded-xl bg-[#18262B] border border-[#293B40] p-3">
                <span className="text-xs text-[#B8C2C4]">سقطرى</span>
                <div className="text-sm font-mono font-bold text-[#F7F3EB] mt-1">28°C</div>
              </div>
            </div>
          </section>
        )}

        {/* Step 2: Interactive Weather Maps */}
        {step === 2 && (
          <section className="flex flex-col gap-4">
            <div className="rounded-2xl overflow-hidden bg-[#18262B] border border-[#5E4D2D] shadow-lg">
              <div className="relative h-48 bg-sky-950 flex items-center justify-center p-4">
                <img src={onboardingCoastImg} alt="خريطة" className="absolute inset-0 w-full h-full object-cover opacity-40" />
                <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
                  <div className="flex justify-start">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1316] border border-[#5E4D2D] text-[#F7F3EB] px-3 py-1 text-xs">
                      <span className="w-2 h-2 rounded-full bg-[#D8B36A]" />
                      <span>صنعاء</span>
                      <span className="font-mono text-[#D8B36A]">{currentLayer.sanaa}</span>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1316] border border-[#293B40] text-[#F7F3EB] px-3 py-1 text-xs">
                      <Waves className="w-3 h-3 text-[#D8B36A]" />
                      <span>عدن</span>
                      <span className="font-mono">{currentLayer.aden}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1316] border border-[#293B40] text-[#F7F3EB] px-3 py-1 text-xs">
                      <Wind className="w-3 h-3 text-[#D8B36A]" />
                      <span>سقطرى</span>
                      <span className="font-mono">{currentLayer.socotra}</span>
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-2 bg-[#121D21] border-t border-[#293B40] grid grid-cols-3 gap-2">
                <button type="button" onClick={() => setMapLayer('temp')} className={`rounded-full py-2 text-xs font-bold transition ${mapLayer === 'temp' ? 'bg-[#D8B36A] text-[#141008]' : 'bg-[#18262B] text-[#B8C2C4]'}`}>
                  {isAr ? 'الحرارة' : 'Temperature'}
                </button>
                <button type="button" onClick={() => setMapLayer('wind')} className={`rounded-full py-2 text-xs font-bold transition ${mapLayer === 'wind' ? 'bg-[#D8B36A] text-[#141008]' : 'bg-[#18262B] text-[#B8C2C4]'}`}>
                  {isAr ? 'الرياح' : 'Wind'}
                </button>
                <button type="button" onClick={() => setMapLayer('rain')} className={`rounded-full py-2 text-xs font-bold transition ${mapLayer === 'rain' ? 'bg-[#D8B36A] text-[#141008]' : 'bg-[#18262B] text-[#B8C2C4]'}`}>
                  {isAr ? 'الأمطار' : 'Rain'}
                </button>
              </div>
            </div>

            <div className="text-center space-y-2">
              <h1 className="text-2xl font-bold font-serif text-[#F7F3EB]">
                {isAr ? 'خرائط تفاعلية من الساحل إلى المرتفعات' : 'Interactive Maps from Coast to Highlands'}
              </h1>
              <p className="text-sm text-[#B8C2C4] leading-relaxed">
                {currentLayer.caption}
              </p>
            </div>
          </section>
        )}

        {/* Step 3: National Weather Features */}
        {step === 3 && (
          <section className="flex flex-col gap-4">
            <figure className="rounded-2xl overflow-hidden bg-[#18262B] border border-[#5E4D2D] shadow-lg">
              <img src={onboardingCoastImg} alt="مدرجات إب" className="w-full h-36 object-cover" />
              <figcaption className="px-4 py-2 bg-[#121D21] border-t border-[#293B40] flex items-center justify-between text-xs text-[#B8C2C4]">
                <span>{isAr ? 'مدرجات إب وحراز' : 'Ibb & Haraz Terraces'}</span>
                <span className="font-mono text-[#D8B36A]">2,250m</span>
              </figcaption>
            </figure>

            <div className="text-center space-y-1">
              <h1 className="text-xl font-bold font-serif text-[#F7F3EB]">
                {isAr ? 'مصمم لكل الفصول في اليمن' : 'Designed for all seasons in Yemen'}
              </h1>
              <p className="text-xs text-[#B8C2C4]">
                {isAr ? 'أدوات طقس وطنية موثوقة لخدمة المجتمعات الساحلية والمدن الجبلية.' : 'Reliable national weather tools.'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="rounded-xl bg-[#18262B] border border-[#293B40] p-3 flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-[#262116] border border-[#5E4D2D] text-[#D8B36A] flex items-center justify-center shrink-0">
                  <Navigation className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-bold text-[#F7F3EB]">{isAr ? 'تنبيهات أمطار المرتفعات' : 'Highland Rain Alerts'}</h3>
                  <p className="text-[11px] text-[#B8C2C4] mt-0.5">{isAr ? 'إشعارات مبكرة للأمطار الموسمية في الوديان المدرجة.' : 'Early notifications for monsoon rains.'}</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#18262B] border border-[#293B40] p-3 flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-[#262116] border border-[#5E4D2D] text-[#D8B36A] flex items-center justify-center shrink-0">
                  <Waves className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-bold text-[#F7F3EB]">{isAr ? 'النشرة البحرية للبحر الأحمر' : 'Red Sea Marine Bulletin'}</h3>
                  <p className="text-[11px] text-[#B8C2C4] mt-0.5">{isAr ? 'تحديثات يومية لسرعة الرياح الساحلية وحالة البحر.' : 'Daily coastal wind updates.'}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Footer Navigation Controls */}
        <footer className="mt-6 flex flex-col items-center gap-4">
          <div className="flex items-center justify-center gap-2">
            <span className={`w-2 h-2 rounded-full ${step === 1 ? 'w-6 bg-[#D8B36A]' : 'bg-[#293B40]'}`} />
            <span className={`w-2 h-2 rounded-full ${step === 2 ? 'w-6 bg-[#D8B36A]' : 'bg-[#293B40]'}`} />
            <span className={`w-2 h-2 rounded-full ${step === 3 ? 'w-6 bg-[#D8B36A]' : 'bg-[#293B40]'}`} />
          </div>

          <div className="flex flex-col items-center gap-3 w-full">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  hapticImpactLight();
                  setStep((prev) => (prev + 1) as any);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#D8B36A] text-[#141008] py-3 font-bold text-sm shadow-lg hover:bg-[#E5C481] transition cursor-pointer"
              >
                <span>{isAr ? 'التالي' : 'Next'}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  hapticImpactLight();
                  completeOnboarding(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#D8B36A] text-[#141008] py-3 font-bold text-sm shadow-lg hover:bg-[#E5C481] transition cursor-pointer"
              >
                <span>{isAr ? 'ابدأ بمتابعة الطقس' : 'Start Weather Tracking'}</span>
                <CheckCircle className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center justify-between w-full text-xs">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    hapticSelection();
                    setStep((prev) => (prev - 1) as any);
                  }}
                  className="text-[#B8C2C4] hover:text-[#F7F3EB] transition cursor-pointer"
                >
                  {isAr ? '← السابق' : 'Previous'}
                </button>
              ) : <div />}

              <button
                type="button"
                onClick={handleSkip}
                className="text-[#D8B36A] hover:underline transition cursor-pointer font-semibold"
              >
                {isAr ? 'تخطي' : 'Skip'}
              </button>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
};
