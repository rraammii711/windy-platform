import React, {useMemo, useState} from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Droplets,
  Film,
  Heart,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type {Language, RainPost, WeatherBundle} from '../types/weather';
import {resolveBackendUrl} from '../utils/capacitorBridge';
import {hapticImpactLight, hapticImpactMedium, hapticSelection} from '../utils/haptics';
import heroBannerImg from '../assets/images/yemen_rain_observatory_1797112539349.jpg';

interface TodaysRainFeedScreenProps {
  lang: Language;
  weather: WeatherBundle | null;
  clientId: string;
  rainPosts: RainPost[];
  likedIds: string[];
  refreshing: boolean;
  publishedBannerMsg: string | null;
  highlightedPostId: string | null;
  onDismissPublishedBanner: () => void;
  onOpenPublishScreen: () => void;
  onRefresh: () => Promise<void>;
  onLike: (postId: string) => Promise<void>;
  onDelete: (postId: string) => Promise<void>;
}

export const TodaysRainFeedScreen: React.FC<TodaysRainFeedScreenProps> = ({
  lang,
  weather,
  clientId,
  rainPosts,
  likedIds,
  refreshing,
  publishedBannerMsg,
  highlightedPostId,
  onDismissPublishedBanner,
  onOpenPublishScreen,
  onRefresh,
  onLike,
  onDelete,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightboxPost, setLightboxPost] = useState<RainPost | null>(null);

  const activeCities = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of rainPosts) {
      const name = p.cityName.trim();
      if (!name) continue;
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({name, count}));
  }, [rainPosts]);

  const filteredPosts = useMemo(() => {
    let list = rainPosts;
    if (filter !== 'all') {
      list = list.filter((p) => p.mediaType === filter);
    }
    if (cityFilter !== 'all') {
      list = list.filter((p) => p.cityName.trim() === cityFilter);
    }
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.likesCount - a.likesCount);
    }
    return list;
  }, [rainPosts, filter, cityFilter, sortBy]);

  const photoPosts = useMemo(
    () => filteredPosts.filter((p) => p.mediaType === 'image'),
    [filteredPosts],
  );

  const currentLightboxIndex = useMemo(() => {
    if (!lightboxPost) return -1;
    return photoPosts.findIndex((p) => p.id === lightboxPost.id);
  }, [lightboxPost, photoPosts]);

  React.useEffect(() => {
    if (!lightboxPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxPost(null);
      } else if (e.key === 'ArrowRight' && photoPosts.length > 1) {
        const idx = photoPosts.findIndex((p) => p.id === lightboxPost.id);
        const nextIdx =
          lang === 'ar'
            ? (idx - 1 + photoPosts.length) % photoPosts.length
            : (idx + 1) % photoPosts.length;
        setLightboxPost(photoPosts[nextIdx]);
      } else if (e.key === 'ArrowLeft' && photoPosts.length > 1) {
        const idx = photoPosts.findIndex((p) => p.id === lightboxPost.id);
        const nextIdx =
          lang === 'ar'
            ? (idx + 1) % photoPosts.length
            : (idx - 1 + photoPosts.length) % photoPosts.length;
        setLightboxPost(photoPosts[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxPost, photoPosts, lang]);

  const photoCount = useMemo(
    () => rainPosts.filter((p) => p.mediaType === 'image').length,
    [rainPosts],
  );
  const videoCount = useMemo(
    () => rainPosts.filter((p) => p.mediaType === 'video').length,
    [rainPosts],
  );

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(lang === 'ar' ? 'ar-YE' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const handleSharePost = async (post: RainPost) => {
    hapticSelection();
    const title =
      lang === 'ar'
        ? `أمطار اليوم — ${post.cityName} | طقس اليمن`
        : `Today's Rain — ${post.cityName} | Yemen Weather`;
    const body = [
      title,
      post.caption ? post.caption : '',
      `${lang === 'ar' ? 'بعدسة:' : 'By:'} ${post.authorName}`,
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.share) {
      try {
        await navigator.share({title, text: body});
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(body);
      setCopiedPostId(post.id);
      setTimeout(() => setCopiedPostId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDeleteClick = async (postId: string) => {
    await onDelete(postId);
    setConfirmDeleteId(null);
    if (lightboxPost?.id === postId) setLightboxPost(null);
  };

  const liveRainChance = weather?.current.precipProbability;
  const liveRainMm = weather?.current.precipMm;

  const showFeaturedSpotlight = filteredPosts.length >= 2;
  const spotlightPost = showFeaturedSpotlight ? filteredPosts[0] : null;
  const gridPosts = showFeaturedSpotlight ? filteredPosts.slice(1) : filteredPosts;

  return (
    <div data-testid="rain-screen-feed" className="space-y-6 pb-8">
      {/* Observatory Hero Showcase Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#071833] border border-sky-300/20 shadow-[0_20px_48px_-14px_rgba(4,16,36,0.45)]">
        {!heroImgError ? (
          <img
            src={heroBannerImg}
            alt={
              lang === 'ar'
                ? 'سحب الأمطار فوق مرتفعات اليمن'
                : 'Monsoon rain clouds over Yemen highlands'
            }
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#071936] via-[#0D2E5E] to-[#083B5E]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#041024]/95 via-[#071A36]/75 to-[#06142B]/45"
        />

        <div className="relative z-10 p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-200/90">
                <CloudRain className="w-4 h-4 text-sky-300 shrink-0" />
                <span>
                  {lang === 'ar' ? 'مرصد الأمطار المجتمعي' : 'Community Rainfall Observatory'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'ar' ? 'شاشة المنشورات المباشرة' : 'Live Posts Stream'}</span>
              </div>

              <h1
                className="mt-2 text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug"
                style={{textWrap: 'balance'}}
              >
                {lang === 'ar'
                  ? 'شاهد أمطار اليوم بعدسة الميدان'
                  : "Watch Today's Rain Live from the Field"}
              </h1>

              <p className="mt-2 text-xs sm:text-sm text-sky-100/85 leading-relaxed max-w-xl">
                {lang === 'ar'
                  ? 'معرض حي لصور ومقاطع الهطول وجريان الأودية يشاركها الراصدون والزوار مباشرة من مختلف المدن اليمنية.'
                  : 'Live field gallery of rainfall photos, cloud formations, and valley flows shared directly across Yemen.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-testid="rain-go-publish-btn"
                onClick={() => {
                  hapticImpactMedium();
                  onOpenPublishScreen();
                }}
                className="app-btn-primary px-5 py-2.5 text-xs sm:text-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'نشر حالة مطر جديدة' : 'Publish Rain Report'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  hapticImpactLight();
                  onRefresh();
                }}
                disabled={refreshing}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/25 px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors whitespace-nowrap active:scale-[0.97]"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{lang === 'ar' ? 'تحديث' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* Live Telemetry & Gallery Metrics Strip */}
          <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-3 sm:gap-6 text-white tabular-nums">
            <div>
              <span className="block text-[11px] font-semibold text-sky-200/80">
                {lang === 'ar' ? 'المنشورات المرصودة' : 'Live Reports'}
              </span>
              <span className="mt-0.5 block text-lg sm:text-2xl font-extrabold">
                {rainPosts.length}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-sky-200/80">
                {lang === 'ar' ? 'المدن النشطة' : 'Active Cities'}
              </span>
              <span className="mt-0.5 block text-lg sm:text-2xl font-extrabold">
                {activeCities.length}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold text-sky-200/80 truncate">
                {weather?.city
                  ? lang === 'ar'
                    ? `فرصة المطر · ${weather.city.nameAr}`
                    : `Rain Chance · ${weather.city.nameEn}`
                  : lang === 'ar'
                    ? 'فرصة الهطول'
                    : 'Rain Chance'}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-lg sm:text-2xl font-extrabold">
                <Droplets className="w-4 h-4 text-sky-300 shrink-0" />
                <span>
                  {liveRainChance !== null && liveRainChance !== undefined
                    ? `${Math.round(liveRainChance)}%`
                    : '--'}
                </span>
                {liveRainMm !== null && liveRainMm !== undefined && liveRainMm > 0 && (
                  <span className="text-xs font-bold text-sky-200">
                    ({liveRainMm.toFixed(1)} {lang === 'ar' ? 'ملم' : 'mm'})
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Post-Publish Confirmation Banner */}
      {publishedBannerMsg && (
        <div
          role="status"
          className="rounded-2xl bg-emerald-50/95 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-300/35 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-100 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{publishedBannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={onDismissPublishedBanner}
            aria-label={lang === 'ar' ? 'إغلاق الإشعار' : 'Dismiss'}
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-emerald-200/50 dark:hover:bg-emerald-400/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter, City & Sort Controls */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="app-segment-rail tabular-nums">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setFilter('all');
              }}
              className={`app-segment-btn ${filter === 'all' ? 'app-segment-btn-active' : ''}`}
            >
              {lang === 'ar' ? `الكل (${rainPosts.length})` : `All (${rainPosts.length})`}
            </button>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setFilter('image');
              }}
              className={`app-segment-btn ${filter === 'image' ? 'app-segment-btn-active' : ''}`}
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? `صور (${photoCount})` : `Photos (${photoCount})`}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setFilter('video');
              }}
              className={`app-segment-btn ${filter === 'video' ? 'app-segment-btn-active' : ''}`}
            >
              <Film className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? `فيديو (${videoCount})` : `Videos (${videoCount})`}</span>
            </button>
          </div>

          <div className="app-segment-rail">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setSortBy('latest');
              }}
              className={`app-segment-btn ${sortBy === 'latest' ? 'app-segment-btn-active' : ''}`}
            >
              {lang === 'ar' ? 'الأحدث' : 'Latest'}
            </button>
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setSortBy('popular');
              }}
              className={`app-segment-btn ${sortBy === 'popular' ? 'app-segment-btn-active' : ''}`}
            >
              {lang === 'ar' ? 'الأكثر تفاعلاً' : 'Most Liked'}
            </button>
          </div>
        </div>

        {activeCities.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => {
                hapticSelection();
                setCityFilter('all');
              }}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-colors ${
                cityFilter === 'all'
                  ? 'bg-[#0B234A] dark:bg-sky-500 border-[#0B234A] dark:border-sky-400 text-white shadow-xs'
                  : 'bg-white/85 dark:bg-[#0B1B36]/80 border-slate-200/90 dark:border-sky-300/18 text-slate-700 dark:text-sky-100 hover:border-sky-400/50'
              }`}
            >
              {lang === 'ar' ? 'كل المدن' : 'All Cities'}
            </button>
            {activeCities.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  hapticSelection();
                  setCityFilter(c.name);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  cityFilter === c.name
                    ? 'bg-[#0B234A] dark:bg-sky-500 border-[#0B234A] dark:border-sky-400 text-white shadow-xs'
                    : 'bg-white/85 dark:bg-[#0B1B36]/80 border-slate-200/90 dark:border-sky-300/18 text-slate-700 dark:text-sky-100 hover:border-sky-400/50'
                }`}
              >
                {c.name} · {c.count}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Public Posts Gallery */}
      {filteredPosts.length === 0 ? (
        <section className="app-card rounded-3xl p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-300 mx-auto">
            <Camera className="w-8 h-8" />
          </div>

          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-extrabold text-[#0B234A] dark:text-white">
              {rainPosts.length === 0
                ? lang === 'ar'
                  ? 'لا توجد منشورات لأمطار اليوم حتى الآن'
                  : 'No rainfall posts published yet'
                : lang === 'ar'
                  ? 'لا توجد منشورات مطابقة للتصفية الحالية'
                  : 'No posts match the current filter'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 leading-relaxed">
              {rainPosts.length === 0
                ? lang === 'ar'
                  ? 'انتقل إلى شاشة النشر لتكون أول من يشارك صورة أو فيديو للأمطار أو السيول من مدينتك.'
                  : 'Head over to the publishing screen to share the first live rain photo or clip.'
                : lang === 'ar'
                  ? 'جرّب إعادة ضبط الفلتر لعرض كل المدن والوسائط، أو شارك لقطة جديدة.'
                  : 'Reset the active filters to view all reports, or publish a new moment.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                hapticImpactMedium();
                onOpenPublishScreen();
              }}
              className="app-btn-primary px-6 py-3 text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>
                {rainPosts.length === 0
                  ? lang === 'ar'
                    ? 'انشر أول مشاركة للأمطار'
                    : 'Publish First Rain Post'
                  : lang === 'ar'
                    ? 'نشر مشاركة جديدة'
                    : 'Publish New Post'}
              </span>
            </button>

            {(cityFilter !== 'all' || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setCityFilter('all');
                }}
                className="app-btn-secondary px-5 py-3 text-xs sm:text-sm"
              >
                {lang === 'ar' ? 'عرض كل المنشورات' : 'Show All Posts'}
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Featured Lead Observation Card */}
          {spotlightPost && (
            <article
              className={`app-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch ${
                highlightedPostId === spotlightPost.id ? 'ring-2 ring-sky-400' : ''
              }`}
            >
              <div className="lg:col-span-7 relative min-h-[250px] sm:min-h-[320px] bg-slate-950 overflow-hidden">
                {spotlightPost.mediaType === 'video' ? (
                  <video
                    src={resolveBackendUrl(spotlightPost.mediaUrl)}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setLightboxPost(spotlightPost)}
                    aria-label={
                      lang === 'ar'
                        ? `تكبير صورة ${spotlightPost.cityName}`
                        : `Expand photo from ${spotlightPost.cityName}`
                    }
                    className="w-full h-full block group focus:outline-none"
                  >
                    <img
                      src={resolveBackendUrl(spotlightPost.mediaUrl)}
                      alt={spotlightPost.caption || spotlightPost.cityName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-4 end-4 w-10 h-10 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </span>
                  </button>
                )}

                {spotlightPost.mediaType !== 'video' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                  />
                )}
                <div
                  className={`pointer-events-none absolute ${
                    spotlightPost.mediaType === 'video'
                      ? 'top-4 start-4 rounded-xl bg-slate-950/70 backdrop-blur-md px-3 py-1.5'
                      : 'bottom-4 start-4'
                  } flex items-center gap-2 text-xs font-bold text-white drop-shadow`}
                >
                  <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>{spotlightPost.cityName}</span>
                  <span aria-hidden="true" className="opacity-70">·</span>
                  <span>
                    {sortBy === 'popular'
                      ? lang === 'ar'
                        ? 'الأكثر تفاعلاً'
                        : 'Top Liked'
                      : lang === 'ar'
                        ? 'أحدث توثيق'
                        : 'Latest Report'}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-sky-700 dark:text-sky-300">
                    <span>
                      {spotlightPost.mediaType === 'video'
                        ? lang === 'ar'
                          ? 'توثيق مرئي مباشر'
                          : 'Featured Rain Clip'
                        : lang === 'ar'
                          ? 'لقطة الميدان المختارة'
                          : 'Featured Field Photo'}
                    </span>
                    <time className="text-[11px] font-semibold text-slate-500 dark:text-sky-100/70 tabular-nums">
                      {formatTimestamp(spotlightPost.createdAt)}
                    </time>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#0B234A] text-white text-sm font-extrabold flex items-center justify-center shrink-0"
                    >
                      {(spotlightPost.authorName.trim()[0] || 'Y').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-extrabold text-[#0B234A] dark:text-white truncate">
                        {spotlightPost.authorName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-sky-100/70 truncate">
                        {spotlightPost.cityName}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-slate-700 dark:text-sky-50/90 leading-relaxed whitespace-pre-line">
                    {spotlightPost.caption ||
                      (lang === 'ar'
                        ? `توثيق مباشر لحالة الأمطار في ${spotlightPost.cityName}.`
                        : `Live rainfall observation from ${spotlightPost.cityName}.`)}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200/75 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLike(spotlightPost.id)}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition-all active:scale-95 ${
                        likedIds.includes(spotlightPost.id)
                          ? 'bg-rose-500/15 dark:bg-rose-500/25 border-rose-300 dark:border-rose-400/50 text-rose-700 dark:text-rose-100'
                          : 'bg-slate-100/80 dark:bg-white/8 hover:bg-slate-200/75 dark:hover:bg-white/15 border-slate-200/80 dark:border-white/12 text-slate-700 dark:text-sky-100'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          likedIds.includes(spotlightPost.id)
                            ? 'fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-300'
                            : ''
                        }`}
                      />
                      <span className="tabular-nums">{spotlightPost.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSharePost(spotlightPost)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold bg-slate-100/80 dark:bg-white/8 hover:bg-slate-200/75 dark:hover:bg-white/15 border border-slate-200/80 dark:border-white/12 text-slate-700 dark:text-sky-100 transition-colors active:scale-95"
                    >
                      {copiedPostId === spotlightPost.id ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                          <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" />
                          <span>{lang === 'ar' ? 'مشاركة' : 'Share'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {Boolean(spotlightPost.clientId && spotlightPost.clientId === clientId) &&
                    (confirmDeleteId === spotlightPost.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(spotlightPost.id)}
                          className="min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                        >
                          {lang === 'ar' ? 'تأكيد' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] rounded-xl bg-slate-200 dark:bg-white/15 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-white transition-colors"
                        >
                          {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(spotlightPost.id)}
                        className="min-h-[42px] inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/30 border border-rose-200 dark:border-rose-300/25 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                      </button>
                    ))}
                </div>
              </div>
            </article>
          )}

          {/* Responsive Feed Cards Grid */}
          {gridPosts.length > 0 && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {gridPosts.map((post) => {
                const liked = likedIds.includes(post.id);
                const isOwner = Boolean(post.clientId && post.clientId === clientId);
                const isCopied = copiedPostId === post.id;
                const awaitingDelete = confirmDeleteId === post.id;
                const authorInitial = (post.authorName.trim()[0] || 'Y').toUpperCase();

                return (
                  <article
                    key={post.id}
                    className={`app-card rounded-3xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
                      highlightedPostId === post.id ? 'ring-2 ring-sky-400' : ''
                    }`}
                  >
                    <div className="relative aspect-[16/11] bg-slate-950 overflow-hidden">
                      {post.mediaType === 'video' ? (
                        <video
                          src={resolveBackendUrl(post.mediaUrl)}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLightboxPost(post)}
                          aria-label={
                            lang === 'ar'
                              ? `تكبير صورة ${post.cityName}`
                              : `Expand photo from ${post.cityName}`
                          }
                          className="w-full h-full block group focus:outline-none"
                        >
                          <img
                            src={resolveBackendUrl(post.mediaUrl)}
                            alt={post.caption || post.cityName}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute top-3 end-3 w-9 h-9 rounded-xl bg-slate-950/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </span>
                        </button>
                      )}

                      {post.mediaType !== 'video' && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                        />
                      )}
                      <div
                        className={`pointer-events-none absolute ${
                          post.mediaType === 'video'
                            ? 'top-3 start-3 rounded-xl bg-slate-950/65 backdrop-blur-md px-2.5 py-1'
                            : 'bottom-3 start-3.5'
                        } flex items-center gap-1.5 text-xs font-bold text-white drop-shadow`}
                      >
                        <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        <span>{post.cityName}</span>
                        <span aria-hidden="true" className="opacity-70">·</span>
                        <span className="inline-flex items-center gap-1 text-sky-100">
                          {post.mediaType === 'video' ? (
                            <>
                              <Video className="w-3 h-3 text-sky-300" />
                              <span>{lang === 'ar' ? 'فيديو' : 'Video'}</span>
                            </>
                          ) : (
                            <>
                              <ImageIcon className="w-3 h-3 text-sky-300" />
                              <span>{lang === 'ar' ? 'صورة' : 'Photo'}</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div
                            aria-hidden="true"
                            className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#0B234A] text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                          >
                            {authorInitial}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold text-[#0B234A] dark:text-white truncate">
                              {post.authorName}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-sky-100/70 tabular-nums">
                              <span>{post.cityName}</span>
                              <span aria-hidden="true">·</span>
                              <time>{formatTimestamp(post.createdAt)}</time>
                            </div>
                          </div>
                        </div>

                        {post.caption && (
                          <p className="mt-3 text-sm text-slate-700 dark:text-sky-50/90 leading-relaxed whitespace-pre-line">
                            {post.caption}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-200/75 dark:border-white/10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLike(post.id)}
                            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-all active:scale-95 ${
                              liked
                                ? 'bg-rose-500/15 dark:bg-rose-500/25 border-rose-300 dark:border-rose-400/50 text-rose-700 dark:text-rose-100'
                                : 'bg-slate-100/80 dark:bg-white/8 hover:bg-slate-200/75 dark:hover:bg-white/15 border-slate-200/80 dark:border-white/12 text-slate-700 dark:text-sky-100'
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                liked
                                  ? 'fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-300'
                                  : ''
                              }`}
                            />
                            <span className="tabular-nums">{post.likesCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSharePost(post)}
                            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold bg-slate-100/80 dark:bg-white/8 hover:bg-slate-200/75 dark:hover:bg-white/15 border border-slate-200/80 dark:border-white/12 text-slate-700 dark:text-sky-100 transition-colors active:scale-95"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                                <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'مشاركة' : 'Share'}</span>
                              </>
                            )}
                          </button>
                        </div>

                        {isOwner &&
                          (awaitingDelete ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(post.id)}
                                className="min-h-[38px] rounded-xl bg-rose-600 hover:bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white transition-colors"
                              >
                                {lang === 'ar' ? 'تأكيد' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[38px] rounded-xl bg-slate-200 dark:bg-white/15 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-white transition-colors"
                              >
                                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(post.id)}
                              aria-label={lang === 'ar' ? 'حذف المشاركة' : 'Delete post'}
                              className="min-h-[40px] inline-flex items-center gap-1 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/30 border border-rose-200 dark:border-rose-300/25 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-100 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                            </button>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      )}

      {/* Enhanced Lightbox */}
      {lightboxPost && lightboxPost.mediaType === 'image' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPost(null)}
          className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-3xl bg-[#071630]/95 border border-sky-300/20 overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxPost(null)}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="absolute top-3 end-3 z-20 min-h-[44px] min-w-[44px] rounded-xl bg-slate-950/75 hover:bg-slate-800 text-white border border-white/25 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {photoPosts.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx =
                      (currentLightboxIndex - 1 + photoPosts.length) % photoPosts.length;
                    setLightboxPost(photoPosts[nextIdx]);
                  }}
                  aria-label={lang === 'ar' ? 'الصورة السابقة' : 'Previous photo'}
                  className="absolute top-1/2 -translate-y-1/2 start-3 z-20 min-h-[44px] min-w-[44px] rounded-xl bg-slate-950/75 hover:bg-slate-800 text-white border border-white/25 flex items-center justify-center transition-colors"
                >
                  {lang === 'ar' ? (
                    <ChevronRight className="w-5 h-5" />
                  ) : (
                    <ChevronLeft className="w-5 h-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (currentLightboxIndex + 1) % photoPosts.length;
                    setLightboxPost(photoPosts[nextIdx]);
                  }}
                  aria-label={lang === 'ar' ? 'الصورة التالية' : 'Next photo'}
                  className="absolute top-1/2 -translate-y-1/2 end-3 z-20 min-h-[44px] min-w-[44px] rounded-xl bg-slate-950/75 hover:bg-slate-800 text-white border border-white/25 flex items-center justify-center transition-colors"
                >
                  {lang === 'ar' ? (
                    <ChevronLeft className="w-5 h-5" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </button>
              </>
            )}

            <img
              src={resolveBackendUrl(lightboxPost.mediaUrl)}
              alt={lightboxPost.caption || lightboxPost.cityName}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 sm:p-5 text-white flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
              <div>
                <p className="text-sm font-extrabold">
                  {lightboxPost.authorName} · {lightboxPost.cityName}
                </p>
                {lightboxPost.caption && (
                  <p className="text-xs text-sky-100/85 mt-1">{lightboxPost.caption}</p>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-sky-200/80 tabular-nums">
                {photoPosts.length > 1 && currentLightboxIndex >= 0 && (
                  <span>
                    {currentLightboxIndex + 1} / {photoPosts.length}
                  </span>
                )}
                <span>{formatTimestamp(lightboxPost.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
