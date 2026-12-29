import { readFileSync } from 'node:fs';
import { rect as b, group as g, anim, path, line, repeat, star } from './pixels.mjs';
import { visitor, celebration } from './visitors.mjs';
import { character } from './maksim.mjs';
import { random } from './conditions.mjs';

const css = readFileSync(new URL('./motion.css', import.meta.url), 'utf8');
function image(id, x, y) {
  const file = readFileSync(new URL('./art/' + id + '.svg', import.meta.url), 'utf8');
  return g(x, y, file.slice(file.indexOf('>') + 1, file.lastIndexOf('</svg>')));
}
// Tile each moving strip so precipitation keeps a steady density through the loop.
function strip(body, dx, still) {
  return still ? body : body + g(dx, 160, body);
}
const moving = (body) => '<g class="hide-still">' + body + '</g>';
const isClear = (weather) => ['partly', 'clear', 'unknown'].includes(weather);
const white = '#fbfaff';

function sky({ time, weather, event, season }) {
  const dark = time === 'night',
    storm = weather === 'storm',
    clear = isClear(weather);
  let s = image('sky-' + time, 0, 0, 512, 106);
  if (!clear) {
    const blues = dark
      ? ['#121b3b', '#1d2950', '#33446a', '#475681']
      : storm
        ? ['#222844', '#343d5e', '#56597b', '#777d97']
        : time === 'day'
          ? ['#446786', '#6386a1', '#8cabc0', '#bfcede']
          : ['#43395f', '#646189', '#a6849b', '#e2b2a1'];
    s += repeat(4, (i) => {
      let d = 'M-24 110';
      for (let x = -24; x <= 520; x += 4) {
        let y =
          i === 0
            ? 0
            : Math.round(
                21 +
                  i * 14 +
                  Math.sin(x * 0.04 + i) * 6 +
                  Math.cos(x * 0.13 + i) * 3 +
                  Math.sin(x * 0.019 + i) * 7,
              );
        d += 'V' + y + 'h4';
      }
      return anim('cloud', 35 - i * 4, path(d + 'V110Z', blues[i]), -5 * i, 20);
    });
    if (storm)
      s += moving(anim('lightning', 11, path('M315 28L296 54H306L291 88L320 48H307Z', '#fff7cc'), 0, 5));
  } else {
    if (weather === 'partly')
      s += anim(
        'cloud',
        24,
        repeat(6, (i) =>
          g(
            20 + i * 91,
            7 + (i % 3) * 16,
            path(
              'M0 6h8V4h9V1h14v2h8v3h15v2H0Z',
              dark ? '#495588' : time === 'day' ? '#f6ffff' : '#feb7a6',
            ),
          ),
        ),
        0,
        15,
      );
    if (dark || time === 'sunset') {
      s += repeat(9, (i) =>
        anim('lit', 3 + (i % 3), star(245 + i * 30, 7 + ((i * 19) % 38), '#fffadf'), -i),
      );
      s += moving(anim('shooting', 14, line('M350 8l19 -7', white) + b(350, 7, 2, 2, white), -3, 60));
    }
    if (event === 'aurora' || event === 'plane' || event === 'ufo') s += moving(visitor(event));
    if (!dark && season !== 'winter' && event !== 'plane')
      s += anim(
        'bob',
        6,
        repeat(3, (i) => line('M' + (255 + i * 10) + ' ' + (35 - (i % 2) * 4) + 'l3 2 3 -2', '#3f375a')),
      );
  }
  return s;
}

