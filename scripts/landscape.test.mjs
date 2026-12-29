import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentScene, currentSeason, sceneAt, updateLandscape } from './landscape.mjs';
import { period, updateReadme } from './skyline.mjs';

import { render } from './lake/render.mjs';
import { weather, weatherAt, holidayAt, cameo } from './lake/conditions.mjs';
const readme = readFileSync('README.md', 'utf8');
const at = (time) => new Date('2026-12-29T' + time + ':00+03:00');

test('Moscow scene boundaries, including midnight', () => {
  for (const [time, scene] of [
    ['00:00', 'night'],
    ['05:59', 'night'],
    ['06:00', 'dawn'],
    ['09:59', 'dawn'],
    ['10:00', 'day'],
    ['16:59', 'day'],
    ['17:00', 'sunset'],
    ['21:59', 'sunset'],
    ['22:00', 'night'],
    ['23:59', 'night'],
  ])
    assert.equal(currentScene(at(time)), scene);
});

test('seasons change at Moscow midnight, including leap day and New Year', () => {
  for (const [date, before, after] of [
    ['2027-02-28', 'winter', 'spring'],
    ['2028-02-29', 'winter', 'spring'],
    ['2027-05-31', 'spring', 'summer'],
    ['2027-08-31', 'summer', 'autumn'],
    ['2027-11-30', 'autumn', 'winter'],
    ['2027-12-31', 'winter', 'winter'],
    ['2028-02-28', 'winter', 'winter'],
  ]) {
    assert.equal(currentSeason(new Date(date + 'T20:59:59Z')), before);
    assert.equal(currentSeason(new Date(date + 'T21:00:00Z')), after);
  }
});

test('all seasons, times and fallback stills render without third-party content', () => {
  const combos = new Set();
  for (let m = 0; m < 12; m++)
    for (const hour of [6, 10, 17, 22]) {
      const now = new Date(Date.UTC(2027, m, 17, hour - 3, 17));
      const scene = sceneAt(now, 'clear');
      combos.add(scene.season + scene.time);
      const text = updateLandscape(readme, scene);
      assert.equal(text.split('\n').slice(1).join('\n'), readme.split('\n').slice(1).join('\n'));
      assert.equal(text, updateLandscape(text, scene));
      assert(text.includes('prefers-reduced-motion: reduce'));
      const svg = render(scene),
        still = render(scene, true);
      assert(svg.includes('animation:'));
      assert(!still.includes('animation:'));
      assert.doesNotMatch(svg, /<script|<image|href=|url\(http|NaN|undefined/);
      assert.equal(svg, render(scene));
    }
  assert.equal(combos.size, 16);
});

test('symbol codes describe the current UTC hour only', async () => {
  const now = at('07:17');
  const fake = (code) => ({
    properties: {
      timeseries: [
        { time: '2026-12-29T04:00:00Z', data: { next_1_hours: { summary: { symbol_code: code } } } },
      ],
    },
  });
  for (const [code, kind] of Object.entries({
    heavysnowshowers_day: 'blizzard',
    lightsleet: 'snow',
    rainshowersandthunder_night: 'storm',
    fog: 'fog',
    heavyrain: 'downpour',
    lightrain: 'rain',
    partlycloudy_day: 'partly',
    clearsky_night: 'clear',
    cloudy: 'cloudy',
  })) {
    assert.equal(weatherAt(fake(code), now), kind);
    const drawn = render(sceneAt(now, kind));
    if (kind === 'clear') assert.equal(drawn, render(sceneAt(now, 'unknown')));
    else assert(drawn !== render(sceneAt(now, 'unknown')));
    assert(!updateLandscape(readme, sceneAt(now, 'unknown')).includes('with clear skies'));
  }
  assert.throws(() => weatherAt(fake('snow'), at('08:00')));
  assert.equal(await weather(now, async () => ({ ok: false }), () => {}), 'unknown');
  assert.equal(await weather(now, async () => ({ ok: true, json: async () => fake('snow') })), 'snow');
});
test('holidays start on Moscow dates and take priority over visitors', () => {
  for (const [date, holiday] of [
    ['12-24', ''],
    ['12-25', 'newyear'],
    ['01-01', 'newyear'],
    ['01-02', 'anniversary'],
    ['01-03', ''],
    ['04-01', 'flight'],
    ['10-31', 'halloween'],
    ['11-01', ''],
  ]) {
    const now = new Date('2027-' + date + 'T00:01:00+03:00');
    assert.equal(holidayAt(now), holiday);
    const scene = sceneAt(now, 'clear');
    if (holiday) {
      assert.equal(scene.event, '');
      assert.notEqual(render(scene), render({ ...scene, holiday: '' }));
    }
  }
});
test('stable cameos include the rare night visitors and respect the weather', () => {
  const seen = new Set();
  for (let d = 0; d < 365; d++)
    for (let hour of [7, 11, 18, 23]) {
      const now = new Date(Date.UTC(2027, 0, d + 1, hour - 3, 17));
      const { season, time, event } = sceneAt(now, 'clear');
      if (event) seen.add(event);
      assert.equal(event, cameo(now, season, time, 'clear'));
      assert.equal(cameo(now, season, time, 'storm'), '');
      assert(!['ufo', 'aurora', 'plane', 'boat'].includes(cameo(now, season, time, 'rain')));
      if (event === 'boat') assert.equal(season, 'summer');
      if (['aurora', 'ufo'].includes(event)) assert.equal(time, 'night');
    }
  assert.deepEqual([...seen].sort(), ['aurora', 'boat', 'cat', 'deer', 'fish', 'plane', 'ufo']);
});
test('calendar and landscape can be updated in either order', () => {
  const now = at('06:17');
  const scene = sceneAt(now, 'snow');
  const chart = (source) => updateReadme(source, period(now), Array(12).fill(10));
  assert.equal(chart(updateLandscape(readme, scene)), updateLandscape(chart(readme), scene));
  assert.throws(() => updateLandscape('', scene));
  assert.throws(() => updateLandscape(readme.replace('lake-view.svg', 'broken.svg'), scene));
});
