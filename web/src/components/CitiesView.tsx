import React, {useState} from 'react';
import {ArrowLeftRight, MapPin, Navigation, Search, Star} from 'lucide-react';
import {useApp} from '../context/AppContext';
import {classifyWmoCode, convertTemp, convertWind, windUnitLabel} from '../utils/weatherLogic';
import type {City, WeatherBundle} from '../types/weather';

export const CitiesView: React.FC = () => {
  const {
    lang,
    tempUnit,
    windUnit,
    weatherSource,
    cities,
    favoriteIds,
    toggleFavorite,
    selectCity,
    setActiveTab,
    requestGpsLocation,
    selectedCityId,
  } = useApp();

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<City[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  // Comparison state
  const [compareIds, setCompareIds] = useState<string[]>(['mukalla', 'seiyun']);
  const [compareData, setCompareData] = useState<Record<string, WeatherBundle>>({});
  const [comparing, setComparing] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/cities/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.cities || []);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleGps = async () => {
    setGpsStatus(lang === 'ar' ? 'جارٍ تحديد الموقع...' : 'Locating...');
    const ok = await requestGpsLocation();
    if (ok) {
      setGpsStatus(lang === 'ar' ? 'تم تحديث موقعك عبر GPS' : 'GPS location updated');
      setActiveTab('home');
    } else {
      setGpsStatus(lang === 'ar' ? 'تعذر الوصول للموقع — تأكد من الصلاحية' : 'Location permission denied or unavailable');
    }
  };

  const runComparison = async () => {
    if (compareIds.length < 2) return;
    setComparing(true);
    try {
      const entries = await Promise.all(
        compareIds.map(async (id) => {
          const res = await fetch(
            `/api/weather?cityId=${encodeURIComponent(id)}&source=${encodeURIComponent(weatherSource)}`,
          );
          if (!res.ok) return null;
          const b = (await res.json()) as WeatherBundle;
          return [id, b] as const;
        }),
      );
      const map: Record<string, WeatherBundle> = {};
      for (const entry of entries) {
        if (entry) map[entry[0]] = entry[1];
      }
      setCompareData(map);
    } finally {
      setComparing(false);
    }
  };

  const toggleCompareCity = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const normalizeSearch = (text: string) =>
    text
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();

  const qNorm = normalizeSearch(query);
  const filteredCities = qNorm
    ? cities.filter(
        (c) =>
          normalizeSearch(c.nameAr).includes(qNorm) ||
          normalizeSearch(c.nameEn).includes(qNorm) ||
          normalizeSearch(c.regionAr).includes(qNorm) ||
          normalizeSearch(c.regionEn).includes(qNorm),
      )
    : cities;

  const yemenCities = filteredCities.filter((c) => c.isYemen);
  const globalCities = filteredCities.filter((c) => !c.isYemen);

  const renderCityCard = (c: City) => {
    const isFav = favoriteIds.includes(c.id);
    const isSelected = c.id === selectedCityId;
    return (
      <div
        key={c.id}
        className={`rounded-2xl border p-4 flex items-center justify-between gap-3 transition-colors ${
          isSelected
            ? 'bg-sky-50/95 dark:bg-sky-950/75 border-sky-400 dark:border-sky-400/60 shadow-sm'
            : 'app-card'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            selectCity(c);
            setActiveTab('home');
          }}
          className="flex-1 text-start min-h-[44px]"
        >
          <p className="font-bold text-slate-900 dark:text-white text-sm">
            {lang === 'ar' ? c.nameAr : c.nameEn}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'ar' ? `${c.regionAr} · ${c.countryAr}` : `${c.regionEn} · ${c.countryEn}`}
          </p>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label={lang === 'ar' ? `إضافة ${c.nameAr} للمقارنة` : `Compare ${c.nameEn}`}
            onClick={() => toggleCompareCity(c.id)}
            className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-xs font-bold transition-colors ${
              compareIds.includes(c.id)
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={lang === 'ar' ? `تفضيل ${c.nameAr}` : `Favorite ${c.nameEn}`}
            onClick={() => toggleFavorite(c.id)}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
          >
            <Star
              className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-400'}`}
            />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Search + GPS Header */}
      <section className="app-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#0B234A] dark:text-white">
              {lang === 'ar' ? 'المدن والمناطق والبحث العالمي' : 'Cities, Regions & Global Search'}
            </h1>
            <p className="text-xs text-slate-600 dark:text-sky-100/75 mt-0.5">
              {lang === 'ar'
                ? 'تغطية شاملة لجميع محافظات ومدن اليمن ومدن العالم'
                : 'Full coverage for all Yemen governorates, cities, and global hubs'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleGps}
            className="app-btn-primary px-4 py-2 text-xs"
          >
            <Navigation className="w-4 h-4" />
            <span>{lang === 'ar' ? 'موقعي عبر GPS' : 'Use GPS Location'}</span>
          </button>
        </div>

        {gpsStatus && <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">{gpsStatus}</p>}

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) setSearchResults(null);
              }}
              placeholder={lang === 'ar' ? 'ابحث عن أي مدينة في اليمن أو العالم...' : 'Search any city in Yemen or worldwide...'}
              className="w-full min-h-[46px] ps-10 pe-4 rounded-xl border border-slate-200 dark:border-sky-300/20 bg-white/95 dark:bg-[#071630]/85 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="app-btn-primary px-5 text-xs disabled:opacity-50"
          >
            {searching ? '...' : lang === 'ar' ? 'بحث' : 'Search'}
          </button>
        </form>
      </section>

      {/* Search Results */}
      {searchResults && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-[#0B234A] dark:text-slate-100">
            {lang === 'ar' ? `نتائج البحث (${searchResults.length})` : `Search Results (${searchResults.length})`}
          </h2>
          {searchResults.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {lang === 'ar' ? 'لم يتم العثور على مدن مطابقة.' : 'No matching cities found.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {searchResults.map(renderCityCard)}
            </div>
          )}
        </section>
      )}

      {/* City Comparison Tool */}
      <section className="app-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B234A] dark:text-white">
              {lang === 'ar' ? 'مقارنة الطقس بين المدن' : 'Compare Cities Weather'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-sky-100/75">
              {lang === 'ar'
                ? 'اضغط على أيقونة المقارنة بجانب 2–3 مدن ثم اعرض المقارنة المباشرة'
                : 'Select 2–3 cities via the compare icon and view live side-by-side metrics'}
            </p>
          </div>
          <button
            type="button"
            onClick={runComparison}
            disabled={comparing || compareIds.length < 2}
            className="app-btn-primary px-4 py-2 text-xs disabled:opacity-50"
          >
            {comparing
              ? lang === 'ar' ? 'جارٍ المقارنة...' : 'Comparing...'
              : lang === 'ar' ? `مقارنة (${compareIds.length})` : `Compare (${compareIds.length})`}
          </button>
        </div>

        {Object.keys(compareData).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {compareIds.map((id) => {
              const b = compareData[id];
              if (!b) return null;
              const cond = classifyWmoCode(b.current.weatherCode);
              return (
                <div
                  key={id}
                  className="rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700 p-4 space-y-2 tabular-nums"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {lang === 'ar' ? b.city.nameAr : b.city.nameEn}
                    </span>
                    <span className="text-xl font-extrabold text-sky-700 dark:text-sky-300">
                      {b.current.tempC !== null ? `${convertTemp(b.current.tempC, tempUnit)}°${tempUnit}` : '--'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {lang === 'ar' ? cond.labelAr : cond.labelEn}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
                    <span>
                      {lang === 'ar' ? 'الرطوبة' : 'Humidity'}:{' '}
                      {b.current.humidity !== null ? `${Math.round(b.current.humidity)}%` : '--'}
                    </span>
                    <span>
                      {lang === 'ar' ? 'الرياح' : 'Wind'}:{' '}
                      {b.current.windSpeedKmh !== null
                        ? `${convertWind(b.current.windSpeedKmh, windUnit)} ${windUnitLabel(windUnit, lang)}`
                        : '--'}
                    </span>
                    <span>UV: {b.current.uvIndex !== null ? b.current.uvIndex.toFixed(1) : '--'}</span>
                    <span>AQI: {b.current.aqi !== null ? Math.round(b.current.aqi) : '--'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Yemen Governorates & Cities */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <MapPin className="w-4 h-4 text-sky-600" />
          <span>
            {lang === 'ar'
              ? `مدن ومحافظات اليمن (${yemenCities.length})`
              : `All Yemen Governorates & Cities (${yemenCities.length})`}
          </span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {yemenCities.map(renderCityCard)}
        </div>
      </section>

      {/* Featured Global Cities */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {lang === 'ar'
            ? `مدن عربية وعالمية (${globalCities.length})`
            : `Regional & Global Cities (${globalCities.length})`}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {globalCities.map(renderCityCard)}
        </div>
      </section>
    </div>
  );
};
