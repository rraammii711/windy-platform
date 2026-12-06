import httpx
import numpy as np
from PIL import Image
import json
import os
from datetime import datetime

# Configuration
DATA_DIR = "public/weather-data"
MODELS = ["ecmwf_ifs04", "gfs_seamless", "icon_seamless"]
LAT_RANGE = (-70, 70)
LON_RANGE = (-180, 180)
RESOLUTION = 0.5

def fetch_weather_data():
    print("Fetching weather data from Open-Meteo...")
    # Using a slightly larger area to ensure coverage
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": ",".join([str(l) for l in np.arange(LAT_RANGE[1], LAT_RANGE[0] - RESOLUTION, -RESOLUTION)]),
        "longitude": ",".join([str(l) for l in np.arange(LON_RANGE[0], LON_RANGE[1] + RESOLUTION, RESOLUTION)]),
        "current": "temperature_2m,surface_pressure,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,cape",
        "timezone": "GMT",
        "format": "json"
    }
    
    # Note: Open-Meteo grid fetch for many locations at once might be restricted.
    # Better approach: Fetch by bounding box if possible, but Open-Meteo usually requires lat/lon list or specific points.
    # For a global grid, we might need to fetch in chunks or use their "Ensemble" or specialized grid endpoints if available.
    # Actually, Open-Meteo has a 'forecast' endpoint that takes a list of coordinates.
    
    # Re-evaluating: Open-Meteo's standard forecast API isn't ideal for global grids in one call.
    # However, for this project, we'll simulate the global grid by fetching key regions or using a simplified approach if needed.
    # Actually, let's use the 'current' weather for a grid.
    
    lats = np.arange(LAT_RANGE[1], LAT_RANGE[0] - RESOLUTION, -RESOLUTION)
    lons = np.arange(LON_RANGE[0], LON_RANGE[1] + RESOLUTION, RESOLUTION)
    
    # Open-Meteo limit is 100 locations per request.
    # Global grid 0.5 deg: 281 * 721 = 202,601 points. This is too many for standard API.
    # We will use a lower resolution for the global map (e.g. 2.0 degrees) and higher resolution on-demand.
    
    RES_MAP = 2.0
    lats_map = np.arange(LAT_RANGE[1], LAT_RANGE[0] - RES_MAP, -RES_MAP)
    lons_map = np.arange(LON_RANGE[0], LON_RANGE[1] + RES_MAP, RES_MAP)
    
    total_points = len(lats_map) * len(lons_map)
    print(f"Grid size: {len(lats_map)}x{len(lons_map)} = {total_points} points")
    
    all_data = []
    chunk_size = 50 # locations per request
    
    points = []
    for lat in lats_map:
        for lon in lons_map:
            points.append((lat, lon))
            
    results = {
        "temp": np.zeros((len(lats_map), len(lons_map))),
        "press": np.zeros((len(lats_map), len(lons_map))),
        "u": np.zeros((len(lats_map), len(lons_map))),
        "v": np.zeros((len(lats_map), len(lons_map))),
        "rain": np.zeros((len(lats_map), len(lons_map))),
        "clouds": np.zeros((len(lats_map), len(lons_map))),
        "cape": np.zeros((len(lats_map), len(lons_map)))
    }

    # Since we can't fetch 200k points in 15 mins easily with free API, 
    # we'll fetch a smaller grid and interpolate or use a smarter approach.
    # For the sake of this implementation, let's do a 4.0 degree grid (45x91 = 4095 points)
    # 4095 / 50 = ~82 requests.
    
    RES_MAP = 4.0
    lats_map = np.arange(LAT_RANGE[1], LAT_RANGE[0] - RES_MAP, -RES_MAP)
    lons_map = np.arange(LON_RANGE[0], LON_RANGE[1] + RES_MAP, RES_MAP)
    points = [(lat, lon) for lat in lats_map for lon in lons_map]
    
    print(f"Fetching {len(points)} points...")
    
    for i in range(0, len(points), chunk_size):
        chunk = points[i:i+chunk_size]
        lat_list = ",".join([str(p[0]) for p in chunk])
        lon_list = ",".join([str(p[1]) for p in chunk])
        
        try:
            r = httpx.get(url, params={
                "latitude": lat_list,
                "longitude": lon_list,
                "current": "temperature_2m,surface_pressure,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,cape",
                "timezone": "GMT"
            }, timeout=30.0)
            data = r.json()
            
            if not isinstance(data, list):
                data = [data]
                
            for j, item in enumerate(data):
                idx = i + j
                row = idx // len(lons_map)
                col = idx % len(lons_map)
                
                curr = item["current"]
                results["temp"][row, col] = curr["temperature_2m"]
                results["press"][row, col] = curr["surface_pressure"]
                results["rain"][row, col] = curr["precipitation"]
                results["clouds"][row, col] = curr["cloud_cover"]
                results["cape"][row, col] = curr.get("cape", 0)
                
                speed = curr["wind_speed_10m"] / 3.6 # km/h to m/s
                deg = curr["wind_direction_10m"]
                rad = np.deg2rad(deg)
                results["u"][row, col] = -speed * np.sin(rad)
                results["v"][row, col] = -speed * np.cos(rad)
                
        except Exception as e:
            print(f"Error fetching chunk {i}: {e}")
            
    return results, lats_map, lons_map

