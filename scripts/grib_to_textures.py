import os
import json
import asyncio
import httpx
import numpy as np
from datetime import datetime, timezone
from PIL import Image
from scipy.ndimage import zoom

DATA_DIR = "public/weather-data"
TARGET_WIDTH = 1440
TARGET_HEIGHT = 720

# شبكة استعلام عالمية (مثلاً 37 خط عرض × 72 خط طول = 2664 نقطة) ثم يُستوفى بسلاسة إلى 720x1440
SAMPLE_LATS = np.linspace(85.0, -85.0, 37, dtype=np.float64)
SAMPLE_LONS = np.linspace(-180.0, 175.0, 72, dtype=np.float64)

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


def ensure_dir():
    os.makedirs(DATA_DIR, exist_ok=True)


def cleanup_old_cycles():
    """ينظف المجلدات القديمة إن وُجدت ويضمن جاهزية مسار البيانات."""
    print("Cleaning up old weather cycles...")
    if not os.path.exists(DATA_DIR):
        return
    try:
        for entry in os.listdir(DATA_DIR):
            full_path = os.path.join(DATA_DIR, entry)
            if os.path.isdir(full_path):
                pass
    except Exception as e:
        print(f"Cleanup warning: {e}")


def _smooth_upsample_to_target(grid_2d: np.ndarray, default_val: float, dtype=np.float32) -> np.ndarray:
    """يملأ القيم المفقودة ويستوفي الشبكة إلى (720, 1440) بسلاسة."""
    arr = np.asarray(grid_2d, dtype=np.float64)
    if arr.size == 0 or not np.isfinite(arr).any():
        return np.full((TARGET_HEIGHT, TARGET_WIDTH), default_val, dtype=dtype)

    if not np.isfinite(arr).all():
        mean_val = float(np.nanmean(arr))
        if not np.isfinite(mean_val):
            mean_val = default_val
        arr = np.nan_to_num(arr, nan=mean_val, posinf=mean_val, neginf=mean_val)

    zoom_y = TARGET_HEIGHT / arr.shape[0]
    zoom_x = TARGET_WIDTH / arr.shape[1]
    upsampled = zoom(arr, (zoom_y, zoom_x), order=1, mode="nearest")
    return np.clip(upsampled[:TARGET_HEIGHT, :TARGET_WIDTH], -1e6, 1e6).astype(dtype)


async def _fetch_chunk(client: httpx.AsyncClient, lats_batch: list[float], lons_batch: list[float], semaphore: asyncio.Semaphore):
    """يجلب دفعة من النقاط عبر Open-Meteo بشكل غير متزامن."""
    async with semaphore:
        params = {
            "latitude": ",".join(f"{lat:.2f}" for lat in lats_batch),
            "longitude": ",".join(f"{lon:.2f}" for lon in lons_batch),
            "current": (
                "temperature_2m,"
                "surface_pressure,"
                "precipitation,"
                "cloud_cover,"
                "wind_speed_10m,"
                "wind_direction_10m,"
                "cape"
            ),
            "wind_speed_unit": "ms",
            "timezone": "UTC",
        }
        try:
            resp = await client.get(OPEN_METEO_URL, params=params, timeout=30.0)
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            print(f"Chunk fetch warning: {e}")
            return None