function atmosphere({ time, season, weather }, still) {
  const rand = random('lake particles');
  const r = (n) => Math.floor(rand() * n);
  let s = '';
  if (weather === 'fog') {
    for (let i = 0; i < 5; i++)
      s += anim(
        'fog',
        22 + i,
        repeat(16, (j) => b(-55 + r(540), 59 + i * 11 + r(12), 28 + r(107), 4 + r(6), '#e1ebf5', 0.11)),
        -i * 4,
        32,
      );
  }
  if (['rain', 'storm', 'downpour'].includes(weather)) {
    const heavy = weather !== 'rain';
    s += repeat(6, (i) =>
      anim(
        'rain',
        heavy ? 0.94 : 1.32,
        strip(
          repeat(heavy ? 36 : 20, () =>
            line('M' + r(557) + ' ' + (r(160) - (still ? 0 : 160)) + 'l-1 6', '#c8eeff99'),
          ),
          -32,
          still,
        ),
        -i * 0.215,
        48,
      ),
    );
    s += repeat(18, (i) =>
      g(213 + r(112), 108 + r(34), anim('ripple', 1.7, b(-2, 0, 5, 1, '#c7e9fc'), -i * 0.19)),
    );
  }
  if (weather === 'snow' || weather === 'blizzard') {
    s += repeat(12, (i) =>
      anim(
        'snow',
        i % 3 === 0 ? 6 : 9,
        strip(
          repeat(weather === 'blizzard' ? 19 : 9, () => {
            const size = i % 3 === 0 ? 2 : 1;
            return b(r(522) - 10, r(160) - (still ? 0 : 160), size, size, white, i % 2 ? 0.6 : 0.85);
          }),
          14,
          still,
        ),
        -i * 0.74,
        100,
      ),
    );
  }
  if (['autumn', 'spring'].includes(season)) {
    s += repeat(12, (i) =>
      anim(
        'leaves',
        5 + (i % 3),
        repeat(3, () =>
          b(r(2) ? r(146) : 441 + r(72), 74 + r(9), 2, 1, season === 'spring' ? '#ffcedd' : '#ffc453'),
        ),
        -i * 0.63,
        55,
      ),
    );
  }
  if (season === 'summer' && time === 'night' && isClear(weather))
    s += repeat(16, (i) =>
      anim('lit', 2 + (i % 4), b(i % 2 ? 25 + r(105) : 357 + r(150), 104 + r(34), 2, 1, '#ffec92'), -i),
    );
  return s;
}

export function render(scene, still = false) {
  const { season, time, weather, event, holiday } = scene;
  const sun = { night: 350, dawn: 310, day: 343, sunset: 343 }[time];
  const r = random('reflections');
  const lake = repeat(21, (i) =>
    anim(
      'water',
      2 + (i % 4),
      b(
        Math.round(
          (isClear(weather) ? sun : 264) +
            r() * (isClear(weather) ? 24 : 90) -
            (isClear(weather) ? 15 : 44),
        ),
        106 + i,
        4 + Math.floor(r() * 12),
        1,
        time === 'night' ? '#b8e3ff' : '#fff6d0',
        isClear(weather) ? 0.76 : 0.28,
      ),
      -i / 2,
      6,
    ),
  );
  let cabin = image((season === 'winter' ? 'snow-' : 'cabin-') + time, 389, 72, 63, 59);
  if (season === 'winter' || time !== 'day')
    cabin += repeat(7, (i) => anim('smoke', 6, b(402, 70, 3 + (i % 3), 2, '#ede5fd'), -i * 0.86, 26));
  if (event === 'cat') cabin += visitor('cat');
  if (holiday === 'flight') cabin = anim('lift', 10, cabin, -4, 45);
  let foreground = visitor(['boat', 'deer', 'fish'].includes(event) ? event : '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="432" viewBox="0 0 512 144" shape-rendering="crispEdges">
<title>Maksim Zhirnov · ${season} · ${time}</title>
<style>${css}</style>
<defs><linearGradient id="aurora" x2="0" y2="1"><stop stop-color="#55ffdf" stop-opacity="0"/><stop offset=".76" stop-color="#64ffd2"/><stop offset="1" stop-color="#bb89ff" stop-opacity="0"/></linearGradient></defs>
${sky(scene)}
${image(season + '-' + time, 0, 0, 512, 144)}
${lake}
${!isClear(weather) ? b(0, 0, 512, 144, '#1f3355', time === 'day' ? 0.21 : 0.12) : ''}
${cabin}
${foreground}
${character(scene)}
${celebration(scene)}
${atmosphere(scene, still)}
${image('name-' + time, 25, 18, 204, 30)}
</svg>\n`;
  if (!still) return svg;
  return svg
    .replace(/<style>[\s\S]*?<\/style>/, '<style>.hide-still{display:none}</style>')
    .replace(/ style="animation:blink [^"]*"/g, ' opacity="0"')
    .replace(/ style="animation:(steam|glow|smoke|burst|lens) [^"]*"/g, ' opacity=".22"')
    .replace(/ style="animation:[^"]*"/g, '');
}
