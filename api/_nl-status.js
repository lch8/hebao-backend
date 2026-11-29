/**
 * Free, zero-API-key Netherlands live header status:
 * 1. Daily official ECB EUR -> CNY exchange rate via Frankfurter (with ECB XML fallback)
 * 2. Live Dutch city weather + day/night sky mood via Open-Meteo
 * Responses are cached in-memory and via Edge Cache-Control headers.
 */

export const NL_CITIES = {
  delft: { id: 'delft', label: 'Delft', lat: 52.0116, lon: 4.3571 },
  'den-haag': { id: 'den-haag', label: 'Den Haag', lat: 52.0705, lon: 4.3007 },
  rotterdam: { id: 'rotterdam', label: 'Rotterdam', lat: 51.9244, lon: 4.4777 },
  amsterdam: { id: 'amsterdam', label: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
  utrecht: { id: 'utrecht', label: 'Utrecht', lat: 52.0907, lon: 5.1214 },
  eindhoven: { id: 'eindhoven', label: 'Eindhoven', lat: 51.4416, lon: 5.4697 },
  leiden: { id: 'leiden', label: 'Leiden', lat: 52.1601, lon: 4.4970 },
  groningen: { id: 'groningen', label: 'Groningen', lat: 53.2194, lon: 6.5665 },
};

const fxCache = { data: null, exp: 0 };
const wxCache = new Map(); // cityId -> { data, exp }

export function normalizeNlCity(raw) {
  const key = String(raw || '').trim().toLowerCase();
  return NL_CITIES[key] ? key : 'delft';
}

export function wmoWeatherInfo(code, isDay = true) {
  const c = Number(code);
  const day = Boolean(isDay);
  if (c === 0) {
    return { mood: 'sunny', sky: day ? 'sunny' : 'night', labelZh: day ? '晴' : '晴夜', icon: day ? '☀' : '☾' };
  }
  if (c === 1) {
    return { mood: 'sunny', sky: day ? 'sunny' : 'night', labelZh: day ? '晴间多云' : '少云', icon: day ? '🌤' : '☾' };
  }
  if (c === 2) {
    return { mood: 'cloudy', sky: day ? 'cloudy' : 'night', labelZh: '多云', icon: day ? '⛅' : '☁' };
  }
  if (c === 3) {
    return { mood: 'cloudy', sky: day ? 'cloudy' : 'night', labelZh: '阴', icon: '☁' };
  }
  if (c === 45 || c === 48) {
    return { mood: 'cloudy', sky: day ? 'cloudy' : 'night', labelZh: '有雾', icon: '🌫' };
  }
  if ((c >= 51 && c <= 57)) {
    return { mood: 'rain', sky: day ? 'rain' : 'night', labelZh: '毛毛雨', icon: '🌦' };
  }
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) {
    return { mood: 'rain', sky: day ? 'rain' : 'night', labelZh: c >= 80 ? '阵雨' : '降雨', icon: '🌧' };
  }
  if (c >= 95 && c <= 99) {
    return { mood: 'rain', sky: day ? 'rain' : 'night', labelZh: '雷阵雨', icon: '⛈' };
  }
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
    return { mood: 'snow', sky: day ? 'snow' : 'night', labelZh: '降雪', icon: '❄' };
  }
  return { mood: 'cloudy', sky: day ? 'cloudy' : 'night', labelZh: '多云', icon: '☁' };
}

function isAmsterdamDaytime(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Amsterdam',
      month: 'numeric',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(now);
    const map = Object.fromEntries(parts.map(p => [p.type, Number(p.value)]));
    // Approximate Dutch daylight hours by season (winter 08:30–16:45, summer 06:00–21:30)
    const winter = map.month <= 2 || map.month >= 11;
    const start = winter ? 8 : 6;
    const end = winter ? 17 : 21;
    return map.hour >= start && map.hour < end;
  } catch {
    return true;
  }
}

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

