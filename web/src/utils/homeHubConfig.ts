import type {Language} from '../types/weather';
import type {MainTab, MoreSubView} from '../context/AppContext';

export type HomeTileId =
  | 'live-weather'
  | 'weather-maps'
  | 'alerts'
  | 'rain-floods'
  | 'marine-wind'
  | 'heritage-calendar'
  | 'smart-monitoring';

export interface HomeHubTile {
  id: HomeTileId;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  targetTab: MainTab;
  targetSubView?: MoreSubView;
  accentHex: string;
}

export const HOME_HUB_TILES: HomeHubTile[] = [
  {
    id: 'live-weather',
    titleAr: 'الطقس الآن',
    titleEn: 'Weather Now',
    subtitleAr: 'تفاصيل الحالة المباشرة',
    subtitleEn: 'Live conditions',
    targetTab: 'live',
    accentHex: '#13B9F4',
  },
  {
    id: 'weather-maps',
    titleAr: 'خرائط الطقس',
    titleEn: 'Weather Maps',
    subtitleAr: 'الرادار والنماذج العالمية',
    subtitleEn: 'Live radar & models',
    targetTab: 'map',
    accentHex: '#0EA5E9',
  },
  {
    id: 'alerts',
    titleAr: 'الإنذارات',
    titleEn: 'Alerts',
    subtitleAr: 'التحذيرات الجوية الفورية',
    subtitleEn: 'Severe weather warnings',
    targetTab: 'more',
    targetSubView: 'alerts',
    accentHex: '#FFB547',
  },
  {
    id: 'rain-floods',
    titleAr: 'شاهد أمطار وسيول اليوم',
    titleEn: "Watch Today's Rain",
    subtitleAr: 'رصد المطر ومجاري السيول',
    subtitleEn: 'Rain feed & flash floods',
    targetTab: 'rain',
    accentHex: '#0284C7',
  },
  {
    id: 'marine-wind',
    titleAr: 'البحر والرياح',
    titleEn: 'Sea & Wind',
    subtitleAr: 'الأمواج والملاحة والرياح',
    subtitleEn: 'Waves, tides & wind',
    targetTab: 'more',
    targetSubView: 'marine',
    accentHex: '#0D9488',
  },
  {
    id: 'heritage-calendar',
    titleAr: 'التقويم والمواسم',
    titleEn: 'Calendar & Seasons',
    subtitleAr: 'النجوم الزراعية والمواسم',
    subtitleEn: 'Stars & agricultural seasons',
    targetTab: 'heritage',
    accentHex: '#C5A46D',
  },
  {
    id: 'smart-monitoring',
    titleAr: 'الرصد الذكي',
    titleEn: 'Smart Monitor',
    subtitleAr: 'مساعد اليمن والتحليل الذكي',
    subtitleEn: 'AI weather assistant',
    targetTab: 'assistant',
    accentHex: '#38BDF8',
  },
];

export interface MoreServiceLink {
  id: string;
  titleAr: string;
  titleEn: string;
  subAr: string;
  subEn: string;
  targetTab: MainTab;
  targetSubView?: MoreSubView;
  category: 'radar' | 'weather' | 'community' | 'system';
}