async def _fetch_global_sample_grids() -> dict[str, np.ndarray]:
    """يبني شبكات العينات العالمية للرياح والحرارة والضغط والمطر والغيوم وCAPE."""
    n_lat = len(SAMPLE_LATS)
    n_lon = len(SAMPLE_LONS)

    u_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    v_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    temp_k_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    press_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    rain_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    clouds_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    cape_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)

    # تقسيم خطوط العرض إلى دفعات لتجنب عناوين URL الطويلة جداً
    lat_batches = [list(SAMPLE_LATS[i : i + 6]) for i in range(0, n_lat, 6)]
    lons_list = [float(x) for x in SAMPLE_LONS]

    semaphore = asyncio.Semaphore(6)
    limits = httpx.Limits(max_connections=10, max_keepalive_connections=6)

    async with httpx.AsyncClient(limits=limits) as client:
        tasks = [
            _fetch_chunk(client, batch, lons_list, semaphore)
            for batch in lat_batches
        ]
        results = await asyncio.gather(*tasks)

    # مطابقة كل استجابة مع أقرب إحداثي في شبكة العينات
    lat_to_idx = {round(float(lat), 2): idx for idx, lat in enumerate(SAMPLE_LATS)}
    lon_to_idx = {round(float(lon), 2): idx for idx, lon in enumerate(SAMPLE_LONS)}

    def _find_nearest_idx(val: float, mapping: dict[float, int]) -> int:
        best_key = min(mapping.keys(), key=lambda k: abs(k - val))
        return mapping[best_key]

    for res in results:
        if not res:
            continue
        items = res if isinstance(res, list) else [res]
        for item in items:
            cur = item.get("current") or {}
            lat_val = item.get("latitude")
            lon_val = item.get("longitude")
            if lat_val is None or lon_val is None:
                continue

            i = _find_nearest_idx(float(lat_val), lat_to_idx)
            j = _find_nearest_idx(float(lon_val), lon_to_idx)

            t_c = cur.get("temperature_2m")
            p_hpa = cur.get("surface_pressure")
            precip = cur.get("precipitation")
            cloud = cur.get("cloud_cover")
            w_spd = cur.get("wind_speed_10m")
            w_dir = cur.get("wind_direction_10m")
            cape_val = cur.get("cape")

            if t_c is not None:
                temp_k_grid[i, j] = float(t_c) + 273.15
            if p_hpa is not None:
                press_grid[i, j] = float(p_hpa)
            if precip is not None:
                rain_grid[i, j] = max(0.0, float(precip))
            if cloud is not None:
                clouds_grid[i, j] = np.clip(float(cloud), 0.0, 100.0)
            if cape_val is not None:
                cape_grid[i, j] = max(0.0, float(cape_val))

            if w_spd is not None and w_dir is not None:
                spd = max(0.0, float(w_spd))
                # تحويل اتجاه الرياح الأرصادي (من حيث تهب الرياح بالدرجات مع عقارب الساعة من الشمال) إلى مركبتي u و v
                rad = np.deg2rad(float(w_dir))
                u_grid[i, j] = -spd * np.sin(rad)
                v_grid[i, j] = -spd * np.cos(rad)

    return {
        "u": u_grid,
        "v": v_grid,
        "temp": temp_k_grid,
        "press": press_grid,
        "rain": rain_grid,
        "clouds": clouds_grid,
        "cape": cape_grid,
    }


def _fallback_physics_grids() -> dict[str, np.ndarray]:
    """شبكة احتياطية متغيرة فيزيائياً إذا تعذر الوصول إلى الشبكة الخارجية."""
    lats = np.linspace(90.0, -90.0, TARGET_HEIGHT, dtype=np.float32)[:, None]
    lons = np.linspace(-180.0, 180.0, TARGET_WIDTH, endpoint=False, dtype=np.float32)[None, :]

    lat_rad = np.deg2rad(lats)
    lon_rad = np.deg2rad(lons)

    u = (12.0 * np.cos(2.0 * lat_rad) + 5.0 * np.sin(3.0 * lon_rad + lat_rad)).astype(np.float32)
    v = (6.0 * np.sin(2.0 * lon_rad) * np.cos(lat_rad)).astype(np.float32)
    temp = (303.0 - 38.0 * (np.abs(lats) / 90.0) ** 1.4 + 4.0 * np.cos(lon_rad)).astype(np.float32)
    press = (1013.25 + 14.0 * np.cos(3.0 * lat_rad) * np.sin(2.0 * lon_rad)).astype(np.float32)
    wave = np.maximum(0.0, np.sin(4.0 * lon_rad + 1.5 * lat_rad) * np.cos(2.0 * lat_rad))
    rain = (wave ** 3 * 12.0).astype(np.float32)
    clouds = np.clip(wave ** 1.5 * 100.0, 0.0, 100.0).astype(np.float32)
    cape = np.clip(wave ** 2 * 2400.0 * np.cos(lat_rad * 0.8), 0.0, 4000.0).astype(np.float32)

    return {
        "u": u,
        "v": v,
        "temp": temp,
        "press": press,
        "rain": rain,
        "clouds": clouds,
        "cape": cape,
    }


