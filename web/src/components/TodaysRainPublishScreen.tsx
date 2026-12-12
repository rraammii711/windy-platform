import React, {useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CloudRain,
  Eye,
  Film,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  UploadCloud,
  User,
  Video,
  X,
} from 'lucide-react';
import type {City, Language} from '../types/weather';
import {hapticImpactLight, hapticSelection} from '../utils/haptics';

interface TodaysRainPublishScreenProps {
  lang: Language;
  cities: City[];
  quickCitySuggestions: City[];
  authorName: string;
  setAuthorName: (v: string) => void;
  cityName: string;
  setCityName: (v: string) => void;
  caption: string;
  setCaption: (v: string) => void;
  selectedFile: File | null;
  previewUrl: string | null;
  previewMediaType: 'image' | 'video' | null;
  onFileSelected: (file: File | undefined) => void;
  onClearFile: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onBackToFeed: () => void;
  submitting: boolean;
  errorMsg: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const CONDITION_PRESETS_AR = [
  'أمطار غزيرة الآن',
  'زخات مطر متوسطة',
  'سحب ركامية ورعد وبرق',
  'جريان السيول في الأودية',
  'أجواء ضبابية ورذاذ منعش',
];

const CONDITION_PRESETS_EN = [
  'Heavy rainfall right now',
  'Moderate rain showers',
  'Thunderclouds & lightning',
  'Flash flood flow in wadi',
  'Misty fog & light drizzle',
];

export const TodaysRainPublishScreen: React.FC<TodaysRainPublishScreenProps> = ({
  lang,
  cities,
  quickCitySuggestions,
  authorName,
  setAuthorName,
  cityName,
  setCityName,
  caption,
  setCaption,
  selectedFile,
  previewUrl,
  previewMediaType,
  onFileSelected,
  onClearFile,
  onSubmit,
  onBackToFeed,
  submitting,
  errorMsg,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const presets = lang === 'ar' ? CONDITION_PRESETS_AR : CONDITION_PRESETS_EN;

  const displayAuthor =
    authorName.trim() || (lang === 'ar' ? 'راصد طقس اليمن' : 'Yemen Weather Observer');
  const displayCity = cityName.trim() || (lang === 'ar' ? 'اليمن' : 'Yemen');
  const authorInitial = (displayAuthor[0] || 'Y').toUpperCase();

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFileSelected(e.target.files?.[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    onFileSelected(e.dataTransfer.files?.[0]);
  };

  const appendPreset = (phrase: string) => {
    hapticSelection();
    const trimmed = caption.trim();
    if (!trimmed) {
      setCaption(phrase);
      return;
    }
    if (trimmed.includes(phrase)) return;
    const joined = `${trimmed} · ${phrase}`;
    setCaption(joined.slice(0, 400));
  };

  return (
    <div data-testid="rain-screen-publish" className="space-y-5 pb-8">
      {/* Studio Header Bar */}
      <header className="app-card rounded-3xl px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            data-testid="rain-back-feed-btn"
            onClick={() => {
              hapticImpactLight();
              onBackToFeed();
            }}
            className="app-btn-secondary px-3.5 py-2 text-xs sm:text-sm shrink-0"
          >
            <BackIcon className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'العودة للمنشورات' : 'Back to Posts'}</span>
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-extrabold text-[#0B234A] dark:text-white truncate">
              {lang === 'ar' ? 'استوديو نشر أمطار اليوم' : "Publish Today's Rain"}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-sky-100/75 truncate">
              {lang === 'ar'
                ? 'شاشة مخصصة لتوثيق الهطول والسيول · صور أو فيديو حتى 30 ميجابايت'
                : 'Dedicated upload studio · Photos or short clips up to 30 MB'}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-sky-200/75">
          <CloudRain className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>{lang === 'ar' ? 'نشر مباشر للمتابعين' : 'Instant Public Broadcast'}</span>
        </div>
      </header>

      {/* Dedicated 2-Column Studio Form */}
      <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Start Column: Media Upload Stage + Live Card Preview */}
        <div className="lg:col-span-7 space-y-5">
          <section className="app-card rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-300 shrink-0">
                  <Camera className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#0B234A] dark:text-white">
                    {lang === 'ar' ? '1. التقط أو اختر الوسائط' : '1. Choose Photo or Video'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-sky-100/70">
                    {lang === 'ar'
                      ? 'JPG, PNG, WebP · MP4, WebM, MOV'
                      : 'JPG, PNG, WebP · MP4, WebM, MOV'}
                  </p>
                </div>
              </div>

              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    hapticImpactLight();
                    if (fileInputRef.current) fileInputRef.current.click();
                  }}
                  className="app-btn-secondary px-3.5 py-2 text-xs shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'ar' ? 'تبديل الملف' : 'Replace'}</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              id="rain-media-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,video/ogg"
              onChange={handleSelectFile}
              className="sr-only"
            />

            {!previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDrop}
                className={`relative overflow-hidden rounded-2xl border-2 border-dashed min-h-[280px] sm:min-h-[340px] p-6 flex flex-col items-center justify-center text-center transition-colors ${
                  isDraggingFile
                    ? 'border-sky-400 bg-sky-500/12'
                    : 'border-slate-300/90 dark:border-sky-300/25 bg-gradient-to-br from-sky-50/85 via-white to-slate-50/90 dark:from-[#06142B] dark:via-[#081D3E] dark:to-[#0B2854] hover:border-sky-400'
                }`}
              >
                <div className="w-16 h-16 rounded-2xl bg-sky-500/12 dark:bg-sky-400/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-300 mb-4 shadow-sm">
                  <UploadCloud className="w-8 h-8" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-[#0B234A] dark:text-white">
                  {lang === 'ar'
                    ? 'اسحب صورة أو فيديو المطر وأفلته هنا'
                    : 'Drag and drop your rain photo or video'}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 max-w-md leading-relaxed">
                  {lang === 'ar'
                    ? 'أو اختر مباشرة من كاميرا الجوال أو ألبوم الصور بجودة عالية حتى 30 ميجابايت.'
                    : 'Or pick directly from your camera roll or device storage up to 30 MB.'}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <label
                    htmlFor="rain-media-file"
                    className="app-btn-primary px-6 py-3 text-xs sm:text-sm cursor-pointer"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>{lang === 'ar' ? 'اختيار من الجهاز' : 'Choose from Device'}</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/80 dark:border-sky-300/20">
                <div className="relative aspect-[16/10] w-full bg-black flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      hapticImpactLight();
                      onClearFile();
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label={lang === 'ar' ? 'إزالة الوسائط' : 'Remove media'}
                    className="absolute top-3 end-3 z-10 min-h-[42px] min-w-[42px] rounded-xl bg-slate-950/80 hover:bg-rose-600 text-white border border-white/25 flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {previewMediaType === 'video' ? (
                    <video
                      src={previewUrl}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt={lang === 'ar' ? 'معاينة صورة المطر' : 'Rainfall photo preview'}
                      className="w-full h-full object-contain"
                    />
                  )}
                </div>

                {selectedFile && (
                  <div className="px-4 py-2.5 bg-slate-900/95 text-xs text-sky-100/90 flex items-center justify-between gap-3 border-t border-white/10 tabular-nums">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {previewMediaType === 'video' ? (
                        <Film className="w-4 h-4 text-sky-300 shrink-0" />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-sky-300 shrink-0" />
                      )}
                      <span className="truncate font-medium">{selectedFile.name}</span>
                    </span>
                    <span className="shrink-0 font-bold text-sky-200">
                      {formatFileSize(selectedFile.size)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Live Feed Card Preview */}
          <section className="app-card rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-600 dark:text-sky-200/85">
                <Eye className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>
                  {lang === 'ar' ? 'معاينة البطاقة في شاشة المنشورات' : 'Live Feed Card Preview'}
                </span>
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-sky-200/65">
                {displayCity}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white/70 dark:bg-[#071630]/80 p-3.5 flex items-start gap-3.5">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center relative">
                {previewUrl ? (
                  previewMediaType === 'video' ? (
                    <Video className="w-7 h-7 text-sky-300" />
                  ) : (
                    <img
                      src={previewUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <CloudRain className="w-7 h-7 text-sky-400/75" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#0EA5E9] to-[#0B234A] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    {authorInitial}
                  </span>
                  <span className="text-xs font-extrabold text-[#0B234A] dark:text-white truncate">
                    {displayAuthor}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 truncate">
                    {displayCity}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-sky-100/80 line-clamp-2 leading-relaxed">
                  {caption.trim() ||
                    (lang === 'ar'
                      ? 'سيظهر وصفك للحالة الجوية هنا بعد كتابته في لوحة التفاصيل.'
                      : 'Your weather observation note will appear here once entered.')}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* End Column: Observer Info, City Selection, Observation Details & Publish Action */}
        <section className="lg:col-span-5 app-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="pb-3.5 border-b border-slate-200/75 dark:border-white/10">
            <h2 className="text-sm sm:text-base font-extrabold text-[#0B234A] dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>{lang === 'ar' ? '2. تفاصيل الرصد والموقع' : '2. Location & Report Details'}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-sky-100/75">
              {lang === 'ar'
                ? 'حدد المدينة وأضف وصفاً موجزاً ليساعد المتابعين على معرفة شدة الحالة.'
                : 'Specify the city and add a concise note to help others track conditions.'}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="rain-author-input"
                className="block text-xs font-bold text-slate-700 dark:text-sky-100/90 mb-1.5"
              >
                {lang === 'ar' ? 'اسم الراصد (اختياري)' : 'Observer Name (Optional)'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 dark:text-sky-300/70 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="rain-author-input"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  maxLength={60}
                  placeholder={lang === 'ar' ? 'مثال: أحمد اليماني' : 'e.g. Ahmed Al-Yamani'}
                  className="w-full min-h-[46px] rounded-xl bg-slate-50/90 dark:bg-[#071630]/85 border border-slate-200 dark:border-sky-300/20 ps-10 pe-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-200/45 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="rain-city-input"
                className="block text-xs font-bold text-slate-700 dark:text-sky-100/90 mb-1.5"
              >
                {lang === 'ar' ? 'المدينة أو المديرية' : 'City or District'}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 dark:text-sky-300/70 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="rain-city-input"
                  type="text"
                  list="yemen-rain-cities"
                  value={cityName}
                  onChange={(e) => setCityName(e.target.value)}
                  maxLength={60}
                  placeholder={
                    lang === 'ar'
                      ? 'صنعاء، عدن، تعز، إب، المكلا...'
                      : "Sana'a, Aden, Taiz, Ibb, Al-Mukalla..."
                  }
                  className="w-full min-h-[46px] rounded-xl bg-slate-50/90 dark:bg-[#071630]/85 border border-slate-200 dark:border-sky-300/20 ps-10 pe-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-200/45 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <datalist id="yemen-rain-cities">
                  {cities.map((c) => (
                    <option key={c.id} value={lang === 'ar' ? c.nameAr : c.nameEn} />
                  ))}
                </datalist>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {quickCitySuggestions.map((c) => {
                  const label = lang === 'ar' ? c.nameAr : c.nameEn;
                  const active = cityName === label;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        hapticSelection();
                        setCityName(label);
                      }}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#0B234A] dark:bg-sky-500 border-[#0B234A] dark:border-sky-400 text-white'
                          : 'bg-slate-100/90 dark:bg-white/8 border-slate-200 dark:border-white/15 text-slate-700 dark:text-sky-100 hover:bg-sky-50 dark:hover:bg-white/15'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="rain-caption-input"
                  className="text-xs font-bold text-slate-700 dark:text-sky-100/90"
                >
                  {lang === 'ar' ? 'وصف الحالة الجوية (اختياري)' : 'Weather Observation (Optional)'}
                </label>
                <span className="text-[11px] font-semibold text-slate-400 dark:text-sky-200/55 tabular-nums">
                  {caption.length} / 400
                </span>
              </div>

              <textarea
                id="rain-caption-input"
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={400}
                placeholder={
                  lang === 'ar'
                    ? 'صف غزارة المطر، البروق، الضباب، أو جريان السيول في منطقتك...'
                    : 'Describe rainfall intensity, lightning, fog, or valley flow in your area...'
                }
                className="w-full rounded-xl bg-slate-50/90 dark:bg-[#071630]/85 border border-slate-200 dark:border-sky-300/20 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-200/45 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
              />

              <div className="mt-2.5">
                <span className="block text-[11px] font-semibold text-slate-500 dark:text-sky-200/70 mb-1.5">
                  {lang === 'ar' ? 'إضافة وصف سريع:' : 'Quick condition descriptors:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {presets.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => appendPreset(phrase)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-50/90 dark:bg-sky-500/12 border border-sky-200/80 dark:border-sky-300/20 text-[#026AA7] dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors whitespace-nowrap"
                    >
                      + {phrase}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-300/35 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-100"
            >
              {errorMsg}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200/75 dark:border-white/10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                hapticImpactLight();
                onBackToFeed();
              }}
              className="app-btn-secondary px-5 py-3 text-xs sm:text-sm whitespace-nowrap"
            >
              <span>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</span>
            </button>

            <button
              type="submit"
              disabled={submitting || !selectedFile}
              className="app-btn-primary px-6 py-3 text-xs sm:text-sm disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap flex-1 sm:flex-initial"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Send className="w-4 h-4 shrink-0" />
              )}
              <span>
                {submitting
                  ? lang === 'ar'
                    ? 'جاري الرفع والنشر...'
                    : 'Uploading & Publishing...'
                  : lang === 'ar'
                    ? 'نشر في أمطار اليوم'
                    : "Publish to Today's Rain"}
              </span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
};