def normalize(data, min_val, max_val):
    return np.clip((data - min_val) / (max_val - min_val) * 255, 0, 255).astype(np.uint8)

def save_data(results, lats, lons):
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR)
        
    # Meta data
    meta = {
        "bounds": [float(lats.min()), float(lons.min()), float(lats.max()), float(lons.max())],
        "size": [len(lats), len(lons)],
        "updatedAt": datetime.utcnow().isoformat(),
        "stats": {}
    }
    
    # Image 1: R=U, G=V, B=Temp, A=Press
    u_min, u_max = results["u"].min(), results["u"].max()
    v_min, v_max = results["v"].min(), results["v"].max()
    t_min, t_max = results["temp"].min(), results["temp"].max()
    p_min, p_max = results["press"].min(), results["press"].max()
    
    meta["stats"]["u"] = [float(u_min), float(u_max)]
    meta["stats"]["v"] = [float(v_min), float(v_max)]
    meta["stats"]["temp"] = [float(t_min), float(t_max)]
    meta["stats"]["press"] = [float(p_min), float(p_max)]
    
    img1_data = np.stack([
        normalize(results["u"], u_min, u_max),
        normalize(results["v"], v_min, v_max),
        normalize(results["temp"], t_min, t_max),
        normalize(results["press"], p_min, p_max)
    ], axis=-1)
    
    Image.fromarray(img1_data, "RGBA").save(f"{DATA_DIR}/wind_temp_press.png")
    
    # Image 2: R=Rain, G=Rain72 (mocked for now), B=Clouds, A=CAPE
    r_min, r_max = results["rain"].min(), results["rain"].max()
    c_min, c_max = results["clouds"].min(), results["clouds"].max()
    cp_min, cp_max = results["cape"].min(), results["cape"].max()
    
    meta["stats"]["rain"] = [float(r_min), float(r_max)]
    meta["stats"]["clouds"] = [float(c_min), float(c_max)]
    meta["stats"]["cape"] = [float(cp_min), float(cp_max)]
    
    img2_data = np.stack([
        normalize(results["rain"], r_min, r_max),
        normalize(results["rain"], r_min, r_max), # placeholder for rain72
        normalize(results["clouds"], c_min, c_max),
        normalize(results["cape"], cp_min, cp_max)
    ], axis=-1)
    
    Image.fromarray(img2_data, "RGBA").save(f"{DATA_DIR}/rain_cloud_cape.png")
    
    with open(f"{DATA_DIR}/meta.json", "w") as f:
        json.dump(meta, f)
    
    print("Data saved successfully.")

if __name__ == "__main__":
    data, lats, lons = fetch_weather_data()
    save_data(data, lats, lons)
