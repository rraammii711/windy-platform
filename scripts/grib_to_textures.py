import os
import json
import asyncio
import tempfile
import httpx
import numpy as np
from datetime import datetime, timezone, timedelta
from PIL import Image
from scipy.ndimage import zoom, distance_transform_edt

DATA_DIR = "web/public/weather-data"
TARGET_WIDTH = 1440
TARGET_HEIGHT = 720

# NOAA GFS 0.50-deg Open Data on AWS S3 (free, no key, no rate limit)
GFS_S3_BASE = "https://noaa-gfs-bdp-pds.s3.amazonaws.com"
GFS_TARGETS = {
    "u": ":UGRD:10 m above ground:",
    "v": ":VGRD:10 m above ground:",
    "temp": ":TMP:2 m above ground:",
    "press": ":PRES:surface:",
    "rain": ":PRATE:surface:",
    "clouds": ":TCDC:entire atmosphere:",
    "cape": ":CAPE:surface:",
}

# Fallback Open-Meteo grids
SAMPLE_LATS = np.linspace(85.0, -85.0, 37, dtype=np.float64)
SAMPLE_LONS = np.linspace(-180.0, 175.0, 72, dtype=np.float64)
REG_LAT_MAX, REG_LAT_MIN = 28.0, 8.0
REG_LON_MIN, REG_LON_MAX = 34.0, 60.0
REG_LATS = np.linspace(REG_LAT_MAX, REG_LAT_MIN, 41, dtype=np.float64)
REG_LONS = np.linspace(REG_LON_MIN, REG_LON_MAX, 53, dtype=np.float64)
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


def ensure_dir():
    os.makedirs(DATA_DIR, exist_ok=True)


def _fill_nans_nearest(arr: np.ndarray, default_val: float) -> np.ndarray:
    valid = np.isfinite(arr)
    if not valid.any():
        return np.full(arr.shape, default_val, dtype=np.float64)
    if valid.all():
        return arr
    _, indices = distance_transform_edt(~valid, return_distances=True, return_indices=True)
    return arr[tuple(indices)]


def _smooth_upsample_to_target(grid_2d: np.ndarray, default_val: float, dtype=np.float32, order: int = 1) -> np.ndarray:
    arr = _fill_nans_nearest(np.asarray(grid_2d, dtype=np.float64), default_val)
    zoom_y = TARGET_HEIGHT / arr.shape[0]
    zoom_x = TARGET_WIDTH / arr.shape[1]
    upsampled = zoom(arr, (zoom_y, zoom_x), order=order, mode="nearest")
    return np.clip(upsampled[:TARGET_HEIGHT, :TARGET_WIDTH], -1e6, 1e6).astype(dtype)