export async function fetchEurCnyRate(now = Date.now()) {
  if (fxCache.data && now < fxCache.exp) return fxCache.data;

  // Primary: Frankfurter (official ECB daily reference rates with recent history for daily delta)
  try {
    const start = isoDaysAgo(10);
    const res = await fetch(`https://api.frankfurter.dev/v1/${start}..?base=EUR&symbols=CNY`, {
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      const entries = Object.entries(data?.rates || {})
        .filter(([, obj]) => Number.isFinite(Number(obj?.CNY)))
        .sort(([a], [b]) => a.localeCompare(b));
      if (entries.length) {
        const [latestDate, latestObj] = entries[entries.length - 1];
        const rate = Number(latestObj.CNY);
        const prev = entries.length >= 2 ? Number(entries[entries.length - 2][1].CNY) : null;
        const delta = prev != null ? Number((rate - prev).toFixed(4)) : null;
        const parsed = {
          base: 'EUR',
          quote: 'CNY',
          rate: Number(rate.toFixed(4)),
          prevRate: prev != null ? Number(prev.toFixed(4)) : null,
          delta,
          date: latestDate,
          source: 'ECB',
        };
        fxCache.data = parsed;
        fxCache.exp = now + 3600 * 1000;
        return parsed;
      }
    }
  } catch {}

  // Fallback: direct ECB official daily XML
  try {
    const res = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', {
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const xml = await res.text();
      const dateMatch = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/);
      const rateMatch = xml.match(/currency=['"]CNY['"]\s+rate=['"]([0-9.]+)['"]/);
      if (rateMatch && Number.isFinite(Number(rateMatch[1]))) {
        const parsed = {
          base: 'EUR',
          quote: 'CNY',
          rate: Number(Number(rateMatch[1]).toFixed(4)),
          prevRate: null,
          delta: null,
          date: dateMatch?.[1] || isoDaysAgo(0),
          source: 'ECB',
        };
        fxCache.data = parsed;
        fxCache.exp = now + 3600 * 1000;
        return parsed;
      }
    }
  } catch {}

  return fxCache.data || null;
}

export async function fetchCityWeather(cityId, now = Date.now()) {
  const id = normalizeNlCity(cityId);
  const city = NL_CITIES[id];
  const cached = wxCache.get(id);
  if (cached && now < cached.exp) return cached.data;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m&hourly=precipitation_probability&forecast_days=1&timezone=Europe%2FAmsterdam`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3500),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      const cur = data?.current;
      if (cur && Number.isFinite(Number(cur.temperature_2m))) {
        const isDay = cur.is_day === 1 || cur.is_day === true;
        const info = wmoWeatherInfo(cur.weather_code, isDay);
        let rainProb = null;
        const curTime = String(cur.time || '').slice(0, 13); // YYYY-MM-DDTHH
        const times = Array.isArray(data?.hourly?.time) ? data.hourly.time : [];
        const probs = Array.isArray(data?.hourly?.precipitation_probability) ? data.hourly.precipitation_probability : [];
        const hIdx = curTime ? times.findIndex(t => String(t).startsWith(curTime)) : -1;
        if (hIdx >= 0 && Number.isFinite(Number(probs[hIdx]))) {
          rainProb = Math.round(Number(probs[hIdx]));
        }
        const parsed = {
          cityId: city.id,
          cityLabel: city.label,
          temp: Math.round(Number(cur.temperature_2m)),
          feelsLike: Number.isFinite(Number(cur.apparent_temperature)) ? Math.round(Number(cur.apparent_temperature)) : null,
          windKmh: Number.isFinite(Number(cur.wind_speed_10m)) ? Math.round(Number(cur.wind_speed_10m)) : null,
          rainProb,
          weatherCode: Number(cur.weather_code),
          isDay,
          mood: info.mood,
          sky: info.sky,
          labelZh: info.labelZh,
          icon: info.icon,
        };
        wxCache.set(id, { data: parsed, exp: now + 20 * 60 * 1000 });
        return parsed;
      }
    }
  } catch {}

  if (cached?.data) return cached.data;
  const fallbackDay = isAmsterdamDaytime(new Date(now));
  return {
    cityId: city.id,
    cityLabel: city.label,
    temp: null,
    feelsLike: null,
    windKmh: null,
    rainProb: null,
    weatherCode: null,
    isDay: fallbackDay,
    mood: 'cloudy',
    sky: fallbackDay ? 'cloudy' : 'night',
    labelZh: fallbackDay ? '多云' : '夜',
    icon: fallbackDay ? '☁' : '☾',
  };
}

export async function getNlStatus(cityId) {
  const id = normalizeNlCity(cityId);
  const [fx, weather] = await Promise.all([
    fetchEurCnyRate(),
    fetchCityWeather(id),
  ]);
  return {
    city: NL_CITIES[id],
    weather,
    fx,
    updatedAt: new Date().toISOString(),
  };
}

export function resetNlStatusCacheForTests() {
  fxCache.data = null;
  fxCache.exp = 0;
  wxCache.clear();
}
