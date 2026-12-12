import React from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  Compass,
  FileText,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  Satellite,
  Settings,
  Wind,
} from 'lucide-react';
import {useApp, type MoreSubView} from '../context/AppContext';
import {MORE_SERVICES_CATALOG, type MoreServiceLink} from '../utils/homeHubConfig';
import {AlertsView} from './AlertsView';
import {CitiesView} from './CitiesView';
import {MarineView} from './MarineView';
import {ReportsView} from './ReportsView';
import {DeveloperChatView} from './DeveloperChatView';
import {NotificationsView} from './NotificationsView';
import {AboutView, SettingsView} from './SettingsAndAboutView';
import {AdminDashboardView} from './AdminDashboardView';
import {hapticImpactLight, hapticImpactMedium, hapticSelection} from '../utils/haptics';

function resolveServiceIcon(id: string): React.ComponentType<{className?: string}> {
  switch (id) {
    case 'satellite-imagery':
      return Satellite;
    case 'wind-speed-map':
      return Wind;
    case 'sea-state':
      return Anchor;
    case 'weather-reports':
      return FileText;
    case 'hadramout-stars-calendar':
      return Compass;
    case 'forecasts-14d':
      return CalendarDays;
    case 'alerts-center':
      return AlertTriangle;
    case 'cities-compare':
      return MapPin;
    case 'smart-notifications':
      return Bell;
    case 'developer-chat':
      return MessageSquare;
    case 'about-app':
      return Info;
    case 'admin-console':
      return Lock;
    default:
      return Settings;
  }
}

export const MoreMenuView: React.FC = () => {
  const {
    lang,
    theme,
    setTheme,
    setActiveTab,
    moreSubView,
    setMoreSubView,
    unreadChatCount,
    unreadNotificationsCount,
  } = useApp();

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (moreSubView !== 'menu') {
    const titles: Record<Exclude<MoreSubView, 'menu'>, {ar: string; en: string}> = {
      cities: {ar: 'المدن والمناطق', en: 'Cities & Regions'},
      alerts: {ar: 'التنبيهات والتحذيرات', en: 'Weather Alerts'},
      marine: {ar: 'البحر والملاحة', en: 'Marine & Navigation'},
      reports: {ar: 'التقارير الجوية', en: 'Weather Reports'},
      chat: {ar: 'تواصل مع المطور', en: 'Chat with Developer'},
      notifications: {ar: 'الإشعارات الذكية', en: 'Smart Notifications'},
      settings: {ar: 'الإعدادات الشخصية', en: 'Settings'},
      about: {ar: 'حول التطبيق', en: 'About App'},
      admin: {ar: 'لوحة تحكم الإدارة والمطور', en: 'Admin Console'},
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              hapticImpactLight();
              setMoreSubView('menu');
            }}
            className="app-btn-secondary px-4 py-2 text-xs shadow-sm"
          >
            <BackIcon className="w-4 h-4" />
            <span>{lang === 'ar' ? 'العودة لقائمة المزيد' : 'Back to More Services'}</span>
          </button>
          <span className="text-xs font-extrabold text-[#0B234A] dark:text-sky-100">
            {lang === 'ar' ? titles[moreSubView].ar : titles[moreSubView].en}
          </span>
        </div>

        {moreSubView === 'cities' && <CitiesView />}
        {moreSubView === 'alerts' && <AlertsView />}
        {moreSubView === 'marine' && <MarineView />}
        {moreSubView === 'reports' && <ReportsView />}
        {moreSubView === 'chat' && <DeveloperChatView />}
        {moreSubView === 'notifications' && <NotificationsView />}
        {moreSubView === 'settings' && <SettingsView />}
        {moreSubView === 'about' && <AboutView />}
        {moreSubView === 'admin' && <AdminDashboardView />}
      </div>
    );
  }

  const handleServiceClick = (item: MoreServiceLink) => {
    hapticImpactMedium();
    if (item.targetTab === 'more' && item.targetSubView) {
      setMoreSubView(item.targetSubView);
      return;
    }
    setActiveTab(item.targetTab);
  };

  return (
    <div data-testid="more-services-view" className="space-y-4">
      <div className="app-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B234A] dark:text-white">
            {lang === 'ar' ? 'المزيد من الخدمات والأدوات' : 'More Services & Tools'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-sky-100/75 mt-1">
            {lang === 'ar'
              ? 'الأقمار الصناعية، الرياح، البحر والملاحة، التقارير الجوية، وتقويم النجوم والمواسم'
              : 'Satellite imagery, wind, marine & navigation, reports & seasonal star calendar'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              hapticImpactLight();
              setMoreSubView('settings');
            }}
            className="app-btn-secondary px-4 py-2 text-xs"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'الإعدادات' : 'Settings'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              hapticImpactMedium();
              setActiveTab('assistant');
            }}
            className="app-btn-primary px-4 py-2 text-xs"
          >
            {lang === 'ar' ? 'مساعد اليمن الذكي' : 'Yemen AI Assistant'}
          </button>
          <button
            type="button"
            onClick={() => {
              hapticSelection();
              setTheme(theme === 'dark' ? 'light' : 'dark');
            }}
            className="app-btn-secondary px-4 py-2 text-xs"
          >
            {theme === 'dark' ? (lang === 'ar' ? 'الوضع النهاري' : 'Light Mode') : lang === 'ar' ? 'الوضع الليلي' : 'Dark Mode'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {MORE_SERVICES_CATALOG.map((item, index) => {
          const Icon = resolveServiceIcon(item.id);
          const badge =
            item.id === 'smart-notifications'
              ? unreadNotificationsCount
              : item.id === 'developer-chat'
                ? unreadChatCount
                : 0;
          const cardGradient =
            item.id === 'alerts-center'
              ? 'bg-gradient-to-br from-[#BE123C]/90 via-[#DC2626]/88 to-[#F97316]/85 border-orange-200/40'
              : item.id === 'hadramout-stars-calendar'
                ? 'bg-gradient-to-br from-[#047857]/90 via-[#0F766E]/88 to-[#D97706]/85 border-amber-200/40'
                : item.category === 'radar'
                  ? 'bg-gradient-to-br from-[#0369A1]/90 via-[#0B234A]/92 to-[#061838]/95 border-sky-300/35'
                  : 'bg-gradient-to-br from-[#0B234A]/90 via-[#0C2D57]/90 to-[#061838]/95 border-sky-300/30';
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`more-service-${item.id}`}
              onClick={() => handleServiceClick(item)}
              style={{
                ['--enter-delay' as string]: `${index * 45}ms`,
                ['--sheen-delay' as string]: `${(index % 4) * 0.7}s`,
              }}
              className={`btn-glass-pro tile-enter-stagger rounded-2xl backdrop-blur-xl border hover:border-white/55 p-4 sm:p-5 text-start flex items-start gap-3.5 shadow-[0_12px_28px_rgba(3,12,32,0.28),inset_0_1px_0_rgba(255,255,255,0.25)] ${cardGradient}`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/16 backdrop-blur-md border border-white/30 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-white truncate">
                    {lang === 'ar' ? item.titleAr : item.titleEn}
                  </h2>
                  {badge > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#EF4444] text-white text-[11px] font-extrabold tabular-nums ring-1 ring-white/80 shrink-0">
                      {badge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-white/85 leading-relaxed">
                  {lang === 'ar' ? item.subAr : item.subEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
