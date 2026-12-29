import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { counts, period, updateReadme } from './skyline.mjs';
import { draw } from './draw.mjs';

function calendar(from, to, count = () => '1') {
  const cells = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10);
    const id = 'contribution-day-component-' + cells.length;
    const value = count(date);
    cells.push(`<td id="${id}" data-date="${date}"></td>
      <tool-tip for="${id}">${value} contribution${value === '1' ? '' : 's'} on Monday.</tool-tip>`);
  }
  return cells.join('');
}

test('January 1 still shows the entire previous year, including leap day', () => {
  const range = period(new Date('2025-01-01T03:17:00Z'));
  assert.equal(range.label, 'JAN 2024 - 31 DEC 2024');
  assert.deepEqual(counts(range, calendar), [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
});

test('split January across calendar years and count each day only once', () => {
  const range = period(new Date('2027-01-02T03:17:00Z'));
  assert.equal(range.label, 'FEB 2026 - 1 JAN 2027');
  const pages = [];
  const totals = counts(range, (from, to) => {
    pages.push([from, to]);
    return calendar(from, to, (d) => (d === '2027-01-01' ? '1,234' : 'No'));
  });
  assert.deepEqual(pages, [
    ['2026-02-01', '2026-12-31'],
    ['2027-01-01', '2027-01-01'],
  ]);
  assert.deepEqual(totals, [...Array(11).fill(0), 1234]);
});

test('missing data, duplicate days and empty calendars fail closed', () => {
  const range = period(new Date('2026-12-29'));
  assert.throws(() => counts(range, () => '<html>error</html>'), /Missing/);
  assert.throws(
    () => counts(range, (a, b) => calendar(a, b).replace('1 contribution', 'unknown')),
    /Missing/,
  );
  assert.throws(
    () => counts(range, (a, b) => calendar(a, b) + '<td data-date="2026-01-01"></td>'),
    /Duplicate/,
  );
  assert.throws(() => counts(range, (a, b) => calendar(a, b, () => 'No')), /Empty/);
});

test('only the chart line changes and repeated updates are identical', () => {
  const source = readFileSync('README.md', 'utf8');
  const range = period(new Date('2026-12-29'));
  const totals = counts(range, calendar);
  const updated = updateReadme(source, range, totals);
  assert.match(updated, /362 GitHub contributions/);
  assert.match(updated, /from=2026-01-01&amp;to=2026-12-28/);
  const outside = (s) => s.split('\n').filter((l) => !l.includes('src="skyline.png"'));
  assert.deepEqual(outside(source), outside(updated));
  assert.equal(updateReadme(updated, range, totals), updated);
  assert.throws(() => updateReadme('', range, totals), /Unexpected/);
  const january = period(new Date('2027-01-02'));
  const next = updateReadme(updated, january, counts(january, calendar));
  assert.doesNotMatch(next, /from=2026-01-01/);
  assert.match(next, /February 1, 2026 through January 1, 2027/);
});

test('both image sizes are deterministic for every month', () => {
  for (let m = 0; m < 12; m++) {
    const range = period(new Date(Date.UTC(2026, m, 15)));
    const totals = [0, 1, 2, 12, 123, 1234, 9999, 21, 2, 3, 4, 0];
    const files = draw(range, totals);
    assert.deepEqual(
      files.map((b) => [b.readUInt32BE(16), b.readUInt32BE(20)]),
      [
        [1536, 312],
        [852, 438],
      ],
    );
    if (m === 0) assert.deepEqual(files, draw(range, totals));
  }
});