def _fetch_gfs_0p50_grib2() -> tuple[dict[str, np.ndarray], str] | None:
    try:
        import eccodes
    except Exception as e:
        print(f"eccodes unavailable ({e}); skipping GFS GRIB2.")
        return None

    now_utc = datetime.now(timezone.utc)
    # Align to 6-hour GFS cycles (00, 06, 12, 18) and probe last 4 cycles
    aligned_hour = (now_utc.hour // 6) * 6
    base_cycle = now_utc.replace(hour=aligned_hour, minute=0, second=0, microsecond=0)

    with httpx.Client(timeout=45.0, follow_redirects=True) as client:
        for step in range(5):
            cycle_dt = base_cycle - timedelta(hours=6 * step)
            ymd = cycle_dt.strftime("%Y%m%d")
            hh = cycle_dt.strftime("%H")
            grib_url = f"{GFS_S3_BASE}/gfs.{ymd}/{hh}/atmos/gfs.t{hh}z.pgrb2.0p50.f003"
            idx_url = grib_url + ".idx"
            try:
                idx_resp = client.get(idx_url)
                if idx_resp.status_code != 200:
                    continue
                lines = [ln.strip() for ln in idx_resp.text.splitlines() if ln.strip()]
                entries = []
                for ln in lines:
                    parts = ln.split(":")
                    if len(parts) >= 6:
                        entries.append((int(parts[1]), ln))
                if not entries:
                    continue

                ranges = {}
                for idx_i, (offset, line_txt) in enumerate(entries):
                    for key, needle in GFS_TARGETS.items():
                        if key not in ranges and needle in line_txt:
                            end_byte = entries[idx_i + 1][0] - 1 if idx_i + 1 < len(entries) else ""
                            ranges[key] = (offset, end_byte)

                if len(ranges) < 5:
                    continue

                print(f"Downloading GFS 0.50-deg GRIB2 cycle {ymd} {hh}Z ({len(ranges)} fields)...")
                grib_chunks = []
                key_order = []
                for key, (start_b, end_b) in ranges.items():
                    range_hdr = f"bytes={start_b}-{end_b}" if end_b != "" else f"bytes={start_b}-"
                    r = client.get(grib_url, headers={"Range": range_hdr})
                    if r.status_code not in (200, 206):
                        raise RuntimeError(f"Range fetch failed for {key}: HTTP {r.status_code}")
                    grib_chunks.append(r.content)
                    key_order.append(key)

                raw_fields = {}
                with tempfile.NamedTemporaryFile(suffix=".grib2", delete=False) as tmp:
                    for chunk in grib_chunks:
                        tmp.write(chunk)
                    tmp_path = tmp.name

                try:
                    with open(tmp_path, "rb") as f:
                        idx_msg = 0
                        while idx_msg < len(key_order):
                            gid = eccodes.codes_grib_new_from_file(f)
                            if gid is None:
                                break
                            try:
                                key = key_order[idx_msg]
                                ni = eccodes.codes_get(gid, "Ni")
                                nj = eccodes.codes_get(gid, "Nj")
                                vals = eccodes.codes_get_array(gid, "values").reshape((nj, ni))
                                lat0 = eccodes.codes_get(gid, "latitudeOfFirstGridPointInDegrees")
                                lat1 = eccodes.codes_get(gid, "latitudeOfLastGridPointInDegrees")
                                if lat0 < lat1:
                                    vals = np.flipud(vals)
                                # GFS lon starts at 0..359.5 -> roll by ni//2 to -180..+179.5
                                lon0 = eccodes.codes_get(gid, "longitudeOfFirstGridPointInDegrees")
                                if lon0 >= 0.0 and lon0 < 1.0:
                                    vals = np.roll(vals, ni // 2, axis=1)
                                raw_fields[key] = vals.astype(np.float64)
                                idx_msg += 1
                            finally:
                                eccodes.codes_release(gid)
                finally:
                    if os.path.exists(tmp_path):
                        os.remove(tmp_path)

                if "u" not in raw_fields or "v" not in raw_fields or "temp" not in raw_fields:
                    continue

                # Convert units: PRATE (kg/m^2/s) -> mm/h (*3600), PRES (Pa) -> hPa (/100)
                if "press" in raw_fields and np.nanmean(raw_fields["press"]) > 2000.0:
                    raw_fields["press"] = raw_fields["press"] / 100.0
                if "rain" in raw_fields:
                    raw_fields["rain"] = np.maximum(0.0, raw_fields["rain"] * 3600.0)
                if "clouds" in raw_fields:
                    raw_fields["clouds"] = np.clip(raw_fields["clouds"], 0.0, 100.0)
                if "cape" in raw_fields:
                    raw_fields["cape"] = np.maximum(0.0, raw_fields["cape"])

                grids = {
                    "u": _smooth_upsample_to_target(raw_fields["u"], 0.0, np.float32, order=1),
                    "v": _smooth_upsample_to_target(raw_fields["v"], 0.0, np.float32, order=1),
                    "temp": _smooth_upsample_to_target(raw_fields["temp"], 288.15, np.float32, order=1),
                    "press": _smooth_upsample_to_target(raw_fields.get("press", np.full((361, 720), 1013.25)), 1013.25, np.float32, order=1),
                    "rain": np.maximum(0.0, _smooth_upsample_to_target(raw_fields.get("rain", np.zeros((361, 720))), 0.0, np.float32, order=1)),
                    "clouds": np.clip(_smooth_upsample_to_target(raw_fields.get("clouds", np.zeros((361, 720))), 0.0, np.float32, order=1), 0.0, 100.0),
                    "cape": np.maximum(0.0, _smooth_upsample_to_target(raw_fields.get("cape", np.zeros((361, 720))), 0.0, np.float32, order=1)),
                }
                return grids, f"NOAA GFS 0.50deg GRIB2 ({ymd} {hh}Z+03)"
            except Exception as e:
                print(f"GFS cycle {ymd} {hh}Z attempt warning: {e}")
                continue
    return None


async def _fetch_chunk(client: httpx.AsyncClient, lats_batch: list[float], lons_batch: list[float], semaphore: asyncio.Semaphore):
    async with semaphore:
        params = {
            "latitude": ",".join(f"{lat:.2f}" for lat in lats_batch),
            "longitude": ",".join(f"{lon:.2f}" for lon in lons_batch),
            "current": "temperature_2m,surface_pressure,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,cape",
            "wind_speed_unit": "ms",
            "timezone": "UTC",
        }
        for attempt in range(3):
            try:
                resp = await client.get(OPEN_METEO_URL, params=params, timeout=30.0)
                if resp.status_code == 429:
                    await asyncio.sleep(2.0 * (attempt + 1))
                    continue
                resp.raise_for_status()
                return resp.json()
            except Exception as e:
                if attempt == 2:
                    print(f"Chunk fetch warning: {e}")
                else:
                    await asyncio.sleep(1.5 * (attempt + 1))
        return None


async def _fetch_grid(lats_arr: np.ndarray, lons_arr: np.ndarray, batch_lats: int = 2) -> dict[str, np.ndarray]:
    n_lat, n_lon = len(lats_arr), len(lons_arr)
    u_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    v_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    temp_k_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    press_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    rain_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    clouds_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)
    cape_grid = np.full((n_lat, n_lon), np.nan, dtype=np.float64)

    lat_batches = [list(lats_arr[i : i + batch_lats]) for i in range(0, n_lat, batch_lats)]
    lons_list = [float(x) for x in lons_arr]
    semaphore = asyncio.Semaphore(3)
    async with httpx.AsyncClient(limits=httpx.Limits(max_connections=6, max_keepalive_connections=4)) as client:
        results = await asyncio.gather(*[_fetch_chunk(client, b, lons_list, semaphore) for b in lat_batches])

    lat_to_idx = {round(float(lat), 2): idx for idx, lat in enumerate(lats_arr)}
    lon_to_idx = {round(float(lon), 2): idx for idx, lon in enumerate(lons_arr)}
    for res in results:
        if not res:
            continue
        for item in (res if isinstance(res, list) else [res]):
            cur = item.get("current") or {}
            lat_val, lon_val = item.get("latitude"), item.get("longitude")
            if lat_val is None or lon_val is None:
                continue
            i = lat_to_idx[min(lat_to_idx.keys(), key=lambda k: abs(k - float(lat_val)))]
            j = lon_to_idx[min(lon_to_idx.keys(), key=lambda k: abs(k - float(lon_val)))]
            if cur.get("temperature_2m") is not None:
                temp_k_grid[i, j] = float(cur["temperature_2m"]) + 273.15
            if cur.get("surface_pressure") is not None:
                press_grid[i, j] = float(cur["surface_pressure"])
            if cur.get("precipitation") is not None:
                rain_grid[i, j] = max(0.0, float(cur["precipitation"]))
            if cur.get("cloud_cover") is not None:
                clouds_grid[i, j] = np.clip(float(cur["cloud_cover"]), 0.0, 100.0)
            if cur.get("cape") is not None:
                cape_grid[i, j] = max(0.0, float(cur["cape"]))
            if cur.get("wind_speed_10m") is not None and cur.get("wind_direction_10m") is not None:
                spd = max(0.0, float(cur["wind_speed_10m"]))
                rad = np.deg2rad(float(cur["wind_direction_10m"]))
                u_grid[i, j] = -spd * np.sin(rad)
                v_grid[i, j] = -spd * np.cos(rad)
    return {"u": u_grid, "v": v_grid, "temp": temp_k_grid, "press": press_grid, "rain": rain_grid, "clouds": clouds_grid, "cape": cape_grid}


def _fallback_physics_grids() -> dict[str, np.ndarray]:
    lats = np.linspace(90.0, -90.0, TARGET_HEIGHT, dtype=np.float32)[:, None]
    lons = np.linspace(-180.0, 180.0, TARGET_WIDTH, endpoint=False, dtype=np.float32)[None, :]
    lat_rad, lon_rad = np.deg2rad(lats), np.deg2rad(lons)
    u = (12.0 * np.cos(2.0 * lat_rad) + 5.0 * np.sin(3.0 * lon_rad + lat_rad)).astype(np.float32)
    v = (6.0 * np.sin(2.0 * lon_rad) * np.cos(lat_rad)).astype(np.float32)
    temp = (303.0 - 38.0 * (np.abs(lats) / 90.0) ** 1.4 + 4.0 * np.cos(lon_rad)).astype(np.float32)
    press = (1013.25 + 14.0 * np.cos(3.0 * lat_rad) * np.sin(2.0 * lon_rad)).astype(np.float32)
    wave = np.maximum(0.0, np.sin(4.0 * lon_rad + 1.5 * lat_rad) * np.cos(2.0 * lat_rad))
    rain = (wave ** 3 * 12.0).astype(np.float32)
    clouds = np.clip(wave ** 1.5 * 100.0, 0.0, 100.0).astype(np.float32)
    cape = np.clip(wave ** 2 * 2400.0 * np.cos(lat_rad * 0.8), 0.0, 4000.0).astype(np.float32)
    return {"u": u, "v": v, "temp": temp, "press": press, "rain": rain, "clouds": clouds, "cape": cape}


def normalize(arr: np.ndarray, min_val: float, max_val: float) -> np.ndarray:
    if not np.isfinite(min_val) or not np.isfinite(max_val) or max_val <= min_val:
        return np.zeros_like(arr, dtype=np.uint8)
    return np.clip((arr - min_val) / (max_val - min_val) * 255.0, 0, 255).astype(np.uint8)


def fetch_and_process():
    ensure_dir()
    source_label = "Physics Fallback"
    gfs_res = _fetch_gfs_0p50_grib2()
    if gfs_res is not None:
        grids, source_label = gfs_res
        print(f"Using real global grid: {source_label}")
    else:
        print("GFS GRIB2 unavailable; falling back to Open-Meteo...")
        try:
            sampled = asyncio.run(_fetch_grid(SAMPLE_LATS, SAMPLE_LONS, batch_lats=2))
            if int(np.isfinite(sampled["temp"]).sum()) >= int(0.65 * sampled["temp"].size):
                grids = {
                    "u": _smooth_upsample_to_target(sampled["u"], 0.0, np.float32, order=3),
                    "v": _smooth_upsample_to_target(sampled["v"], 0.0, np.float32, order=3),
                    "temp": _smooth_upsample_to_target(sampled["temp"], 288.15, np.float32, order=3),
                    "press": _smooth_upsample_to_target(sampled["press"], 1013.25, np.float32, order=3),
                    "rain": np.maximum(0.0, _smooth_upsample_to_target(sampled["rain"], 0.0, np.float32, order=1)),
                    "clouds": np.clip(_smooth_upsample_to_target(sampled["clouds"], 0.0, np.float32, order=1), 0.0, 100.0),
                    "cape": np.maximum(0.0, _smooth_upsample_to_target(sampled["cape"], 0.0, np.float32, order=1)),
                }
                source_label = "Open-Meteo Global Fallback"
            else:
                grids = _fallback_physics_grids()
        except Exception as e:
            print(f"Open-Meteo fallback error ({e}); using physics field.")
            grids = _fallback_physics_grids()

    u, v, temp, press, rain, clouds, cape = (
        grids["u"], grids["v"], grids["temp"], grids["press"],
        grids["rain"], grids["clouds"], grids["cape"],
    )
    u_min, u_max = float(u.min()), float(u.max())
    v_min, v_max = float(v.min()), float(v.max())
    t_min, t_max = float(temp.min()), float(temp.max())
    p_min, p_max = float(press.min()), float(press.max())
    r_min, r_max = float(rain.min()), float(rain.max())
    c_min, c_max = float(clouds.min()), float(clouds.max())
    cp_min, cp_max = float(cape.min()), float(cape.max())

    Image.fromarray(np.stack([
        normalize(u, u_min, u_max),
        normalize(v, v_min, v_max),
        normalize(temp, t_min, t_max),
        normalize(press, p_min, p_max),
    ], axis=-1), "RGBA").save(os.path.join(DATA_DIR, "wind_temp_press.png"), "PNG")

    Image.fromarray(np.stack([
        normalize(rain, r_min, r_max),
        normalize(rain, r_min, r_max),
        normalize(clouds, c_min, c_max),
        normalize(cape, cp_min, cp_max),
    ], axis=-1), "RGBA").save(os.path.join(DATA_DIR, "rain_cloud_cape.png"), "PNG")

    meta = {
        "bounds": [-90.0, -180.0, 90.0, 180.0],
        "size": [TARGET_HEIGHT, TARGET_WIDTH],
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "sources": [source_label, "NOAA GFS 0.50deg GRIB2", "Open-Meteo Live Regional"],
        "stats": {
            "u": [u_min, u_max], "v": [v_min, v_max],
            "temp": [t_min, t_max], "press": [p_min, p_max],
            "rain": [r_min, r_max], "clouds": [c_min, c_max], "cape": [cp_min, cp_max],
        },
    }
    with open(os.path.join(DATA_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
    print(f"Weather textures successfully generated in {DATA_DIR} ({source_label})")


if __name__ == "__main__":
    fetch_and_process()
