import type {
  CurrentWeather,
  Language,
  PressureUnit,
  TempUnit,
  WeatherAlert,
  WeatherCategory,
  WindUnit,
} from '../types/weather';

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function convertTemp(tempC: number, unit: TempUnit): number;
export function convertTemp(tempC: number | null | undefined, unit: TempUnit): number | null;
export function convertTemp(tempC: number | null | undefined, unit: TempUnit): number | null {
  if (!isFiniteNum(tempC)) return null;
  if (unit === 'F') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

export function formatTemp(tempC: number | null | undefined, unit: TempUnit): string {
  const val = convertTemp(tempC, unit);
  if (val === null) return '--';
  return `${val}°${unit === 'F' ? 'F' : ''}`;
}

export function convertWind(kmh: number, unit: WindUnit): number;
export function convertWind(kmh: number | null | undefined, unit: WindUnit): number | null;
export function convertWind(kmh: number | null | undefined, unit: WindUnit): number | null {
  if (!isFiniteNum(kmh)) return null;
  switch (unit) {
    case 'ms':
      return Number((kmh / 3.6).toFixed(1));
    case 'knots':
      return Math.round(kmh * 0.539957);
    case 'mph':
      return Math.round(kmh * 0.621371);
    case 'kmh':
    default:
      return Math.round(kmh);
  }
}

export function windUnitLabel(unit: WindUnit, lang: Language): string {
  const labels: Record<WindUnit, {ar: string; en: string}> = {
    kmh: {ar: 'كم/س', en: 'km/h'},
    ms: {ar: 'م/ث', en: 'm/s'},
    knots: {ar: 'عقدة', en: 'knots'},
    mph: {ar: 'ميل/س', en: 'mph'},
  };
  return labels[unit][lang];
}

export function convertPressure(hpa: number, unit: PressureUnit): number;
export function convertPressure(hpa: number | null | undefined, unit: PressureUnit): number | null;
export function convertPressure(hpa: number | null | undefined, unit: PressureUnit): number | null {
  if (!isFiniteNum(hpa)) return null;
  switch (unit) {
    case 'inHg':
      return Number((hpa * 0.02953).toFixed(2));
    case 'mmHg':
      return Math.round(hpa * 0.750062);
    case 'hPa':
    default:
      return Math.round(hpa);
  }
}

export function pressureUnitLabel(unit: PressureUnit, lang: Language): string {
  const labels: Record<PressureUnit, {ar: string; en: string}> = {
    hPa: {ar: 'هكتوباسكال', en: 'hPa'},
    inHg: {ar: 'بوصة زئبق', en: 'inHg'},
    mmHg: {ar: 'ملم زئبق', en: 'mmHg'},
  };
  return labels[unit][lang];
}

export function getWindCompass(deg: number | null | undefined, lang: Language): string {
  if (!isFiniteNum(deg)) {
    return lang === 'ar' ? 'غير متاح' : 'Unavailable';
  }
  const normalized = ((deg % 360) + 360) % 360;
  const dirsAr = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(normalized / 45) % 8;
  return lang === 'ar' ? dirsAr[idx] : dirsEn[idx];
}

export function classifyWmoCode(code: number | null | undefined): {
  category: WeatherCategory;
  labelAr: string;
  labelEn: string;
} {
  if (!isFiniteNum(code)) {
    return {category: 'partly-cloudy', labelAr: 'غير متاح', labelEn: 'Unavailable'};
  }
  if (code === 0) {
    return {category: 'clear', labelAr: 'سماء صافية', labelEn: 'Clear Sky'};
  }
  if (code === 1 || code === 2) {
    return {category: 'partly-cloudy', labelAr: 'غائم جزئياً', labelEn: 'Partly Cloudy'};
  }
  if (code === 3) {
    return {category: 'cloudy', labelAr: 'غائم كلياً', labelEn: 'Overcast'};
  }
  if (code === 45 || code === 48) {
    return {category: 'fog', labelAr: 'ضباب وشبورة', labelEn: 'Fog & Mist'};
  }
  if (code >= 51 && code <= 57) {
    return {category: 'drizzle', labelAr: 'رذاذ خفيف', labelEn: 'Light Drizzle'};
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return {category: 'rain', labelAr: 'أمطار', labelEn: 'Rain'};
  }
  if (code >= 95 && code <= 99) {
    return {category: 'thunderstorm', labelAr: 'عواصف رعدية', labelEn: 'Thunderstorm'};
  }
  return {category: 'partly-cloudy', labelAr: 'متقلب الغيوم', labelEn: 'Variable Clouds'};
}

export function classifyAqi(aqi: number | null | undefined, lang: Language): {
  level: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'unavailable';
  label: string;
  advice: string;
} {
  if (!isFiniteNum(aqi)) {
    return {
      level: 'unavailable',
      label: lang === 'ar' ? 'غير متاح' : 'Unavailable',
      advice:
        lang === 'ar'
          ? 'بيانات جودة الهواء غير متوفرة حالياً من المصدر.'
          : 'Air quality telemetry is currently unavailable from upstream.',
    };
  }
  if (aqi <= 50) {
    return {
      level: 'good',
      label: lang === 'ar' ? 'جيد جداً' : 'Good',
      advice:
        lang === 'ar'
          ? 'الهواء نقي ومناسب تماماً لجميع الأنشطة الخارجية.'
          : 'Air quality is clean and ideal for outdoor activities.',
    };
  }
  if (aqi <= 100) {
    return {
      level: 'moderate',
      label: lang === 'ar' ? 'معتدل' : 'Moderate',
      advice:
        lang === 'ar'
          ? 'جودة الهواء مقبولة لمعظم الأشخاص.'
          : 'Air quality is acceptable for most people.',
    };
  }
  if (aqi <= 150) {
    return {
      level: 'sensitive',
      label: lang === 'ar' ? 'حساس للمرضى' : 'Sensitive Groups',
      advice:
        lang === 'ar'
          ? 'يُنصح مرضى الربو والحساسية بتقليل المجهود الخارجي.'
          : 'Sensitive groups should limit prolonged outdoor exertion.',
    };
  }
  return {
    level: 'unhealthy',
    label: lang === 'ar' ? 'غير صحي' : 'Unhealthy',
    advice:
      lang === 'ar'
        ? 'يفضل البقاء في أماكن مغلقة وتجنب الأنشطة الشاقة.'
        : 'Avoid strenuous outdoor activity and limit exposure.',
  };
}

export function evaluateMarineSafety(
  waveHeightM: number | null | undefined,
  windSpeedKmh: number | null | undefined,
  swellHeightM: number | null | undefined,
): {
  status: 'safe' | 'caution' | 'danger' | 'unavailable';
  seaStateAr: string;
  seaStateEn: string;
  adviceAr: string;
  adviceEn: string;
} {
  const validWave = isFiniteNum(waveHeightM) ? waveHeightM : null;
  const validSwell = isFiniteNum(swellHeightM) ? swellHeightM : null;
  const validWind = isFiniteNum(windSpeedKmh) ? windSpeedKmh : null;

  if (validWave === null && validSwell === null) {
    return {
      status: 'unavailable',
      seaStateAr: 'غير متاح',
      seaStateEn: 'Unavailable',
      adviceAr: 'بيانات ارتفاع الموج والرصد البحري غير متاحة حالياً.',
      adviceEn: 'Marine wave height observations are currently unavailable.',
    };
  }

  const effectiveWave = Math.max(validWave ?? 0, validSwell ?? 0);
  const effectiveWind = validWind ?? 0;

  if (effectiveWave >= 2.2 || effectiveWind >= 38) {
    return {
      status: 'danger',
      seaStateAr: 'هائج وغير مستقر',
      seaStateEn: 'Rough & Hazardous',
      adviceAr: 'غير مناسب للصيد أو الإبحار؛ خطر ارتفاع الأمواج والرياح القوية.',
      adviceEn: 'Unsafe for fishing and small boats due to high waves and strong winds.',
    };
  }
  if (effectiveWave >= 1.25 || effectiveWind >= 24) {
    return {
      status: 'caution',
      seaStateAr: 'معتدل إلى مضطرب أحياناً',
      seaStateEn: 'Moderate to Choppy',
      adviceAr: 'مناسب بحذر للقوارب المتوسطة؛ تجنب الابتعاد عن الساحل.',
      adviceEn: 'Use caution for small craft; stay near coastal waters.',
    };
  }
  return {
    status: 'safe',
    seaStateAr: 'هادئ إلى خفيف الموج',
    seaStateEn: 'Calm to Slight',
    adviceAr: 'ممتاز للصيد والملاحة البحرية والأنشطة الساحلية.',
    adviceEn: 'Favorable for fishing, navigation, and coastal activities.',
  };
}

export function deriveTelemetryAlerts(
  current: CurrentWeather,
  regionAr: string,
  regionEn: string,
  nowIso: string,
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  const endsAt = new Date(new Date(nowIso).getTime() + 6 * 3600 * 1000).toISOString();

  if (isFiniteNum(current.weatherCode) && current.weatherCode >= 95) {
    alerts.push({
      id: `auto-thunder-${regionEn}`,
      titleAr: 'تحذير عاصفة رعدية نشطة',
      titleEn: 'Active Thunderstorm Warning',
      descriptionAr: 'رصد نشاط رعدي مصحوب برياح هابطة واحتمال هطول أمطار غزيرة.',
      descriptionEn: 'Thunderstorm activity detected with gusty winds and potential heavy rain.',
      regionAr,
      regionEn,
      severity: 'warning',
      category: 'thunderstorm',
      sourceAr: 'رصد الأرصاد المباشر — طقس اليمن',
      sourceEn: 'Live Telemetry — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  }

  const rainMm = isFiniteNum(current.precipMm) ? current.precipMm : 0;
  const rainProb = isFiniteNum(current.precipProbability) ? current.precipProbability : 0;
  if ((isFiniteNum(current.precipMm) && rainMm >= 5) || (isFiniteNum(current.precipProbability) && rainProb >= 75)) {
    const probTextAr = isFiniteNum(current.precipProbability) ? ` باحتمال ${rainProb}%` : '';
    const probTextEn = isFiniteNum(current.precipProbability) ? ` (${rainProb}% chance)` : '';
    alerts.push({
      id: `auto-rain-${regionEn}`,
      titleAr: rainMm >= 15 ? 'تنبيه أمطار غزيرة وجريان سيول' : 'تنبيه هطول أمطار',
      titleEn: rainMm >= 15 ? 'Heavy Rain & Flood Watch' : 'Rainfall Advisory',
      descriptionAr: `كمية الهطول المتوقعة ${rainMm.toFixed(1)} ملم${probTextAr}. يرجى الحذر في الأودية ومجاري السيول.`,
      descriptionEn: `Expected rainfall ${rainMm.toFixed(1)} mm${probTextEn}. Avoid wadi flood channels.`,
      regionAr,
      regionEn,
      severity: rainMm >= 15 ? 'warning' : 'watch',
      category: rainMm >= 15 ? 'flood' : 'heavy_rain',
      sourceAr: 'رصد الهطول المباشر — طقس اليمن',
      sourceEn: 'Precipitation Monitor — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  }

  const windSpd = isFiniteNum(current.windSpeedKmh) ? current.windSpeedKmh : null;
  const windGust = isFiniteNum(current.windGustsKmh) ? current.windGustsKmh : null;
  if ((windSpd !== null && windSpd >= 40) || (windGust !== null && windGust >= 55)) {
    const spdStrAr = windSpd !== null ? `${Math.round(windSpd)} كم/س` : 'غير متاح';
    const gustStrAr = windGust !== null ? `${Math.round(windGust)} كم/س` : 'غير متاح';
    const spdStrEn = windSpd !== null ? `${Math.round(windSpd)} km/h` : 'unavailable';
    const gustStrEn = windGust !== null ? `${Math.round(windGust)} km/h` : 'unavailable';
    alerts.push({
      id: `auto-wind-${regionEn}`,
      titleAr: 'تنبيه رياح شديدة وأتربة مثارة',
      titleEn: 'Strong Winds & Dust Advisory',
      descriptionAr: `سرعة الرياح ${spdStrAr} مع هبات تصل إلى ${gustStrAr}.`,
      descriptionEn: `Sustained winds at ${spdStrEn} with gusts up to ${gustStrEn}.`,
      regionAr,
      regionEn,
      severity: 'warning',
      category: 'high_wind',
      sourceAr: 'رصد الرياح المباشر — طقس اليمن',
      sourceEn: 'Wind Telemetry — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  }

  if (isFiniteNum(current.tempC) && current.tempC >= 41) {
    alerts.push({
      id: `auto-heat-${regionEn}`,
      titleAr: 'تحذير موجة حر شديدة',
      titleEn: 'Extreme Heat Advisory',
      descriptionAr: `درجة الحرارة المرتفعة (${Math.round(current.tempC)}°م) تتطلب تجنب التعرض المباشر للشمس وقت الظهيرة.`,
      descriptionEn: `High temperature (${Math.round(current.tempC)}°C). Avoid direct sun exposure at midday and hydrate.`,
      regionAr,
      regionEn,
      severity: 'watch',
      category: 'heatwave',
      sourceAr: 'مؤشر الإجهاد الحراري — طقس اليمن',
      sourceEn: 'Heat Index Monitor — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  } else if (isFiniteNum(current.tempC) && current.tempC <= 7) {
    alerts.push({
      id: `auto-cold-${regionEn}`,
      titleAr: 'تنبيه موجة برد',
      titleEn: 'Cold Weather Advisory',
      descriptionAr: `انخفاض ملموس في درجات الحرارة (${Math.round(current.tempC)}°م) خصوصاً خلال ساعات الليل والفجر.`,
      descriptionEn: `Notable drop in temperature (${Math.round(current.tempC)}°C), especially overnight.`,
      regionAr,
      regionEn,
      severity: 'advisory',
      category: 'cold_wave',
      sourceAr: 'مراقبة الحرارة — طقس اليمن',
      sourceEn: 'Temperature Monitor — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  }

  if (isFiniteNum(current.visibilityKm) && current.visibilityKm <= 2.5) {
    alerts.push({
      id: `auto-fog-${regionEn}`,
      titleAr: 'تنبيه انخفاض الرؤية الأفقية',
      titleEn: 'Low Visibility / Fog Alert',
      descriptionAr: `مدى الرؤية الأفقية منخفض (${current.visibilityKm.toFixed(1)} كم)؛ يُرجى القيادة بحذر.`,
      descriptionEn: `Horizontal visibility reduced to ${current.visibilityKm.toFixed(1)} km. Drive cautiously.`,
      regionAr,
      regionEn,
      severity: 'watch',
      category: 'fog',
      sourceAr: 'رصد الرؤية الأفقية — طقس اليمن',
      sourceEn: 'Visibility Sensor — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  }

  if (isFiniteNum(current.uvIndex) && current.uvIndex >= 9) {
    alerts.push({
      id: `auto-uv-${regionEn}`,
      titleAr: 'ارتفاع خطورة الأشعة فوق البنفسجية',
      titleEn: 'Very High UV Radiation Alert',
      descriptionAr: `مؤشر UV يبلغ ${current.uvIndex.toFixed(1)}. استخدم واقي الشمس والنظارات الواقية.`,
      descriptionEn: `UV index is ${current.uvIndex.toFixed(1)}. Wear sun protection and limit direct exposure.`,
      regionAr,
      regionEn,
      severity: 'advisory',
      category: 'uv_extreme',
      sourceAr: 'مؤشر الإشعاع الشمسي — طقس اليمن',
      sourceEn: 'Solar UV Monitor — Yemen Weather',
      startsAt: nowIso,
      endsAt,
    });
  }

  return alerts;
}
