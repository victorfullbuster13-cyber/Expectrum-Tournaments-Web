// Estadísticas de cada entrenador, calculadas a partir de los torneos.
import { baseName, species, teamOf, typesOf } from './equipos';
import { isShow } from './fases';
import { TYPES } from './pokedex';
import { esVelada, key, members, players, s, slug } from './texto';
import type { Torneo } from './tipos';

export interface CombateEntrenador { t: Torneo; ronda: string; rival: string; r: 'v' | 'd' | 'e' }
export interface Entrenador {
  name: string;
  oro: number;
  plata: number;
  v: number;
  d: number;
  e: number;
  torneos: Set<string>;
  combates: CombateEntrenador[];
  /** Veladas en las que ha participado y sus combates: solo quedan en el historial, no suman en nada */
  veladas: Set<string>;
  amistosos: CombateEntrenador[];
}

const cache = new WeakMap<Torneo[], Map<string, Entrenador>>();
/** Todos los entrenadores que aparecen en algún torneo, por su clave (nombre en minúsculas) */
export function trainers(items: Torneo[]): Map<string, Entrenador> {
  if (cache.has(items)) return cache.get(items)!;
  const m = new Map<string, Entrenador>();
  const get = (n: string) => {
    n = s(n).trim();
    if (!n) return null;
    let e = m.get(key(n));
    if (!e) { e = { name: n, oro: 0, plata: 0, v: 0, d: 0, e: 0, torneos: new Set(), combates: [], veladas: new Set(), amistosos: [] }; m.set(key(n), e); }
    return e;
  };
  [...items].sort((a, b) => s(b.fecha).localeCompare(s(a.fecha))).forEach((t) => {
    if (esVelada(t)) {
      const reg = (n: string) => members(t, n).map((x) => { const e = get(x); if (e) e.veladas.add(t.id); return e; }).filter((e): e is Entrenador => !!e);
      players(t).forEach(reg);
      t.equipos.forEach((x) => reg(x.jugador));
      t.partidas.forEach((p) => {
        const a = reg(p.a), b = reg(p.b);
        a.forEach((me) => me.amistosos.push({ t, ronda: '', rival: s(p.b).trim(), r: p.res === 'empate' ? 'e' : p.res === 'a' ? 'v' : 'd' }));
        b.forEach((me) => me.amistosos.push({ t, ronda: '', rival: s(p.a).trim(), r: p.res === 'empate' ? 'e' : p.res === 'b' ? 'v' : 'd' }));
      });
      return;
    }
    const join = (n: string) => members(t, n).map((x) => { const e = get(x); if (e) e.torneos.add(t.id); return e; }).filter((e): e is Entrenador => !!e);
    players(t).forEach(join);
    t.equipos.forEach((x) => join(x.jugador));
    const c = join(t.campeon), u = join(t.subcampeon);
    if (t.estado === 'Finalizado') { c.forEach((e) => e.oro++); u.forEach((e) => e.plata++); }
    t.partidas.forEach((p) => {
      if (isShow(p)) return;
      const a = join(p.a), b = join(p.b);
      if (!a.length || !b.length) return;
      const named = (list: Entrenador[], n: string) => (list.length > 1 ? s(n).trim() : list[0].name);
      ([[a, named(b, p.b), 'a'], [b, named(a, p.a), 'b']] as const).forEach(([side_, rival, side]) =>
        side_.forEach((me) => {
          const r = p.res === 'empate' ? 'e' : p.res === side ? 'v' : 'd';
          me[r]++;
          me.combates.push({ t, ronda: s(p.ronda), rival, r });
        }),
      );
    });
  });
  cache.set(items, m);
  return m;
}

export { total, pct, rate } from './ranking';
import { total } from './ranking';

/** Si el nombre es una pareja «A & B» de un torneo por parejas, sus dos miembros */
export function duoOf(name: string, items: Torneo[]) {
  if (!s(name).includes(' & ')) return null;
  const t = items.find((t) => t.parejas === true && [...players(t), t.campeon, t.subcampeon, ...t.partidas.flatMap((p) => [p.a, p.b])].some((x) => key(x) === key(name)));
  return t ? members(t, name) : null;
}

/** Pokémon que ha usado, en cuántos equipos (las formas Mega cuentan como su especie) */
export function usage(e: Entrenador, items: Torneo[]) {
  const m = new Map<string, { name: string; n: number; torneos: string[] }>();
  let teams = 0;
  items.filter((t) => e.torneos.has(t.id)).forEach((t) => {
    const list = species(teamOf(t, e.name).equipo);
    if (!list.length) return;
    teams++;
    new Map(list.map((n) => [slug(baseName(n)), baseName(n)])).forEach((name, k) => {
      if (!m.has(k)) m.set(k, { name, n: 0, torneos: [] });
      const x = m.get(k)!;
      x.n++;
      x.torneos.push(s(t.nombre));
    });
  });
  return { teams, list: [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'es')) };
}

/** Los dos tipos que más aparecen en sus equipos: colorean su cabecera */
export function favTypes(e: Entrenador, items: Torneo[]) {
  const score = new Map<string, number>();
  usage(e, items).list.forEach((x) => typesOf(x.name).forEach((t) => score.set(t, (score.get(t) || 0) + x.n)));
  return [...score].sort((a, b) => b[1] - a[1] || TYPES[a[0]][0].localeCompare(TYPES[b[0]][0], 'es')).slice(0, 2).map((x) => x[0]);
}

export function rivals(e: Entrenador) {
  const m = new Map<string, { name: string; v: number; d: number; e: number }>();
  e.combates.forEach((c) => {
    const k = key(c.rival);
    if (!m.has(k)) m.set(k, { name: c.rival, v: 0, d: 0, e: 0 });
    m.get(k)![c.r]++;
  });
  return [...m.values()].sort((a, b) => total(b) - total(a) || b.v - a.v || a.name.localeCompare(b.name, 'es'));
}
