import { rect as b, group as g, anim, path, sprite, line } from './pixels.mjs';

const ink = '#201d33',
  boot = '#34293c',
  skin = '#ffbf8f',
  navy = '#273555',
  light = '#f7e7c7';
const face = sprite(
  0,
  0,
  [
    '.....hh..h.....',
    '..h.hhhhhhhh.h.',
    '...hhhhbhhhhh..',
    '.hhbhhbhhbhhhh.',
    '..hhbbshshhhhbh',
    '.hhssssssshhhh.',
    '..ssssspssshbh.',
    '..bbssbbbsphhh.',
    '..ssssspssspsh.',
    '.sissssispsssp.',
    '.sissssispspph.',
    'spsssssssppphh.',
    '.ssssssssppph..',
    '..sbbsssupp....',
    '..pssssspp.....',
    '...pppppp......',
  ],
  { h: '#2b2028', b: '#553732', s: skin, p: '#da8867', u: '#edaa82', i: '#262139' },
);
const shirt = sprite(
  0,
  0,
  [
    '...ddddd....',
    '..dlpsplld..',
    '.dllblbllld.',
    'dlwwlbwwwlld',
    'dlwwlbwwwlld',
    'dbbbdbbbbbbd',
    'dlllbdllblld',
    'dlwwlbwwblld',
    'dlwwlbwwblld',
    'dbbbdbbbbbbd',
    'dlllblllbbld',
    'dddddddddddd',
  ],
  { d: ink, l: '#dbc0a2', b: '#82635c', p: '#d78564', s: skin, w: light },
);
const warm = path('M0 16h12v2H9v2H1v3h-2v-5h1Z', '#ce4034') + b(1, 17, 8, 1, '#ff8153');
const eyes = anim('blink', 5.7, b(1, 9, 7, 2, skin) + b(1, 10, 2, 1, ink) + b(6, 10, 2, 1, ink), -1, 1);
const cap =
  path('M1 0h2v-2h8v1h3v2h1v3H0V1h1Z', '#d54830') +
  b(0, 3, 15, 2, '#ff7b3b') +
  b(4, -4, 4, 3, light) +
  b(2, 1, 2, 2, '#faab56');

function snowman() {
  return g(
    -24,
    17,
    path('M5 0h8v2h2v6h-2v2h3v2h2v7h-2v2H2v-2H0v-7h2v-2h3V8H3V2h2Z', '#a0cdf3') +
      b(4, 2, 10, 6, '#f9ffff') +
      b(6, 0, 6, 2, '#e1f3ff') +
      b(2, 12, 13, 6, '#f4fcff') +
      b(4, 10, 9, 2, '#fff') +
      b(7, 3, 1, 2, ink) +
      b(12, 3, 1, 2, ink) +
      b(10, 5, 6, 2, '#f47828') +
      b(3, 8, 12, 2, '#cb3038') +
      b(5, 9, 2, 5, '#ee5338') +
      b(9, 12, 2, 2, ink) +
      b(9, 16, 2, 2, ink) +
      line('M3 14l-7 -6m18 6l6 -5', '#59344b') +
      b(5, -3, 8, 4, navy) +
      b(2, 0, 14, 2, ink),
  );
}

export function character({ time, season, holiday, weather }) {
  const winter = season === 'winter',
    atDesk = time === 'night',
    camera = time === 'day',
    fishing = time === 'sunset';
  const snowDay = winter && camera;
  const x = atDesk ? 373 : fishing ? 345 : 371,
    y = atDesk ? 91 : fishing ? 99 : 94;
  const head = face + eyes + (winter ? cap : '');
  const legs =
    atDesk || fishing
      ? b(-4, 27, 17, 5, navy) +
        b(-4, 29, 5, 8, navy) +
        b(-7, 35, 8, 3, boot) +
        b(4, 31, 5, 6, navy) +
        b(2, 36, 7, 2, boot)
      : b(1, 26, 12, 5, ink) +
        b(1, 28, 5, 9, navy) +
        b(9, 28, 5, 9, navy) +
        b(-1, 36, 7, 2, boot) +
        b(7, 36, 7, 2, boot);
  const sleeve = b(8, 19, 5, 6, '#aa8b75') + b(8, 21, 5, 2, light) + b(8, 24, 5, 1, ink);
  let props = '',
    arms = '';
  if (atDesk) {
    props =
      b(-24, 30, 30, 2, boot) +
      b(-21, 32, 2, 7, boot) +
      b(3, 32, 2, 7, boot) +
      path('M-21 18h13l4 10h10v2h-23Z', navy) +
      line('M-8 18l4 10H6', '#8fe9ff', 2) +
      b(-15, 22, 3, 3, '#b3dbf2') +
      anim('glow', 3, path('M-7 18L6 10l2 15-12 3Z', '#92eaff'));
    arms = anim('type', 1.8, b(-2, 25, 11, 3, light) + b(-5, 25, 4, 3, skin), 0, 2);
  } else if (snowDay) {
    props = snowman();
    arms = anim(
      'roll',
      3.8,
      b(-2, 22, 13, 4, light) +
        b(-5, 22, 4, 3, skin) +
        b(-9, 20, 5, 5, '#fbffff') +
        b(-8, 25, 3, 1, '#badcef'),
    );
  } else if (camera) {
    arms = anim(
      'snap',
      6,
      b(-6, 13, 12, 7, ink) +
        b(-8, 14, 3, 5, '#303350') +
        b(-8, 15, 1, 3, '#87dbf3') +
        b(-4, 11, 5, 2, ink) +
        b(1, 16, 3, 3, '#64caec') +
        b(4, 16, 4, 4, skin) +
        line('M11 23L7 20V18', light, 4) +
        anim('lens', 6, b(-9, 13, 1, 6, '#fff')),
    );
  } else if (fishing) {
    props = anim(
      'rod',
      5,
      line('M2 25L-29 5L-40 4', '#362439', 1.6) +
        line('M-40 4L-47 32', '#ffe6bc') +
        b(-48, 31, 3, 2, '#ff5635'),
    );
    arms = b(-3, 23, 14, 4, light) + b(-5, 23, 4, 3, skin);
  } else {
    arms = anim(
      'sip',
      6,
      b(0, 21, 10, 4, light) +
        b(-4, 20, 5, 4, skin) +
        b(-9, 17, 7, 6, '#c43c36') +
        b(-9, 17, 7, 1, light) +
        line('M-2 18h2v3h-2', light) +
        anim('steam', 2.2, b(-7, 13, 1, 3, '#fff') + b(-6, 11, 1, 2, '#fff')),
    );
  }
  const stool = atDesk || fishing ? b(5, 31, 12, 8, '#784435') + b(5, 31, 12, 2, '#c67e53') : '';
  return g(
    x,
    y,
    b(-8, 37, 27, 2, '#12162e', 0.4) +
      stool +
      legs +
      g(1, 16, shirt) +
      anim('breathe', 4, head, 0, 2) +
      (winter ? warm : '') +
      sleeve +
      arms +
      props,
  );
}
