import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { draw } from './draw.mjs';

const day = 86400000;
const iso = (date) => date.toISOString().slice(0, 10);
const month = (date) => date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

// Twelve calendar months, including the last completed UTC day.
export function period(now) {
  const end = new Date(Date.parse(iso(now)) - day);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 11, 1));
  const months = Array.from(
    { length: 12 },
    (_, i) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)),
  );
  const label = `${month(start)} ${start.getUTCFullYear()} - ${end.getUTCDate()} ${month(end)} ${end.getUTCFullYear()}`;
  return { start, end, months, label: label.toUpperCase() };
}

// Read the same counts as a signed-out visitor. No account credentials.
function publicCalendar(from, to) {
  const url = new URL('https://github.com/users/maxzhirnov/contributions');
  url.search = new URLSearchParams({ from, to });
  return execFileSync(
    'curl',
    [
      '-q',
      '--fail',
      '--silent',
      '--show-error',
      '--max-time',
      '25',
      '--retry',
      '2',
      '-H',
      'Accept-Language: en-US',
      url.href,
    ],
    { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 },
  );
}

function parsePage(html) {
  const byId = new Map();
  for (const [_, id, count] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="(contribution-day-component-[^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on\b/gi,
  )) {
    if (byId.has(id)) throw Error('Duplicate tooltip');
    byId.set(id, /^no$/i.test(count) ? 0 : Number(count.replaceAll(',', '')));
  }
  const days = new Map();
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/gi)) {
    const date = cell.match(/data-date="([^"]+)"/)[1];
    const id = cell.match(/\bid="([^"]+)"/)?.[1];
    if (days.has(date)) throw Error(`Duplicate day: ${date}`);
    days.set(date, byId.get(id));
  }
  return days;
}

export function counts({ start, end }, fetchPage = publicCalendar) {
  const totals = Array(12).fill(0);
  for (let year = start.getUTCFullYear(); year <= end.getUTCFullYear(); year++) {
    const first = Math.max(start.getTime(), Date.UTC(year, 0, 1));
    const last = Math.min(end.getTime(), Date.UTC(year, 11, 31));
    const days = parsePage(fetchPage(iso(new Date(first)), iso(new Date(last))));
    for (let t = first; t <= last; t += day) {
      const date = new Date(t);
      const n = days.get(iso(date));
      if (!Number.isSafeInteger(n) || n < 0) throw Error(`Missing or invalid count for ${iso(date)}`);
      totals[(date.getUTCMonth() - start.getUTCMonth() + 12) % 12] += n;
    }
  }
  if (!totals.some(Boolean)) throw Error('Empty calendar, keeping the previous skyline');
  return totals;
}

export function updateReadme(source, { start, end, months }, totals) {
  const format = (date) => date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
  const sum = totals.reduce((a, b) => a + b).toLocaleString('en-US');
  const breakdown = months.map((d, i) => month(d) + ' ' + totals[i].toLocaleString('en-US'));
  const alt = `${sum} GitHub contributions from ${format(start)} through ${format(end)}. ${breakdown.join(', ')}.`;
  const lines = source.split('\n');
  const chart = lines.filter((l) => l.includes('src="skyline.png"'));
  if (
    chart.length !== 1 ||
    !chart[0].includes('srcset="skyline-small.png"') ||
    !chart[0].includes('href="https://github.com/maxzhirnov?tab=overview') ||
    !chart[0].includes('alt="')
  )
    throw Error('Unexpected README chart markup');
  // The profile overview defaults to a rolling year. Calendar-year filters
  // on GitHub can truncate the previous year's portion of a rolling view.
  const link =
    start.getUTCFullYear() === end.getUTCFullYear() ? `&amp;from=${iso(start)}&amp;to=${iso(end)}` : '';
  lines[lines.indexOf(chart[0])] = chart[0]
    .replace(/tab=overview[^"]*"/, 'tab=overview' + link + '"')
    .replace(/alt="[^"]*"/, 'alt="' + alt + '"');
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const range = period(new Date());
  const totals = counts(range);
  const readme = updateReadme(readFileSync('README.md', 'utf8'), range, totals);
  const [desktop, mobile] = draw(range, totals);
  writeFileSync('skyline.png', desktop);
  writeFileSync('skyline-small.png', mobile);
  writeFileSync('README.md', readme);
  console.log(
    iso(range.start),
    iso(range.end),
    totals.join(' '),
    'total',
    totals.reduce((a, b) => a + b),
  );
}
