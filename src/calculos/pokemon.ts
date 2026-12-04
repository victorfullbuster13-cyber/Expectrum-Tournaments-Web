// Estadísticas de uso de cada Pokémon en los equipos registrados.
import { clean, species, speciesName } from './equipos';
import { isShow } from './fases';
import { esVelada, hasMember, key, members, slug } from './texto';
import type { Torneo } from './tipos';

import type { UsoPokemon } from './tabla-pokemon';
export type { UsoPokemon };

/** En un torneo por parejas, la pareja a la que pertenece un jugador ("Ana & Luis"), o '' si no la encuentra */
const pairOf = (t: Torneo, jugador: string) =>
  [...t.participantes, t.campeon, t.subcampeon, ...t.partidas.flatMap((p) => [p.a, p.b])]
    .find((n) => members(t, n).length > 1 && hasMember(t, n, key(jugador))) || '';

/** Cuenta cada especie una vez por equipo, con los títulos y el balance de su entrenador en ese torneo.
 *  Si los dos miembros de una pareja registran el mismo equipo, cuenta como un solo equipo. */
export function monStats(list: Torneo[]) {
  const m = new Map<string, UsoPokemon>();
  let teams = 0, champs = 0, seconds = 0;
  list.forEach((t) => {
    if (esVelada(t)) return;
    const shared = new Set<string>();
    t.equipos.forEach((x) => {
      const team = new Map(species(clean(x).equipo).filter((n) => slug(speciesName(n))).map((n) => [slug(speciesName(n)), speciesName(n)]));
      if (!team.size) return;
      if (t.parejas) {
        const pair = key(pairOf(t, x.jugador));
        const firma = pair + '|' + [...team.keys()].sort().join(',');
        if (pair && shared.has(firma)) return;
        shared.add(firma);
      }
      teams++;
      const done = t.estado === 'Finalizado', won = done && hasMember(t, t.campeon, key(x.jugador)), second = done && hasMember(t, t.subcampeon, key(x.jugador));
      if (won) champs++;
      if (second) seconds++;
      const record = { v: 0, d: 0, e: 0 }, mine = (name: string) => members(t, name).some((n) => key(n) === key(x.jugador));
      t.partidas.forEach((p) => {
        if (isShow(p)) return;
        const side = mine(p.a) ? 'a' : mine(p.b) ? 'b' : '';
        if (side) record[p.res === 'empate' ? 'e' : p.res === side ? 'v' : 'd']++;
      });
      team.forEach((name, k) => {
        if (!m.has(k)) m.set(k, { name, n: 0, oro: 0, plata: 0, v: 0, d: 0, e: 0 });
        const e = m.get(k)!;
        e.n++;
        if (won) e.oro++;
        if (second) e.plata++;
        e.v += record.v; e.d += record.d; e.e += record.e;
      });
    });
  });
  return { teams, champs, seconds, list: [...m.values()].sort((a, b) => b.n - a.n || b.oro - a.oro || b.plata - a.plata || a.name.localeCompare(b.name, 'es')) };
}

export { share, decimals, MON_SORTS, MON_COLUMNS } from './tabla-pokemon';
