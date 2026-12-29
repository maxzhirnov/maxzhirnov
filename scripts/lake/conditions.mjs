// One city-wide forecast for everyone. No browser location or viewer requests.
const endpoint = 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=55.75&lon=37.62';
export function weatherAt(forecast, now) {
  const hour = Math.floor(now.getTime() / 3600000) * 3600000;
  const rows = forecast?.properties?.timeseries ?? [];
  const row = rows.find((item) => Date.parse(item.time) === hour);
  const code = row?.data?.next_1_hours?.summary?.symbol_code?.split('_')[0];
  if (!code) throw Error('Current forecast hour unavailable');
  if (code.includes('thunder')) return 'storm';
  if (/snow|sleet/.test(code)) return code.includes('heavy') ? 'blizzard' : 'snow';
  if (/rain/.test(code)) return code.includes('heavy') ? 'downpour' : 'rain';
  if (code === 'fog') return 'fog';
  if (code === 'cloudy') return 'cloudy';
  if (code === 'partlycloudy') return 'partly';
  if (['clearsky', 'fair'].includes(code)) return 'clear';
  throw Error('Unknown weather code');
}

export async function weather(now, request = fetch, warn = console.warn) {
  try {
    const reply = await request(endpoint, {
      headers: { 'User-Agent': 'MZ-Lake/1.0 https://github.com/maxzhirnov/maxzhirnov' },
      signal: AbortSignal.timeout(12000),
    });
    if (!reply.ok) throw Error('Weather HTTP ' + reply.status);
    return weatherAt(await reply.json(), now);
  } catch {
    warn('Forecast unavailable. Using the seasonal scene without weather effects.');
    return 'unknown';
  }
}

const localDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function holidayAt(now) {
  const date = localDate.format(now).slice(5);
  // GitHub reports the public account creation date as January 2, 2014 UTC.
  if (date === '01-02') return 'anniversary';
  if (date === '04-01') return 'flight';
  if (date === '10-31') return 'halloween';
  if (date >= '12-25' || date === '01-01') return 'newyear';
  return '';
}

// A repeatable draw for each Moscow morning, day, sunset and night.
// Rerunning the workflow for the same conditions does not churn the repository.
export function random(seed) {
  let n = 0x9e3779b9;
  for (const char of seed) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}

export function cameo(now, season, time, conditions) {
  const roll = random(localDate.format(now) + '/' + time)();
  if (holidayAt(now) || conditions === 'storm') return '';
  const calm = ['clear', 'partly'].includes(conditions);
  if (time === 'night') {
    if (calm && roll < 0.045) return 'ufo';
    if (calm && roll < 0.16) return 'aurora';
    return roll < 0.55 ? 'cat' : roll < 0.8 ? 'deer' : '';
  }
  if (roll < 0.15 && calm) return 'plane';
  if (roll < 0.37) return 'deer';
  if (roll < 0.53) return 'cat';
  if (roll < 0.71 && season !== 'winter') return 'fish';
  if (roll < 0.86 && season === 'summer' && calm) return 'boat';
  return '';
}
