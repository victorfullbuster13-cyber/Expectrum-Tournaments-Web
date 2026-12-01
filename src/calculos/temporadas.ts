// Clasificaciones por temporada. Cada línea de la tabla es un entrenador, en orden:
// «nombre», «nombre: puntos» o «nombre 61 puntos»; «3. nombre» fija el puesto.
import { key, s } from './texto';
import type { Temporada } from './tipos';

export interface FilaTemporada { pos: number; fixed: boolean; name: string; points: string }

export function seasonRows(lines: string[]): FilaTemporada[] {
  let n = 0;
  return lines
    .map((x) => s(x).trim())
    .filter(Boolean)
    .map((line) => {
      n++;
      const place = line.match(/^(\d{1,3})\s*[.)º°]\s*(.+)$/), rest = place ? place[2] : line, cut = rest.indexOf(':');
      const loose = cut < 0 && rest.match(/^(.*?\S)\s+(\d+(?:[.,]\d+)?)\s*(?:puntos?|pts?\.?|p\.?)$/i);
      const name = loose ? loose[1] : cut < 0 ? rest : rest.slice(0, cut), points = loose ? loose[2] : cut < 0 ? '' : rest.slice(cut + 1);
      return { pos: place ? +place[1] : n, fixed: !!place, name: name.trim().replace(/\s*[-–—]$/, ''), points: points.trim() };
    })
    .filter((r) => r.name);
}

export const pointsValue = (v: string) => { const m = s(v).match(/^\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : null; };
export const pointsText = (n: number) => (Math.round(n * 100) / 100).toLocaleString('es-ES', { useGrouping: false });
export const barePoints = (v: string) => s(v).replace(/\s*(?:puntos?|pts?\.?|p\.?)$/i, '');

/** El año se guarda en el archivo, o se lee del nombre («EXPECTRUM 2023») */
export const seasonYear = (t: Temporada) => s(t.anio) || (s(t.nombre).match(/(?:19|20)\d\d/) || [''])[0];

export const sortedSeasons = (seasons: Temporada[]) =>
  [...seasons].sort((a, b) => seasonYear(b).localeCompare(seasonYear(a)) || s(b.nombre).localeCompare(s(a.nombre), 'es', { numeric: true }));

export const medal = (n: number) => (n === 1 ? '🥇 1º' : n === 2 ? '🥈 2º' : n === 3 ? '🥉 3º' : n + 'º');

/** Suma de puntos de cada entrenador por año */
export function yearTotals(seasons: Temporada[]) {
  const m = new Map<string, { name: string; by: Map<string, number>; total: number; pos: number }>(), years = new Set<string>();
  seasons.forEach((t) => {
    const y = seasonYear(t) || s(t.nombre);
    seasonRows(t.tabla).forEach((r) => {
      const n = pointsValue(r.points);
      if (n === null) return;
      years.add(y);
      if (!m.has(key(r.name))) m.set(key(r.name), { name: r.name, by: new Map(), total: 0, pos: 0 });
      const e = m.get(key(r.name))!;
      e.by.set(y, (e.by.get(y) || 0) + n);
      e.total += n;
    });
  });
  const rows = [...m.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'es'));
  rows.forEach((r, i) => (r.pos = i && rows[i - 1].total === r.total ? rows[i - 1].pos : i + 1));
  return { years: [...years].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), rows };
}
