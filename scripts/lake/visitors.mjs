import { rect as b, group as g, anim, path, sprite, line, repeat, star } from './pixels.mjs';
const coal = '#1d172d',
  sun = '#ffdf77';
function fireworks(x, y, delay, color) {
  const rays = repeat(12, (i) => {
    const a = (i / 6) * Math.PI,
      dx = Math.round(13 * Math.cos(a)),
      dy = Math.round(13 * Math.sin(a));
    return (
      line('M' + dx + ' ' + dy + 'l' + Math.round(dx * 0.5) + ' ' + Math.round(dy * 0.5), color, 2) +
      b(dx * 2, dy * 2, 2, 2, sun)
    );
  });
  return g(x, y, anim('burst', 7, rays, delay, 14));
}
function pumpkin(x, y) {
  return g(
    x,
    y,
    b(5, -3, 2, 4, '#64934b') +
      b(2, 0, 9, 10, '#ee6d1b') +
      b(0, 2, 13, 6, '#fa9731') +
      b(2, 2, 3, 3, coal) +
      b(8, 2, 3, 3, coal) +
      b(3, 3, 2, 2, sun) +
      b(9, 3, 2, 2, sun) +
      line('M2 6v1h2v1h5V7h2V6', coal),
  );
}
export function celebration({ holiday, time }) {
  if (holiday === 'newyear') {
    const lights = ['#ff5344', '#ffe16f', '#4ef5bb', '#84bdff'];
    let tree = b(0, -6, 4, 8, '#84472e');
    for (let j = 0; j < 4; j++) {
      const w = 6 + j * 3,
        t = -41 + j * 8;
      for (let i = 0; i < 11; i++) {
        let s = Math.round((i * w) / 10);
        tree += b(2 - s, t + i, s * 2 + 1, 1, i < 9 ? '#13614d' : '#0b433e');
      }
      for (let k = -2; k <= 2; k++)
        tree += anim(
          'lit',
          2.4,
          b(Math.round(1 + k * w * 0.35), t + 7 - Math.abs(k), 2, 2, lights[(j + k + 4) % 4]),
          -k * 0.5,
        );
    }
    return (
      g(468, 127, tree + star(2, -42, '#fff79d') + b(-10, -5, 9, 7, '#ef3245') + b(-7, -5, 2, 7, sun)) +
      repeat(17, (i) =>
        anim(
          'lit',
          2,
          b(394 + i * 3, 98 + Math.round(2 * Math.sin((i * Math.PI) / 8)), 2, 2, lights[i % 4]),
          -i * 0.45,
        ),
      ) +
      (['night', 'sunset'].includes(time)
        ? fireworks(278, 35, -1, '#ffb364') + fireworks(403, 33, -4.7, '#ff9bb5')
        : '')
    );
  }
  if (holiday === 'anniversary') {
    return ['#ff4a64', '#4bcdf9', '#ffd965', '#bf8cf7']
      .map((c, i) => {
        const x = 442 + i * 10,
          y = 64 - (i % 3) * 10;
        return anim(
          'bob',
          4 + i * 0.5,
          line('M458 123L' + x + ' ' + y, '#ede4dc') +
            g(
              x,
              y,
              b(-4, -13, 9, 12, c) +
                b(-6, -11, 13, 8, c) +
                b(-2, -15, 5, 15, c) +
                b(-3, -11, 2, 3, '#fff') +
                b(0, 0, 2, 2, c),
            ),
          i * -0.8,
        );
      })
      .join('');
  }
  if (holiday === 'halloween') {
    const bat = path('M0 0h5v2h3V0h2v2h3V0h5l-3 5h-3l-3 3-3-3H3Z', coal);
    return (
      pumpkin(399, 114) +
      pumpkin(451, 118) +
      pumpkin(470, 125) +
      repeat(4, (i) => g(251 + i * 18, 27 + 12 * (i % 2), anim('bat', 2.1, bat, -i * 0.45)))
    );
  }
  return '';
}
export function visitor(event) {
  switch (event) {
    case 'plane':
      return anim(
        'cross',
        36,
        b(-35, 3, 33, 1, '#fff', 0.6) +
          path('M0 0h3l4 2h10l4 2H1ZM6 3l-3-4h3l6 4-6 4H3Z', '#f3f6fe') +
          b(17, 3, 3, 1, coal),
        -20,
        550,
      );
    case 'ufo':
      return anim(
        'visit',
        18,
        b(6, 0, 11, 7, '#97ffea') +
          b(3, 4, 17, 5, '#968ee4') +
          b(0, 6, 23, 2, '#daf9ff') +
          anim('lit', 1.8, b(7, 8, 9, 2, '#6cffde')) +
          path('M8 10h7l12 42H-5Z', '#77ffd32b'),
        -6,
        92,
      );
    case 'fish':
      return g(
        268,
        129,
        anim(
          'jump',
          8,
          path('M-6 0l6-3h4l4 3-4 3H0L-6 0l-4 3v-6Z', '#e6874c') + b(4, -1, 1, 1, coal),
          -1.6,
          32,
        ) + anim('splash', 8, line('M-9 -4l5 4m7 0l5 -5m-21 6h28', '#f7faff'), -1.6),
      );
    case 'boat':
      return g(
        234,
        119,
        anim(
          'sail',
          30,
          path('M0 0h26l-5 4H5Z', '#764234') +
            b(12, -21, 1, 22, coal) +
            path('M11 -19V-1H1Z', '#fff2c3') +
            path('M14 -15V-2h10Z', '#f68654') +
            b(-7, 4, 35, 1, '#c7f7ff'),
          -3,
          60,
        ),
      );
    case 'cat':
      return g(
        421,
        100,
        path('M0 1l2 2h2l2-2v9H1Z', coal) +
          anim('blinkCat', 5, b(1, 5, 1, 1, sun) + b(4, 5, 1, 1, sun), 0, 1) +
          anim('tail', 3, line('M6 9h3V5h2', coal, 2)),
      );
    case 'deer':
      return g(
        124,
        111,
        sprite(
          0,
          0,
          [
            'b............b....b',
            '.bb.........bb...bb',
            '..bb..........bbbb.',
            '...b.........bbbbbb',
            '...b........bbybbbk',
            '...bbbbbbbbbbbbbbb.',
            '...booboobbbbby....',
            '..bbbbbbbbbbby.....',
            '..bbbbbbbbbyy......',
            '..bbybyyybb........',
            '..b..b...bb........',
            '..b..b...b.b.......',
            '..b..b...b..b......',
            '..k..k...k..k......',
          ],
          { b: '#9b5031', k: coal, y: '#ffd49d', o: '#fff5cc' },
        ) +
          line('M15 4L12 -2V-5m1 4l-4-2m8 6l3-6h2', '#e1b581') +
          b(15, 4, 1, 1, coal),
      );
    case 'aurora':
      return anim(
        'northern',
        12,
        repeat(93, (i) => {
          const y = 19 + Math.round(8 * Math.sin(i * 0.07) + 6 * Math.sin(i * 0.17));
          return b(230 + i * 3, y, 3, 23 + Math.round(Math.sin(i * 0.21) * 9), 'url(#aurora)');
        }),
      );
    default:
      return '';
  }
}
