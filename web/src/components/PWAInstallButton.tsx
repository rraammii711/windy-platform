import React, {useEffect, useState} from 'react';
import {CheckCircle2, Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {Language} from '../types/weather';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'default' | 'compact' | 'banner' | 'icon';
  lightSurface?: boolean;
}

const BANNER_DISMISSED_KEY = 'sama_pwa_banner_dismissed';
const ENTRY_DISMISSED_KEY = 'sama_pwa_entry_dismissed';

const InstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  lang: Language;
  isIOS: boolean;
  isAndroid: boolean;
}> = ({open, onClose, lang, isIOS, isAndroid}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-guide-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0A1E38] border border-sky-200 dark:border-sky-300/20 p-6 shadow-2xl text-start">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt=""
              className="w-11 h-11 rounded-2xl border border-sky-200 dark:border-white/20 shadow-sm shrink-0"
            />
            <div>
              <h3
                id="pwa-install-guide-title"
                className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight"
              >
                {lang === 'ar' ? 'تثبيت طقس اليمن على جهازك' : 'Install Yemen Weather'}
              </h3>
              <p className="text-[11px] font-semibold text-sky-600 dark:text-sky-300 mt-0.5">
                {lang === 'ar'
                  ? 'تطبيق ويب متكامل (PWA) سريع ويعمل مع حفظ التوقعات'
                  : 'Fast installable web app with offline cache'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-sky-50/90 dark:bg-white/5 border border-sky-100 dark:border-white/10 p-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          {isIOS ? (
            <>
              <div className="flex items-center gap-2 font-extrabold text-sky-800 dark:text-sky-300 text-xs">
                <Share className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'خطوات التثبيت على iPhone و iPad (Safari):' : 'Install on iPhone / iPad (Safari):'}</span>
              </div>
              <p className="whitespace-pre-line text-xs sm:text-sm">
                {lang === 'ar'
                  ? '1. اضغط على زر «مشاركة» (Share) في شريط متصفح Safari.\n2. مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).\n3. اضغط «إضافة» ليظهر التطبيق بأيقونة مستقلة على شاشتك.'
                  : '1. Tap the Share button in Safari toolbar.\n2. Scroll down and tap Add to Home Screen.\n3. Tap Add to launch Yemen Weather like a native app.'}
              </p>
            </>
          ) : isAndroid ? (
            <>
              <div className="flex items-center gap-2 font-extrabold text-sky-800 dark:text-sky-300 text-xs">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'خطوات التثبيت على أندرويد (Chrome / Samsung):' : 'Install on Android (Chrome / Samsung):'}</span>
              </div>
              <p className="whitespace-pre-line text-xs sm:text-sm">
                {lang === 'ar'
                  ? '1. افتح قائمة المتصفح (⋮) أعلى الشاشة.\n2. اختر «تثبيت التطبيق» (Install App) أو «الإضافة إلى الشاشة الرئيسية».\n3. أكّد التثبيت ليظهر التطبيق بين تطبيقات هاتفك.'
                  : '1. Open your browser menu (⋮).\n2. Select Install App or Add to Home Screen.\n3. Confirm installation to add it to your app drawer.'}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 font-extrabold text-sky-800 dark:text-sky-300 text-xs">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'خطوات التثبيت من المتصفح:' : 'Install from your browser:'}</span>
              </div>
              <p className="whitespace-pre-line text-xs sm:text-sm">
                {lang === 'ar'
                  ? '1. في شريط العنوان أعلى المتصفح (Chrome / Edge)، اضغط على أيقونة «تثبيت طقس اليمن» أو افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق».\n2. على الجوال (Safari iOS): اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية».\n3. يعمل التطبيق بنافذة مستقلة وسرعة عالية مع حفظ آخر التوقعات.'
                  : '1. Click the Install icon in Chrome/Edge address bar or open browser menu (⋮) -> Install App.\n2. On iPhone/iPad Safari: tap Share -> Add to Home Screen.\n3. Launches in standalone app mode with offline caching.'}
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-2xl bg-gradient-to-b from-[#23C6FF] to-[#0284c7] py-2.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 transition-all"
        >
          {lang === 'ar' ? 'حسناً، فهمت' : 'Got it'}
        </button>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'default',
  lightSurface = false,
}) => {
  const {isInstallable, isInstalled, isIOS, isAndroid, installing, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled) return null;

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  if (variant === 'banner') {
    if (bannerDismissed) {
      return (
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          lang={lang}
          isIOS={isIOS}
          isAndroid={isAndroid}
        />
      );
    }

    return (
      <>
        <div
          data-testid="pwa-install-banner"
          className="flex items-center justify-between gap-2 rounded-2xl bg-[#072656]/88 dark:bg-slate-900/92 backdrop-blur-xl border border-sky-300/30 px-3 py-2 shadow-lg"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt=""
              className="w-8 h-8 rounded-xl border border-white/25 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-white truncate">
                {lang === 'ar' ? 'تثبيت طقس اليمن على الهاتف' : 'Install Yemen Weather'}
              </p>
              <p className="text-[10.5px] text-sky-100/80 truncate">
                {lang === 'ar'
                  ? 'وصول فوري من الشاشة الرئيسية وحفظ التوقعات'
                  : 'Quick home-screen launch & offline cache'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="pwa-install-trigger"
              disabled={installing}
              onClick={handleAction}
              className="min-h-[36px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تحميل' : 'Install'}</span>
            </button>
            <button
              type="button"
              onClick={handleDismissBanner}
              aria-label={lang === 'ar' ? 'إخفاء شريط التثبيت' : 'Dismiss install prompt'}
              className="min-h-[36px] min-w-[36px] rounded-xl text-sky-100/75 hover:text-white hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          lang={lang}
          isIOS={isIOS}
          isAndroid={isAndroid}
        />
      </>
    );
  }

  if (variant === 'icon') {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-icon"
          disabled={installing}
          onClick={handleAction}
          aria-label={lang === 'ar' ? 'تحميل وتثبيت التطبيق' : 'Install App'}
          title={lang === 'ar' ? 'تحميل التطبيق على جهازك' : 'Install App'}
          className="w-9 h-9 rounded-xl bg-[#0D254D]/90 hover:bg-[#133368] border border-[#E5C17A]/35 flex items-center justify-center text-[#F3DFB2] shadow-sm transition-all duration-150 active:scale-95 shrink-0"
        >
          <Download className="w-4 h-4" />
        </button>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          lang={lang}
          isIOS={isIOS}
          isAndroid={isAndroid}
        />
      </>
    );
  }

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-compact"
          disabled={installing}
          onClick={handleAction}
          className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition-all duration-200 active:scale-95 ${
            lightSurface
              ? 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-300 text-[#075985]'
              : 'bg-[#0D254D]/90 hover:bg-[#133368] border-[#E5C17A]/40 text-[#FFF8E7] shadow-[0_4px_12px_rgba(2,8,20,0.35)] hover:border-[#E5C17A]/70'
          }`}
        >
          <Download className={`w-3.5 h-3.5 ${lightSurface ? 'text-[#0284c7]' : 'text-[#E5C17A]'}`} />
          <span>{lang === 'ar' ? 'تحميل التطبيق' : 'Install App'}</span>
        </button>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          lang={lang}
          isIOS={isIOS}
          isAndroid={isAndroid}
        />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-default"
        disabled={installing}
        onClick={handleAction}
        className={
          isInstallable
            ? 'inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center gap-2 rounded-xl border border-sky-300/30 bg-[#0B234A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#113163] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4" />
        <span>
          {lang === 'ar'
            ? isInstallable
              ? 'تحميل وتثبيت التطبيق على جهازك'
              : isIOS
                ? 'تثبيت على iOS'
                : 'تحميل التطبيق'
            : 'Install App'}
        </span>
      </button>
      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        lang={lang}
        isIOS={isIOS}
        isAndroid={isAndroid}
      />
    </>
  );
};

interface PWAEntryPromptProps {
  lang: Language;
  suppressed?: boolean;
}

export const PWAEntryPrompt: React.FC<PWAEntryPromptProps> = ({lang, suppressed = false}) => {
  const {isInstallable, isInstalled, isIOS, isAndroid, installing, install} = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem(ENTRY_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);
  const [installedToast, setInstalledToast] = useState(false);

  useEffect(() => {
    if (isInstalled || dismissed || suppressed) {
      setVisible(false);
      return;
    }

    // Show immediately when native install prompt arrives, or shortly after entering from browser
    const delay = isInstallable ? 250 : 900;
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isInstalled, dismissed, suppressed, isInstallable]);

  const handleDismiss = () => {
    setDismissed(true);
    setVisible(false);
    try {
      sessionStorage.setItem(ENTRY_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setVisible(false);
        setInstalledToast(true);
        window.setTimeout(() => setInstalledToast(false), 3800);
        return;
      }
    }
    setShowGuide(true);
  };

  if (installedToast) {
    return (
      <div
        role="status"
        data-testid="pwa-installed-toast"
        className="fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom,0px))] inset-x-3 md:inset-x-auto md:end-5 md:bottom-5 md:w-[340px] z-[75] rounded-2xl bg-emerald-900/95 border border-emerald-400/50 px-4 py-3 text-white shadow-2xl flex items-center gap-2.5"
      >
        <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
        <span className="text-xs font-extrabold">
          {lang === 'ar'
            ? 'تم تثبيت تطبيق طقس اليمن بنجاح!'
            : 'Yemen Weather installed successfully!'}
        </span>
      </div>
    );
  }

  if (isInstalled || !visible) {
    return (
      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        lang={lang}
        isIOS={isIOS}
        isAndroid={isAndroid}
      />
    );
  }

  return (
    <>
      <aside
        data-testid="pwa-entry-prompt"
        aria-label={lang === 'ar' ? 'دعوة تحميل وتثبيت التطبيق' : 'Install Yemen Weather App'}
        className="fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom,0px))] inset-x-3 md:inset-x-auto md:right-5 md:left-auto md:bottom-5 md:w-[395px] z-[65] rounded-3xl bg-[#071D3F]/95 backdrop-blur-2xl border border-sky-300/35 p-3.5 shadow-[0_20px_50px_rgba(2,10,28,0.7)] text-white animate-view-enter"
      >
        <div className="flex items-start gap-3">
          <img
            src="/pwa-192x192.png"
            alt={lang === 'ar' ? 'أيقونة طقس اليمن' : 'Yemen Weather icon'}
            className="w-12 h-12 rounded-2xl border border-white/30 shadow-md shrink-0"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-white leading-snug truncate">
                  {lang === 'ar' ? 'حمّل تطبيق طقس اليمن' : 'Download Yemen Weather'}
                </h2>
                <p className="text-[11px] font-medium text-sky-100/85 mt-0.5 leading-relaxed">
                  {isIOS
                    ? lang === 'ar'
                      ? 'أضفه لشاشتك الرئيسية عبر زر المشاركة للفتح السريع وحفظ التوقعات.'
                      : 'Add to your Home Screen via Safari Share for instant access & offline cache.'
                    : lang === 'ar'
                      ? 'ثبّت التطبيق على جهازك للفتح الفوري والعمل مع حفظ آخر التوقعات.'
                      : 'Install on your device for instant launch & offline forecast caching.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label={lang === 'ar' ? 'إغلاق دعوة التثبيت' : 'Dismiss install prompt'}
                className="w-8 h-8 -mt-1 -me-1 rounded-xl text-sky-100/70 hover:text-white hover:bg-white/10 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                data-testid="pwa-entry-install-btn"
                disabled={installing}
                onClick={handleInstallClick}
                className="flex-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#29C8FF] to-[#0284c7] hover:brightness-105 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(2,132,199,0.45)] transition-all active:scale-[0.98]"
              >
                {isIOS ? <Share className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>
                  {installing
                    ? lang === 'ar'
                      ? 'جاري التثبيت...'
                      : 'Installing...'
                    : isInstallable
                      ? lang === 'ar'
                        ? 'تثبيت التطبيق الآن'
                        : 'Install App Now'
                      : isIOS
                        ? lang === 'ar'
                          ? 'طريقة التثبيت على iPhone'
                          : 'How to Install on iOS'
                        : lang === 'ar'
                          ? 'تحميل وتثبيت التطبيق'
                          : 'Download & Install'}
                </span>
              </button>

              <button
                type="button"
                data-testid="pwa-entry-later-btn"
                onClick={handleDismiss}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-sky-100 whitespace-nowrap transition-colors"
              >
                {lang === 'ar' ? 'لاحقاً' : 'Later'}
              </button>
            </div>
          </div>
        </div>
      </aside>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        lang={lang}
        isIOS={isIOS}
        isAndroid={isAndroid}
      />
    </>
  );
};
