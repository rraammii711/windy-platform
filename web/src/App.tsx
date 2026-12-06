import React, { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

interface LayerDef {
  id: string;
  name: string;
  unit: string;
  icon: string;
  colors: string[];
}

const WEATHER_LAYERS: LayerDef[] = [
  { id: "wind", name: "الرياح", unit: "م/ث", icon: "💨", colors: ["#1e3a8a", "#0284c7", "#10b981", "#facc15", "#ef4444"] },
  { id: "temp", name: "الحرارة", unit: "°م", icon: "🌡️", colors: ["#3b82f6", "#06b6d4", "#22c55e", "#f97316", "#dc2626"] },
  { id: "rain", name: "الأمطار", unit: "مم", icon: "🌧️", colors: ["#0f172a", "#0369a1", "#38bdf8", "#818cf8", "#c084fc"] },
  { id: "rain_forecast", name: "توقعات الأمطار", unit: "مم/س", icon: "🌦️", colors: ["#0f172a", "#0284c7", "#34d399", "#fbbf24", "#f43f5e"] },
  { id: "rain_acc", name: "تراكم الأمطار", unit: "مم", icon: "💧", colors: ["#1e1b4b", "#1d4ed8", "#06b6d4", "#a855f7", "#ec4899"] },
  { id: "clouds", name: "الغيوم", unit: "%", icon: "☁️", colors: ["#0f172a", "#334155", "#64748b", "#cbd5e1", "#f8fafc"] },
  { id: "cape", name: "العواصف الرعدية CAPE", unit: "J/kg", icon: "⚡", colors: ["#0f172a", "#15803d", "#eab308", "#ea580c", "#b91c1c"] },
  { id: "pressure", name: "المنخفضات والضغط", unit: "hPa", icon: "🌀", colors: ["#7c3aed", "#2563eb", "#10b981", "#f59e0b", "#ef4444"] },
  { id: "lightning", name: "البرق", unit: "صاعقة", icon: "🌩️", colors: ["#090d16", "#312e81", "#6d28d9", "#f59e0b", "#fef08a"] },
  { id: "radar", name: "رادار الطقس الشامل", unit: "dBZ", icon: "📡", colors: ["#0f172a", "#059669", "#eab308", "#dc2626", "#9333ea"] }
];

export default function App() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [activeLayer, setActiveLayer] = useState<string>("wind");
  const [forecastHour, setForecastHour] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [coords, setCoords] = useState({ lat: 15.93, lon: 48.78 });
  const [weatherData, setWeatherData] = useState({
    temp: "28.4",
    wind: "6.2",
    pressure: "1012",
    clouds: "18",
    rain: "0.0",
    cape: "140"
  });

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://open-meteo.com{coords.lat.toFixed(2)}&longitude=${coords.lon.toFixed(2)}&hourly=temperature_2m,precipitation,cloud_cover,pressure_msl,wind_speed_10m,cape&forecast_days=2`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (data?.hourly) {
          const idx = Math.min(forecastHour, data.hourly.temperature_2m.length - 1);
          setWeatherData({
            temp: Number(data.hourly.temperature_2m[idx] ?? 26).toFixed(1),
            wind: (Number(data.hourly.wind_speed_10m[idx] ?? 15) / 3.6).toFixed(1),
            pressure: Math.round(Number(data.hourly.pressure_msl[idx] ?? 1013)).toString(),
            clouds: Math.round(Number(data.hourly.cloud_cover[idx] ?? 10)).toString(),
            rain: Number(data.hourly.precipitation[idx] ?? 0).toFixed(1),
            cape: Math.round(Number(data.hourly.cape[idx] ?? 0)).toString()
          });
        }
      } catch {}
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [coords, forecastHour]);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://cartocdn.com",
      center: [48.78, 15.93],
      zoom: 4.5
    });
    map.addControl(new maplibregl.NavigationControl(), "bottom-left");
    map.on("mousemove", (e) => {
      setCoords({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const particles = Array.from({ length: 420 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      age: Math.random() * 100
    }));

    const layerObj = WEATHER_LAYERS.find((l) => l.id === activeLayer) || WEATHER_LAYERS[0];
    let tick = 0;

    const render = () => {
      tick += 0.015;
      const w = canvas.width;
      const h = canvas.height;

      if (activeLayer === "wind") {
        ctx.fillStyle = "rgba(8, 15, 30, 0.08)";
        ctx.fillRect(0, 0, w, h);
        ctx.lineWidth = 1.6;
        particles.forEach((p) => {
          const angle =
            Math.sin((p.x / w) * 5 + tick + forecastHour * 0.2) * 1.4 +
            Math.cos((p.y / h) * 4 - tick) * 1.1;
          const speed = 1.8 + (forecastHour % 6) * 0.25;
          const nx = p.x + Math.cos(angle) * speed;
          const ny = p.y + Math.sin(angle) * speed;

          ctx.strokeStyle = speed > 2.4 ? "rgba(56, 189, 248, 0.75)" : "rgba(52, 211, 153, 0.65)";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(nx, ny);
          ctx.stroke();

          p.x = nx;
          p.y = ny;
          p.age += 1;
          if (p.x < 0 || p.x > w || p.y < 0 || p.y > h || p.age > 110) {
            p.x = Math.random() * w;
            p.y = Math.random() * h;
            p.age = 0;
          }
        });
      } else {
        ctx.clearRect(0, 0, w, h);
        const shiftX = Math.sin(tick * 0.5 + forecastHour * 0.3) * 140;
        const shiftY = Math.cos(tick * 0.4 + forecastHour * 0.2) * 90;

        const grad1 = ctx.createRadialGradient(w * 0.42 + shiftX, h * 0.48 + shiftY, 30, w * 0.42 + shiftX, h * 0.48 + shiftY, w * 0.45);
        grad1.addColorStop(0, layerObj.colors[4] + "66");
        grad1.addColorStop(0.45, layerObj.colors[3] + "44");
        grad1.addColorStop(0.75, layerObj.colors[2] + "28");
        grad1.addColorStop(1, "transparent");
        ctx.fillStyle = grad1;
        ctx.fillRect(0, 0, w, h);

        const grad2 = ctx.createRadialGradient(w * 0.72 - shiftX, h * 0.35 - shiftY, 20, w * 0.72 - shiftX, h * 0.35 - shiftY, w * 0.35);
        grad2.addColorStop(0, layerObj.colors[3] + "55");
        grad2.addColorStop(0.6, layerObj.colors[1] + "33");
        grad2.addColorStop(1, "transparent");
        ctx.fillStyle = grad2;
        ctx.fillRect(0, 0, w, h);

        if ((activeLayer === "lightning" || activeLayer === "cape") && Math.random() > 0.88) {
          const lx = w * 0.35 + Math.random() * w * 0.35;
          const ly = h * 0.3 + Math.random() * h * 0.35;
          ctx.fillStyle = "rgba(254, 240, 138, 0.9)";
          ctx.beginPath();
          ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isPlaying) {
        animId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [activeLayer, forecastHour, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setForecastHour((prev) => (prev + 1) % 25);
    }, 2200);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !mapRef.current) return;
    try {
      const res = await fetch(`https://open-meteo.com{encodeURIComponent(searchQuery)}&count=1&language=ar`);
      const data = await res.json();
      if (data?.results?.[0]) {
        const { latitude, longitude } = data.results[0];
        setCoords({ lat: latitude, lon: longitude });
        mapRef.current.flyTo({ center: [longitude, latitude], zoom: 7.5, duration: 1500 });
      }
    } catch {}
  };

  const activeLayerObj = WEATHER_LAYERS.find((l) => l.id === activeLayer) || WEATHER_LAYERS[0];

  return (
    <div dir="rtl" className="relative w-screen h-screen overflow-hidden bg-slate-950 text-white font-sans select-none">
      <div ref={mapContainer} className="fixed inset-0 w-full h-full z-0" />
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full z-10 pointer-events-none opacity-65" />

      <form onSubmit={handleSearch} className="fixed top-4 left-1/2 -translate-x-1/2 z-30 w-72 sm:w-80">
        <div className="flex items-center bg-slate-900/80 backdrop-blur-xl border border-slate-700/70 rounded-full px-4 py-2 shadow-2xl">
          <span className="ml-2 text-sky-400">🔍</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن مدينة (الرياض، صنعاء، عدن، دبي...)"
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
        </div>
      </form>

      <aside className="fixed top-4 right-4 z-30 w-80 max-h-[calc(100vh-120px)] overflow-y-auto bg-slate-900/80 backdrop-blur-xl border border-slate-700/60 rounded-3xl p-4 shadow-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <div>
            <h1 className="text-lg font-bold text-sky-400">Windy ECMWF</h1>
            <p className="text-xs text-slate-300">نموذج الطقس العالمي المتقدم</p>
          </div>
          <span className="text-xs bg-sky-500/20 text-sky-300 border border-sky-500/40 px-2.5 py-1 rounded-full">
            حي مباشر
          </span>
        </div>
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-xs grid grid-cols-2 gap-2"><div className="col-span-2 text-sky-300 font-semibold flex justify-between"><span>إحداثيات المؤسر:</span><span dir="ltr">{coords.lat.toFixed(2)}°N, {coords.lon.toFixed(2)}°E</span></div><div>🌡️ الحرارة: <strong>{weatherData.temp} °م</strong></div><div>💨 الرياح: <strong>{weatherData.wind} م/ث</strong></div><div>🌀 الضغط: <strong>{weatherData.pressure} hPa</strong></div><div>🌧 الأمطار: <strong>{weatherData.rain} مم</strong></div><div>☁️ الغايوم: <strong>{weatherData.clouds} %</strong></div><div>⚡ CAPE: <strong>{weatherData.cape} J/kg</strong></div></div><div className="grid grid-cols-2 gap-2">{WEATHER_LAYERS.map((l)=>(<button key={l.id} onClick={()=>setActiveLayer(l.id)} className={"flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium cursor-pointer border "+(activeLayer===l.id?"bg-sky-500/25 border-sky-400 text-white":"bg-slate-800/60 border-slate-700/50 text-slate-300 hover:bg-slate-800")}><span>{l.icon} {l.name}</span><span className="text-[10px] text-slate-400">{l.unit}</span></button>))}</div></aside><div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w[90%] max-w-xl text-xs bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 rounded-2xl px-4 py-2.5 shadow-2xl"><div className="flex items-center justify-between mb-1.5"><button onClick={()=>setIsPlaying(!isPlaying)} className="w-8 h-8 rounded-full bg-sky-500 text-slate-950 font-bold cursor-pointer">{isPlaying?"⏸":"▆"}</button><span className="font-bold">التوقعات الزمنية (+{forecastHour}س) - {activeLayerObj["name"]}</span><div className="flex gap-1">{[0,6,12,18,24].map((h)=>(<button key={h} onClick={()=>setForecastHour(h)} className={"px-2 py-1 rounded cursor-pointer "+(forecastHour===h?"bg-sky-500 text-slate-950 font-bold":"bg-slate-800")}>{h===0?"الآن":"+"+h+"س"}</button>))}</div></div><input type="range" min={0} max={24} value={forecastHour} onChange={(e)=>setForecastHour(Number(e.target.value))} className="w-full accent-sky-400 cursor-pointer"/></div></div>);}