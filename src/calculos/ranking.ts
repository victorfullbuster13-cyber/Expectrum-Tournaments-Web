// Reglas del ranking de entrenadores. Está aparte porque también se usa en el navegador
// (al cambiar el orden o el mínimo de combates), y así no carga nada más.

export interface Marcador {
  name: string;
  oro: number;
  plata: number;
  v: number;
  d: number;
  e: number;
  torneos: { size: number };
  /** Valoración global (ver valoracion.ts) */
  puntos?: number;
}

export const total = (e: { v: number; d: number; e: number }) => e.v + e.d + e.e;
export const pct = (n: number, e: { v: number; d: number; e: number }) =>
  total(e) ? (100 * n / total(e)).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %' : '—';
export const rate = (n: number, e: Marcador) => (total(e) ? n / total(e) : null);

/** Formas de ordenar el ranking: nombre, columna resaltada, valor y desempate */
export const SORTS: Record<string, { label: string; column: string; percent?: boolean; value: (e: Marcador) => number | null; tie?: (e: Marcador) => number }> = {
  valoracion: { label: 'Valoración global', column: 'puntos', value: (e) => e.puntos ?? 0, tie: (e) => e.oro * 10000 + e.v },
  titulos: { label: 'Más títulos', column: 'oro', value: (e) => e.oro, tie: (e) => e.plata * 10000 + e.v },
  subcampeonatos: { label: 'Más subcampeonatos', column: 'plata', value: (e) => e.plata },
  combates: { label: 'Más combates disputados', column: 'combates', value: total },
  victorias: { label: 'Más victorias', column: 'v', value: (e) => e.v },
  derrotas: { label: 'Más derrotas', column: 'd', value: (e) => e.d },
  pctv: { label: 'Mayor % de victorias', column: 'pctv', percent: true, value: (e) => rate(e.v, e) },
  pctd: { label: 'Mayor % de derrotas', column: 'pctd', percent: true, value: (e) => rate(e.d, e) },
  torneos: { label: 'Más torneos jugados', column: 'torneos', value: (e) => e.torneos.size },
};

/** Columnas de la tabla: id, título, valor que se muestra */
export const COLUMNS: [string, string, (e: Marcador) => string | number][] = [
  ['puntos', 'Valoración', (e) => (e.puntos ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })],
  ['oro', 'Títulos', (e) => e.oro],
  ['plata', 'Subcamp.', (e) => e.plata],
  ['combates', 'Combates', (e) => total(e)],
  ['v', 'Victorias', (e) => e.v],
  ['d', 'Derrotas', (e) => e.d],
  ['pctv', '% victorias', (e) => pct(e.v, e)],
  ['pctd', '% derrotas', (e) => pct(e.d, e)],
  ['torneos', 'Torneos', (e) => e.torneos.size],
];

/** Orden del ranking para una forma de ordenar y un mínimo de combates, con el puesto de cada uno */
export function ranking<T extends Marcador>(all: T[], sort: string, min: number) {
  const mode = SORTS[sort];
  // quien no tiene combates no tiene porcentaje: siempre va al final
  const value = (e: T) => { const x = mode.value(e); return x === null ? -1 : x; };
  const rows = all.filter((e) => total(e) >= min);
  rows.sort((a, b) => value(b) - value(a) || (mode.tie ? mode.tie(b) - mode.tie(a) : 0) || total(b) - total(a) || a.name.localeCompare(b.name, 'es'));
  const place = new Map<T, number>();
  rows.forEach((e, i) => place.set(e, i && value(rows[i - 1]) === value(e) ? place.get(rows[i - 1])! : i + 1));
  return { rows, place, value, mode };
}
