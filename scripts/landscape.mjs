import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const timeZone = 'Europe/Moscow';
const calendar = new Intl.DateTimeFormat('en-GB', { timeZone, month: 'numeric' });
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hourCycle: 'h23',
  hour: '2-digit',
});

// The original four files and descriptions are our summer landscapes.
const summer = {
  dawn: ['scenes/dawn', 'at sunrise'],
  day: ['scenes/day', 'in daylight'],
  sunset: ['lake', 'at sunset'],
  night: ['scenes/night', 'under the stars'],
};

const seasons = ['winter', 'spring', 'summer', 'autumn'];
const scenery = {
  winter: 'snow falling on the firs',
  spring: 'pink blossoms along the shore',
  autumn: 'golden leaves drifting from the trees',
};

export function currentSeason(now) {
  const month = Number(calendar.format(now));
  return seasons[Math.floor((month % 12) / 3)];
}

function sceneFor(season, time) {
  if (season === 'summer') return summer[time];
  return ['scenes/' + season + '/' + time, summer[time][1] + ', with ' + scenery[season]];
}

const scenes = seasons.flatMap(season => Object.keys(summer).map(time => sceneFor(season, time)));

// Use the actual time, including on manual runs and delayed cron jobs.
export function currentScene(now) {
  const hour = Number(clock.format(now));
  if (hour < 6 || hour >= 22) return 'night';
  if (hour < 10) return 'dawn';
  if (hour < 17) return 'day';
  return 'sunset';
}

export function updateLandscape(readme, now) {
  const [file, description] = sceneFor(currentSeason(now), currentScene(now));
  const lines = readme.split('\n');
  const banners = lines.filter(line => line.includes('Maksim Zhirnov — personal website.'));
  if (banners.length !== 1) throw Error('Expected one landscape banner');
  const original = banners[0];
  const known = scenes.some(([path, text]) =>
    original.includes('srcset="' + path + '.png"') &&
    original.includes('src="' + path + '.gif"') &&
    original.includes('A cabin by a mountain lake ' + text + '."')
  );
  if (!known) throw Error('Unexpected landscape markup');
  lines[lines.indexOf(original)] = original
    .replace(/srcset="[^"]+\.png"/, 'srcset="' + file + '.png"')
    .replace(/src="[^"]+\.gif"/, 'src="' + file + '.gif"')
    .replace(/A cabin by a mountain lake [^"]+/, 'A cabin by a mountain lake ' + description + '.');
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const now = new Date();
  const original = readFileSync('README.md', 'utf8');
  const updated = updateLandscape(original, now);
  if (updated !== original) writeFileSync('README.md', updated);
  console.log(now.toISOString(), currentSeason(now), currentScene(now), updated === original ? 'unchanged' : 'updated');
}
