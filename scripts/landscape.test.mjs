import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentScene, currentSeason, updateLandscape } from './landscape.mjs';
import { period, updateReadme } from './skyline.mjs';

const readme = readFileSync('README.md', 'utf8');
const at = time => new Date('2026-12-29T' + time + ':00+03:00');

test('Moscow scene boundaries, including midnight', () => {
  for (const [time, scene] of [
    ['00:00', 'night'], ['05:59', 'night'], ['06:00', 'dawn'], ['09:59', 'dawn'],
    ['10:00', 'day'], ['16:59', 'day'], ['17:00', 'sunset'], ['21:59', 'sunset'],
    ['22:00', 'night'], ['23:59', 'night'],
  ]) assert.equal(currentScene(at(time)), scene);
});

test('seasons change at Moscow midnight, including leap day and New Year', () => {
  for (const [date, before, after] of [
    ['2027-02-28', 'winter', 'spring'], ['2028-02-29', 'winter', 'spring'],
    ['2027-05-31', 'spring', 'summer'], ['2027-08-31', 'summer', 'autumn'],
    ['2027-11-30', 'autumn', 'winter'], ['2027-12-31', 'winter', 'winter'],
    ['2028-02-28', 'winter', 'winter'],
  ]) {
    assert.equal(currentSeason(new Date(date + 'T20:59:59Z')), before);
    assert.equal(currentSeason(new Date(date + 'T21:00:00Z')), after);
  }
});

test('entire year uses the right day and night assets, including stills and alt text', () => {
  const assets = new Set();
  const byMonth = 'winter winter spring spring spring summer summer summer autumn autumn autumn winter';
  const descriptions = { winter: 'snow falling', spring: 'pink blossoms', autumn: 'golden leaves' };
  let text = readme;
  for (const [m, season] of byMonth.split(' ').entries()) {
    for (const [hour, scene] of [[6,'dawn'], [10,'day'], [17,'sunset'], [22,'night']]) {
      const now = new Date(Date.UTC(2027, m, 1, hour - 3, 17));
      const base = season === 'summer' ? (scene === 'sunset' ? 'lake' : 'scenes/' + scene)
        : 'scenes/' + season + '/' + scene;
      text = updateLandscape(text, now);
      const [banner, ...rest] = text.split('\n');
      assert(banner.includes('src="' + base + '.gif"'));
      assert(banner.includes('srcset="' + base + '.png"'));
      assert(banner.includes('prefers-reduced-motion: reduce'));
      assert(banner.includes('href="https://www.mzhirnov.com/"'));
      if (season !== 'summer') assert(banner.includes(descriptions[season]));
      else assert(!banner.includes(', with '));
      assert.deepEqual(rest, readme.split('\n').slice(1));
      assert.equal(updateLandscape(text, now), text);
      assets.add(base);
    }
  }
  assert.equal(assets.size, 16);
  for (const base of assets) {
    const gif = readFileSync(base + '.gif');
    const png = readFileSync(base + '.png');
    assert.equal(gif.toString('ascii', 0, 3), 'GIF');
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.deepEqual([gif.readUInt16LE(6), gif.readUInt16LE(8)], [1536,432]);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1536,432]);
  }
});

test('calendar and landscape can be updated in either order', () => {
  const now = at('06:17');
  const chart = source => updateReadme(source, period(now), Array(12).fill(10));
  assert.equal(chart(updateLandscape(readme, now)),updateLandscape(chart(readme), now));
  assert.throws(() => updateLandscape('', now));
  assert.throws(() => updateLandscape(readme.replace('.gif"', '.broken"'), now));
});
