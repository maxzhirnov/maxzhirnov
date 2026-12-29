import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { render } from './lake/render.mjs';
import { weather, holidayAt, cameo } from './lake/conditions.mjs';

const timeZone = 'Europe/Moscow';
const calendar = new Intl.DateTimeFormat('en-GB', { timeZone, month: 'numeric' });
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hourCycle: 'h23',
  hour: '2-digit',
});

const seasons = ['winter', 'spring', 'summer', 'autumn'];
export function currentSeason(now) {
  const month = Number(calendar.format(now));
  return seasons[Math.floor((month % 12) / 3)];
}

// Use the actual time, including on manual runs and delayed cron jobs.
export function currentScene(now) {
  const hour = Number(clock.format(now));
  if (hour < 6 || hour >= 22) return 'night';
  if (hour < 10) return 'dawn';
  if (hour < 17) return 'day';
  return 'sunset';
}

export function sceneAt(now, conditions) {
  const season = currentSeason(now);
  const time = currentScene(now);
  const holiday = holidayAt(now);
  const event = cameo(now, season, time, conditions);
  return { season, time, weather: conditions, holiday, event };
}

const conditionsText = {
  clear: 'clear skies',
  partly: 'scattered clouds',
  cloudy: 'overcast skies',
  snow: 'falling snow',
  blizzard: 'heavy snowfall',
  rain: 'rain',
  downpour: 'heavy rain',
  storm: 'a thunderstorm',
  fog: 'mist on the lake',
};
const holidays = {
  anniversary: 'Account anniversary balloons',
  newyear: 'New Year lights',
  halloween: 'Halloween pumpkins and bats',
  flight: 'A floating cabin for April Fools’ Day',
};
const timeText = { dawn: 'at dawn', day: 'by day', sunset: 'at sunset', night: 'at night' };

export function updateLandscape(source, scene) {
  const { season, time, weather, holiday } = scene;
  const [banner, ...rest] = source.split('\n');
  if (
    !banner.includes('Maksim Zhirnov — personal website.') ||
    !banner.includes('src="lake-view.svg"') ||
    !banner.includes('srcset="lake-still.svg"')
  )
    throw Error('Unexpected landscape markup');
  let alt = 'Maksim Zhirnov — personal website. A mountain lake in ' + season + ' ' + timeText[time];
  if (conditionsText[weather]) alt += ', with ' + conditionsText[weather];
  alt += '.';
  if (holiday) alt += ' ' + holidays[holiday] + '.';
  return [banner.replace(/alt="[^"]*"/, 'alt="' + alt + '"'), ...rest].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const now = new Date();
  const scene = sceneAt(now, await weather(now));
  const readme = updateLandscape(readFileSync('README.md', 'utf8'), scene);
  const live = render(scene);
  const still = render(scene, true);
  writeFileSync('lake-view.svg', live);
  writeFileSync('lake-still.svg', still);
  writeFileSync('README.md', readme);
  console.log(now.toISOString(), scene);
}