export const MORE_SERVICES_CATALOG: MoreServiceLink[] = [
  {
    id: 'satellite-imagery',
    titleAr: 'صور الأقمار الصناعية',
    titleEn: 'Satellite Imagery',
    subAr: 'رصد السحب والغبار من الأقمار العالمية',
    subEn: 'NASA GIBS & satellite cloud imagery',
    targetTab: 'map',
    category: 'radar',
  },
  {
    id: 'wind-speed-map',
    titleAr: 'سرعة واتجاه الرياح',
    titleEn: 'Wind Speed & Flow',
    subAr: 'خريطة تيارات الرياح السطحية والهبات',
    subEn: 'Interactive wind streamlines & gusts',
    targetTab: 'map',
    category: 'radar',
  },
  {
    id: 'sea-state',
    titleAr: 'حالة البحر والملاحة',
    titleEn: 'Sea State & Marine',
    subAr: 'ارتفاع الأمواج، المد والجزر، وحالة الصيد',
    subEn: 'Wave height, sea temp, tides & fishing safety',
    targetTab: 'more',
    targetSubView: 'marine',
    category: 'weather',
  },
  {
    id: 'weather-reports',
    titleAr: 'أخبار وتقارير الطقس',
    titleEn: 'Weather News & Reports',
    subAr: 'النشرات الجوية اليومية وتقارير الأمطار',
    subEn: 'Daily weather bulletins & rainfall summaries',
    targetTab: 'more',
    targetSubView: 'reports',
    category: 'weather',
  },
  {
    id: 'hadramout-stars-calendar',
    titleAr: 'التقويم النجمي والمواسم',
    titleEn: 'Seasonal Star Calendar',
    subAr: 'دائرة النجوم الـ 28، المواسم والزراعة',
    subEn: '28 seasonal stars, lunar phases & agriculture',
    targetTab: 'heritage',
    category: 'weather',
  },
  {
    id: 'forecasts-14d',
    titleAr: 'توقعات 14 يوماً',
    titleEn: '14-Day Forecasts',
    subAr: 'التوقعات بالساعة واليومية وطويلة المدى',
    subEn: 'Hourly, 14-day daily & long-term outlook',
    targetTab: 'forecasts',
    category: 'weather',
  },
  {
    id: 'alerts-center',
    titleAr: 'الإنذارات والتحذيرات',
    titleEn: 'Weather Alerts',
    subAr: 'تنبيهات السيول والعواصف والرياح الشديدة',
    subEn: 'Flood, storm, wind & heat warnings',
    targetTab: 'more',
    targetSubView: 'alerts',
    category: 'weather',
  },
  {
    id: 'cities-compare',
    titleAr: 'المدن والبحث والمقارنة',
    titleEn: 'Cities & Comparison',
    subAr: 'جميع محافظات ومدن اليمن والعالم والمفضلة',
    subEn: 'All Yemen governorates & global city weather',
    targetTab: 'more',
    targetSubView: 'cities',
    category: 'community',
  },
  {
    id: 'smart-notifications',
    titleAr: 'الإشعارات الذكية',
    titleEn: 'Smart Notifications',
    subAr: 'تنبيهات الصباح والأمطار والمدن المفضلة',
    subEn: 'Morning briefings & rain notifications',
    targetTab: 'more',
    targetSubView: 'notifications',
    category: 'community',
  },
  {
    id: 'developer-chat',
    titleAr: 'تواصل مع المطور',
    titleEn: 'Developer Support',
    subAr: 'إرسال البلاغات والاقتراحات والصور مباشرة',
    subEn: 'Direct chat, feedback & bug reporting',
    targetTab: 'more',
    targetSubView: 'chat',
    category: 'community',
  },
  {
    id: 'about-app',
    titleAr: 'حول التطبيق والخصوصية',
    titleEn: 'About & Privacy',
    subAr: 'معلومات طقس اليمن، سياسة الخصوصية والمصادر',
    subEn: 'About Yemen Weather, privacy policy & terms',
    targetTab: 'more',
    targetSubView: 'about',
    category: 'system',
  },
  {
    id: 'admin-console',
    titleAr: 'لوحة تحكم الإدارة والمطور',
    titleEn: 'Admin Console',
    subAr: 'إدارة التنبيهات والمدن ومصادر البيانات',
    subEn: 'Manage alerts, cities & telemetry sources',
    targetTab: 'more',
    targetSubView: 'admin',
    category: 'system',
  },
];

export function resolveAutoThemeByHour(hour24: number): 'light' | 'dark' {
  // Daytime bright glass 06:00 - 17:59, Night navy glass 18:00 - 05:59
  return hour24 >= 6 && hour24 < 18 ? 'light' : 'dark';
}

export function getHeroGreeting(hour24: number, lang: Language): string {
  if (lang === 'en') {
    if (hour24 < 12) return 'Good Morning';
    if (hour24 < 18) return 'Good Afternoon';
    return 'Good Evening';
  }
  if (hour24 < 12) return 'صباح الخير';
  if (hour24 < 17) return 'طاب يومك';
  return 'مساء الخير';
}
