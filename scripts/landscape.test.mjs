import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentScene, updateLandscape } from './landscape.mjs';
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

test('all four GIFs and reduced-motion PNGs exist, match size and rotate together', () => {
  let text = readme;
  for (const [time, base] of [
    ['06:17', 'scenes/dawn'], ['10:17', 'scenes/day'], ['17:17', 'lake'],
    ['22:17', 'scenes/night'], ['06:17', 'scenes/dawn'],
  ]) {
    text = updateLandscape(text, at(time));
    assert(text.includes('src="' + base + '.gif"'));
    assert(text.includes('srcset="' + base + '.png"'));
    assert.equal(text.split('\n').slice(1).join('\n'), readme.split('\n').slice(1).join('\n'));
    assert.equal(updateLandscape(text, at(time)), text);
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
