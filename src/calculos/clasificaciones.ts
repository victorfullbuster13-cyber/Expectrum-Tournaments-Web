// Tablas de clasificación: grupos, liga y suizo, con sus desempates.
import { key, s } from './texto';
import type { Partida } from './tipos';

/** Un combate ya leído: el marcador va como [partidas de a, partidas de b], o ['',''] si no se anotó */
export interface Combate extends Partida {
  i: number;
  score: [number, number] | ['', ''];
  jornada?: number;
  /** Cruce del cuadro sin jugar */
  pendiente?: boolean;
}

export interface Fila {
  name: string;
  v: number;
  d: number;
  e: number;
  gf: number;
  gc: number;
  direct: number;
  pos: number;
}

const tieneMarcador = (x: Combate): x is Combate & { score: [number, number] } => x.score[0] !== '';

/** Victorias entre los que están empatados con esta fila */
const directas = (list: Combate[], tied: Set<string>, name: string) =>
  list.filter((x) => tied.has(key(x.a)) && tied.has(key(x.b)) && x.res !== 'empate' && key(x[x.res]) === key(name)).length;

const asignarPuestos = <T extends { pos: number }>(rows: T[], cmp: (a: T, b: T) => number) =>
  rows.forEach((r, i) => (r.pos = i && !cmp(rows[i - 1], r) ? rows[i - 1].pos : i + 1));

/**
 * Clasificación de un grupo: victorias, empates y después enfrentamiento directo y diferencia de partidas.
 * Con desempateGrupos: 'diferencia', la diferencia de partidas va antes que el enfrentamiento directo.
 */
export function standings(list: Combate[], mode?: string): Fila[] {
  const m = new Map<string, Fila>();
  const get = (n: string) => {
    if (!m.has(key(n))) m.set(key(n), { name: s(n), v: 0, d: 0, e: 0, gf: 0, gc: 0, direct: 0, pos: 0 });
    return m.get(key(n))!;
  };
  list.forEach((x) => {
    const a = get(x.a), b = get(x.b);
    if (x.res === 'a') { a.v++; b.d++; } else if (x.res === 'b') { b.v++; a.d++; } else { a.e++; b.e++; }
    if (tieneMarcador(x)) { a.gf += x.score[0]; a.gc += x.score[1]; b.gf += x.score[1]; b.gc += x.score[0]; }
  });
  const rows = [...m.values()];
  rows.forEach((r) => {
    const tied = new Set(rows.filter((o) => o.v === r.v && o.e === r.e).map((o) => key(o.name)));
    r.direct = directas(list, tied, r.name);
  });
  const diff = (a: Fila, b: Fila) => b.gf - b.gc - (a.gf - a.gc);
  const ties = mode === 'diferencia' ? (a: Fila, b: Fila) => diff(a, b) || b.direct - a.direct : (a: Fila, b: Fila) => b.direct - a.direct || diff(a, b);
  const cmp = (a: Fila, b: Fila) => b.v - a.v || b.e - a.e || ties(a, b) || b.gf - a.gf;
  rows.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name, 'es'));
  asignarPuestos(rows, cmp);
  return rows;
}

export interface FilaLiga extends Fila { pts: number }

/** Liga: cada serie ganada da 2 puntos; perderla 1-2 da 1 */
export function leagueTable(list: Combate[]): FilaLiga[] {
  const rows = standings(list) as FilaLiga[];
  rows.forEach((r) => {
    const mine = (x: Combate) => (key(x.a) === key(r.name) ? 'a' : key(x.b) === key(r.name) ? 'b' : '');
    r.pts = list.reduce((n, x) => {
      const side = mine(x);
      return !side || x.res === 'empate' ? n : x.res === side ? n + 2 : n + (x.score[side === 'a' ? 0 : 1] === 1 ? 1 : 0);
    }, 0);
  });
  rows.forEach((r) => {
    const tied = new Set(rows.filter((o) => o.pts === r.pts && o.v === r.v).map((o) => key(o.name)));
    r.direct = directas(list, tied, r.name);
  });
  const cmp = (a: FilaLiga, b: FilaLiga) => b.pts - a.pts || b.v - a.v || b.direct - a.direct || b.gf - b.gc - (a.gf - a.gc);
  rows.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name, 'es'));
  asignarPuestos(rows, cmp);
  return rows;
}

export interface FilaSuizo extends Fila { score: number; buchholz: number }

/**
 * Suizo: victoria 1, empate 0,5. Los empates se deshacen por Buchholz (suma de los resultados de los rivales).
 * Con desempateSuizo: 'directo', primero cuentan las victorias entre empatados y el Buchholz
 * no tiene en cuenta el mejor ni el peor rival.
 */
export function swissTable(list: Combate[], mode?: string): FilaSuizo[] {
  const rows = standings(list) as FilaSuizo[];
  const score = new Map(rows.map((r) => [key(r.name), r.v + r.e / 2]));
  rows.forEach((r) => {
    r.score = score.get(key(r.name))!;
    const faced = list
      .flatMap((x) => (key(x.a) === key(r.name) ? [score.get(key(x.b))!] : key(x.b) === key(r.name) ? [score.get(key(x.a))!] : []))
      .sort((a, b) => a - b);
    r.buchholz = (mode === 'directo' ? faced.slice(1, -1) : faced).reduce((n, x) => n + x, 0);
  });
  const cmp = (a: FilaSuizo, b: FilaSuizo) =>
    b.score - a.score || (mode === 'directo' ? b.direct - a.direct : 0) || b.buchholz - a.buchholz || b.gf - b.gc - (a.gf - a.gc) || b.gf - a.gf;
  rows.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name, 'es'));
  asignarPuestos(rows, cmp);
  return rows;
}