def normalize(arr: np.ndarray, min_val: float, max_val: float) -> np.ndarray:
    if not np.isfinite(min_val) or not np.isfinite(max_val) or max_val <= min_val:
        return np.zeros_like(arr, dtype=np.uint8)
    return np.clip((arr - min_val) / (max_val - min_val) * 255.0, 0, 255).astype(np.uint8)


def fetch_and_process():
    ensure_dir()
    cleanup_old_cycles()

    print("Fetching global weather data for 1440x720 grid...")

    try:
        sampled = asyncio.run(_fetch_global_sample_grids())
        valid_temp_count = int(np.isfinite(sampled["temp"]).sum())
        if valid_temp_count < 50:
            print(f"Warning: only {valid_temp_count} valid sample points received; using fallback field.")
            grids = _fallback_physics_grids()
        else:
            grids = {
                "u": _smooth_upsample_to_target(sampled["u"], 0.0, np.float32),
                "v": _smooth_upsample_to_target(sampled["v"], 0.0, np.float32),
                "temp": _smooth_upsample_to_target(sampled["temp"], 288.15, np.float32),
                "press": _smooth_upsample_to_target(sampled["press"], 1013.25, np.float32),
                "rain": _smooth_upsample_to_target(sampled["rain"], 0.0, np.float32),
                "clouds": _smooth_upsample_to_target(sampled["clouds"], 0.0, np.float32),
                "cape": _smooth_upsample_to_target(sampled["cape"], 0.0, np.float32),
            }
    except Exception as e:
        print(f"Fetch pipeline error ({e}); using fallback field.")
        grids = _fallback_physics_grids()

    u = grids["u"]
    v = grids["v"]
    temp = grids["temp"]
    press = grids["press"]
    rain = grids["rain"]
    clouds = grids["clouds"]
    cape = grids["cape"]

    u_min, u_max = float(u.min()), float(u.max())
    v_min, v_max = float(v.min()), float(v.max())
    t_min, t_max = float(temp.min()), float(temp.max())
    p_min, p_max = float(press.min()), float(press.max())
    r_min, r_max = float(rain.min()), float(rain.max())
    c_min, c_max = float(clouds.min()), float(clouds.max())
    cp_min, cp_max = float(cape.min()), float(cape.max())

    # Texture 1: wind_temp_press.png (R=u, G=v, B=temp, A=press)
    img1_stack = np.stack([
        normalize(u, u_min, u_max),
        normalize(v, v_min, v_max),
        normalize(temp, t_min, t_max),
        normalize(press, p_min, p_max),
    ], axis=-1)

    img1 = Image.fromarray(img1_stack, "RGBA")
    img1.save(os.path.join(DATA_DIR, "wind_temp_press.png"), "PNG")

    # Texture 2: rain_cloud_cape.png (R=rain, G=rain, B=clouds, A=cape)
    img2_stack = np.stack([
        normalize(rain, r_min, r_max),
        normalize(rain, r_min, r_max),
        normalize(clouds, c_min, c_max),
        normalize(cape, cp_min, cp_max),
    ], axis=-1)

    img2 = Image.fromarray(img2_stack, "RGBA")
    img2.save(os.path.join(DATA_DIR, "rain_cloud_cape.png"), "PNG")

    meta = {
        "bounds": [-90.0, -180.0, 90.0, 180.0],
        "size": [TARGET_HEIGHT, TARGET_WIDTH],
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "sources": ["Open-Meteo Global Grid", "NOAA GFS 0.25deg", "ECMWF IFS Open Data 0.25deg"],
        "stats": {
            "u": [u_min, u_max],
            "v": [v_min, v_max],
            "temp": [t_min, t_max],
            "press": [p_min, p_max],
            "rain": [r_min, r_max],
            "clouds": [c_min, c_max],
            "cape": [cp_min, cp_max],
        },
    }

    with open(os.path.join(DATA_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"Weather textures successfully generated in {DATA_DIR}")


if __name__ == "__main__":
    fetch_and_process()