import React, { useEffect, useState } from "react";

interface City {
  name: string;
  region: string;
  lat: number;
  lon: number;
}

interface CityWeather {
  temp: number;
  wind: number;
  humidity: number;
  pressure: number;
  rain: number;
  code: number;
}

interface ModelSummary {
  model: string;
  label: string;
  temp: number;
  wind: number;
  rain: number;
  pressure: number;
}

const YEMEN_CITIES: City[] = [
  { name: "صنعاء", region: "الأمانة", lat: 15.3694, lon: 44.191 },
  { name: "عدن", region: "الساحل", lat: 12.7855, lon: 45.0187 },
  { name: "المكلا", region: "حضرموت", lat: 14.5425, lon: 49.1242 },
  { name: "سيئون", region: "حضرموت الوادي", lat: 15.943, lon: 48.787 },
  { name: "تعز", region: "المرتفعات", lat: 13.5776, lon: 44.0178 },
  { name: "الحديدة", region: "تهامة", lat: 14.7979, lon: 42.953 },
  { name: "إب", region: "المرتفعات", lat: 13.9667, lon: 44.1833 },
  { name: "سقطرى", region: "الأرخبيل", lat: 12.6489, lon: 54.0189 }
];

function weatherLabel(code: number): { text: string; icon: string } {
  if (code === 0) return { text: "صحو صافي", icon: "☀️" };
  if (code <= 3) return { text: "غائم جزئياً", icon: "⛅" };
  if (code <= 48) return { text: "ضباب / غبار خفيف", icon: "🌫️" };
  if (code <= 67) return { text: "أمطار خفيفة - متوسطة", icon: "🌧️" };
  if (code <= 82) return { text: "زخات مطرية", icon: "🌦️" };
  return { text: "عواصف رعدية", icon: "⛈️" };
}

