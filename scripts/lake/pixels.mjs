// Coordinates are pixels on the original 512 x 144 canvas.
export const rect = (x, y, w, h, fill, opacity = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${opacity === 1 ? '' : ' opacity="' + opacity + '"'} />`;
export const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
export const line = (d, color, width = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
export const group = (x, y, inside) => `<g transform="translate(${x} ${y})">${inside}</g>`;
export const anim = (name, duration, inside, delay = 0, steps = 12) =>
  `<g style="animation:${name} ${duration}s steps(${steps}) ${delay}s infinite">${inside}</g>`;
export const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
export const star = (x, y, c) => group(x, y, path('M-2 0h2v-2h1v2h2v1H1v2H0V1h-2Z', c));
export function sprite(x, y, rows, palette) {
  const parts = {};
  for (const [j, row] of rows.entries()) {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const color = palette[run[1]];
      if (!color) throw Error('Missing sprite color ' + run[1]);
      parts[color] =
        (parts[color] || '') + 'M' + run.index + ' ' + j + 'h' + run[0].length + 'v1H' + run.index + 'Z';
    }
  }
  return group(
    x,
    y,
    Object.entries(parts)
      .map(([fill, d]) => path(d, fill))
      .join(''),
  );
}