export default function App() {
  const [tab, setTab] = useState<"home" | "radar" | "models">("home");
  const [selectedCity, setSelectedCity] = useState<City>(YEMEN_CITIES[2]);
  const [cityData, setCityData] = useState<Record<string, CityWeather>>({});
  const [models, setModels] = useState<ModelSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') setInstallPrompt(null);
    } else {
      setShowIosHint(true);
    }
  };

  useEffect(() => {
    const fetchAllCities = async () => {
      try {
        const lats = YEMEN_CITIES.map((c) => c.lat).join(",");
        const lons = YEMEN_CITIES.map((c) => c.lon).join(",");
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,surface_pressure,wind_speed_10m&timezone=Asia%2FAden`
        );
        const raw = await res.json();
        const arr = Array.isArray(raw) ? raw : [raw];
        const next: Record<string, CityWeather> = {};
        YEMEN_CITIES.forEach((city, idx) => {
          const cur = arr[idx]?.current;
          if (cur) {
            next[city.name] = {
              temp: Math.round(cur.temperature_2m),
              wind: Math.round(cur.wind_speed_10m),
              humidity: Math.round(cur.relative_humidity_2m),
              pressure: Math.round(cur.surface_pressure),
              rain: Number(cur.precipitation || 0),
              code: Number(cur.weather_code || 0)
            };
          }
        });
        setCityData(next);
      } catch {}
    };
    fetchAllCities();
  }, []);

  useEffect(() => {
    if (tab !== "models") return;
    const fetchModels = async () => {
      setLoading(true);
      try {
        const defs = [
          { id: "ecmwf_ifs025", label: "ECMWF الأوروبي (0.25°)" },
          { id: "gfs_seamless", label: "GFS الأمريكي" },
          { id: "icon_seamless", label: "ICON الألماني" }
        ];
        const results = await Promise.all(
          defs.map(async (d) => {
            const r = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${selectedCity.lat}&longitude=${selectedCity.lon}&hourly=temperature_2m,precipitation,wind_speed_10m,pressure_msl&models=${d.id}&forecast_days=1`
            );
            const j = await r.json();
            return {
              model: d.id,
              label: d.label,
              temp: Number(j?.hourly?.temperature_2m?.[0] ?? 0),
              wind: Number(j?.hourly?.wind_speed_10m?.[0] ?? 0),
              rain: Number(j?.hourly?.precipitation?.[0] ?? 0),
              pressure: Math.round(Number(j?.hourly?.pressure_msl?.[0] ?? 1013))
            };
          })
        );
        setModels(results);
      } catch {}
      setLoading(false);
    };
    fetchModels();
  }, [tab, selectedCity]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=1&language=ar`
      );
      const data = await res.json();
      if (data?.results?.[0]) {
        const hit = data.results[0];
        const customCity: City = {
          name: hit.name,
          region: hit.admin1 || hit.country || "اليمن",
          lat: hit.latitude,
          lon: hit.longitude
        };
        setSelectedCity(customCity);
        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,surface_pressure,wind_speed_10m`
        );
        const wJson = await wRes.json();
        if (wJson?.current) {
          setCityData((prev) => ({
            ...prev,
            [customCity.name]: {
              temp: Math.round(wJson.current.temperature_2m),
              wind: Math.round(wJson.current.wind_speed_10m),
              humidity: Math.round(wJson.current.relative_humidity_2m),
              pressure: Math.round(wJson.current.surface_pressure),
              rain: Number(wJson.current.precipitation || 0),
              code: Number(wJson.current.weather_code || 0)
            }
          }));
        }
      }
    } catch {}
  };

  const current = cityData[selectedCity.name];
  const wInfo = weatherLabel(current?.code ?? 0);

  return (
    <div dir="rtl" className="min-h-screen bg-[#050E1D] text-slate-100 flex flex-col pb-20">
      <header className="sticky top-0 z-30 bg-[#050E1D]/85 backdrop-blur-xl border-b border-slate-800/80 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/logo.jpg" alt="شعار طقس اليمن" className="w-10 h-10 rounded-xl object-cover border border-amber-400/30 shadow-lg" />
          <div>
            <h1 className="text-base font-extrabold text-white leading-tight">طقس اليمن</h1>
            <p className="text-[11px] text-sky-400">الرادار المباشر وتوقعات النماذج</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-1 justify-end max-w-sm">
          <form onSubmit={handleSearch} className="flex-1 max-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مدينة..."
              className="w-full bg-slate-900/90 border border-slate-700/70 rounded-full px-3.5 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
            />
          </form>
          {!isInstalled && (
            <button
              onClick={handleInstallClick}
              className="shrink-0 bg-gradient-to-l from-sky-500 to-cyan-400 text-slate-950 font-extrabold text-xs px-3 py-1.5 rounded-full shadow-lg hover:brightness-110 transition cursor-pointer"
            >
              ⬇ تثبيت التطبيق
            </button>
          )}
        </div>
      </header>

      {showIosHint && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowIosHint(false)}>
          <div className="bg-[#0B1B36] border border-sky-400/30 rounded-3xl p-5 max-w-sm w-full text-right shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-3">
              <img src="/icon-192.png" alt="طقس اليمن" className="w-12 h-12 rounded-2xl border border-amber-400/40" />
              <div>
                <h3 className="font-black text-base text-white">تثبيت تطبيق طقس اليمن</h3>
                <p className="text-xs text-sky-300">على هاتفك خلال ثوانٍ</p>
              </div>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed mb-4">
              على <strong>آيفون (Safari)</strong>: اضغط زر المشاركة (⬆️) بالأسفل ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.<br />
              على <strong>أندرويد (Chrome)</strong>: اضغط قائمة المتصفح (⋮) ثم اختر <strong>تثبيت التطبيق</strong>.
            </p>
            <button onClick={() => setShowIosHint(false)} className="w-full bg-sky-500 text-slate-950 font-bold text-xs py-2.5 rounded-xl cursor-pointer">
              فهمت
            </button>
          </div>
        </div>
      )}

      {tab === "home" && (
        <main className="max-w-3xl w-full mx-auto p-4 space-y-4">
          <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#0B1B36] to-slate-900 border border-sky-500/20 p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-amber-300 font-semibold">{selectedCity.region}</span>
                <h2 className="text-2xl font-black mt-0.5">{selectedCity.name}</h2>
                <p className="text-sm text-slate-300 mt-1">{wInfo.icon} {wInfo.text}</p>
              </div>
              <div className="text-left">
                <div className="text-5xl font-black text-sky-300">{current ? `${current.temp}°` : "--"}</div>
                <div className="text-[11px] text-slate-400 mt-1">مباشر • Open-Meteo</div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-5 text-center">
              <div className="bg-slate-950/60 rounded-2xl p-2.5 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">الرياح</div>
                <div className="text-sm font-bold text-white mt-0.5">{current ? `${current.wind} كم/س` : "--"}</div>
              </div>
              <div className="bg-slate-950/60 rounded-2xl p-2.5 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">الرطوبة</div>
                <div className="text-sm font-bold text-white mt-0.5">{current ? `${current.humidity}%` : "--"}</div>
              </div>
              <div className="bg-slate-950/60 rounded-2xl p-2.5 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">الضغط</div>
                <div className="text-sm font-bold text-white mt-0.5">{current ? `${current.pressure}` : "--"}</div>
              </div>
              <div className="bg-slate-950/60 rounded-2xl p-2.5 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">الأمطار</div>
                <div className="text-sm font-bold text-sky-300 mt-0.5">{current ? `${current.rain} مم` : "--"}</div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <button onClick={() => setTab("radar")} className="rounded-[22px] bg-gradient-to-br from-sky-500/20 to-slate-900 border border-sky-400/30 p-4 text-right hover:border-sky-400 transition">
              <div className="text-2xl mb-1">📡</div>
              <div className="font-bold text-sm">خريطة الرادار الحية</div>
              <div className="text-[11px] text-slate-400 mt-0.5">الرياح والسحب والبروق عبر WebGL</div>
            </button>
            <button onClick={() => setTab("models")} className="rounded-[22px] bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-400/30 p-4 text-right hover:border-amber-400 transition">
              <div className="text-2xl mb-1">📊</div>
              <div className="font-bold text-sm">مقارنة النماذج</div>
              <div className="text-[11px] text-slate-400 mt-0.5">ECMWF و GFS و ICON</div>
            </button>
          </section>

          <section>
            <h3 className="text-sm font-bold text-slate-300 mb-2.5">المدن اليمنية</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {YEMEN_CITIES.map((city) => {
                const cw = cityData[city.name];
                const active = selectedCity.name === city.name;
                return (
                  <button
                    key={city.name}
                    onClick={() => setSelectedCity(city)}
                    className={`rounded-2xl p-3 text-right border transition ${
                      active ? "bg-sky-500/20 border-sky-400" : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{city.name}</span>
                      <span className="text-base">{weatherLabel(cw?.code ?? 0).icon}</span>
                    </div>
                    <div className="text-lg font-black text-sky-300 mt-1">{cw ? `${cw.temp}°` : "--"}</div>
                    <div className="text-[10px] text-slate-400">{city.region}</div>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      )}

      {tab === "radar" && (
        <main className="flex-1 w-full h-[calc(100vh-124px)]">
          <iframe
            src="/map.html"
            title="خريطة رادار طقس اليمن"
            className="w-full h-full border-0"
            allow="geolocation"
          />
        </main>
      )}

      {tab === "models" && (
        <main className="max-w-3xl w-full mx-auto p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">مقارنة النماذج العالمية — {selectedCity.name}</h2>
            <span className="text-xs text-slate-400">{loading ? "جاري التحديث..." : "محدث الآن"}</span>
          </div>
          <div className="space-y-2.5">
            {models.map((m) => (
              <div key={m.model} className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-sky-300">{m.label}</div>
                  <div className="text-xs text-slate-400 mt-1">الضغط: {m.pressure} hPa • الأمطار: {m.rain} مم</div>
                </div>
                <div className="text-left">
                  <div className="text-xl font-black">{m.temp.toFixed(1)}°</div>
                  <div className="text-xs text-slate-300">💨 {m.wind.toFixed(1)} كم/س</div>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#050E1D]/95 backdrop-blur-xl border-t border-slate-800 px-6 py-2 flex justify-around">
        <button onClick={() => setTab("home")} className={`flex flex-col items-center text-xs ${tab === "home" ? "text-sky-400 font-bold" : "text-slate-400"}`}>
          <span className="text-lg">🏠</span>
          <span>الرئيسية</span>
        </button>
        <button onClick={() => setTab("radar")} className={`flex flex-col items-center text-xs ${tab === "radar" ? "text-sky-400 font-bold" : "text-slate-400"}`}>
          <span className="text-lg">📡</span>
          <span>الرادار</span>
        </button>
        <button onClick={() => setTab("models")} className={`flex flex-col items-center text-xs ${tab === "models" ? "text-sky-400 font-bold" : "text-slate-400"}`}>
          <span className="text-lg">📊</span>
          <span>النماذج</span>
        </button>
      </nav>
    </div>
  );
}
