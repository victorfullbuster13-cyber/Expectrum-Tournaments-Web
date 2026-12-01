// Resumen comparable de todos los cálculos: lo usan las pruebas para detectar cambios en los resultados.
// Recibe las funciones como parámetro para poder pasarle tanto el código nuevo como el de la web original.

type Any = any;
export interface Calculos {
  trainers: (items: Any[]) => Map<string, Any>;
  phases: (t: Any) => Any;
  standings: (list: Any[], mode?: string) => Any[];
  leagueTable: (list: Any[]) => Any[];
  swissTable: (list: Any[], mode?: string) => Any[];
  finalOf: (t: Any) => Any;
  monStats: (list: Any[]) => Any;
  usage: (e: Any, items: Any[]) => Any;
  favTypes: (e: Any, items: Any[]) => string[];
  squadsOf: (t: Any) => Any[];
  yearTotals: (seasons: Any[]) => Any;
}

const fila = (r: Any) => [r.pos, r.name, r.v, r.d, r.e, r.gf, r.gc, r.pts ?? null, r.score ?? null, r.buchholz ?? null];

export function resumen(c: Calculos, items: Any[], seasons: Any[]) {
  const porNombre = [...items].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const torneos = porNombre.map((t) => {
    const ph = c.phases(t);
    return {
      nombre: t.nombre,
      grupos: ph.groups.map(([id, list]: Any) => [id, c.standings(list, t.desempateGrupos).map(fila)]),
      liga: c.leagueTable(ph.league).map(fila),
      suizo: c.swissTable(ph.swiss, t.desempateSuizo).map(fila),
      ko: ph.ko.map((r: Any) => [r.name, r.list.map((x: Any) => [x.a, x.b, x.res, x.score])]),
      loser: ph.loser.map((r: Any) => [r.name, r.list.length]),
      otros: [ph.triple.length, ph.third.length, ph.show.length, ph.tag.length, ph.other.length],
      final: c.finalOf(t),
      equipos: c.squadsOf(t).map((x: Any) => x.jugador),
    };
  });
  const tr = c.trainers(items);
  const entrenadores = [...tr.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => ({
      name: e.name, oro: e.oro, plata: e.plata, v: e.v, d: e.d, e: e.e, torneos: e.torneos.size, combates: e.combates.length,
      uso: c.usage(e, items).list.slice(0, 5).map((x: Any) => [x.name, x.n]),
      tipos: c.favTypes(e, items),
    }));
  const mons = c.monStats(items);
  const yt = c.yearTotals(seasons);
  return {
    torneos,
    entrenadores,
    pokemon: { teams: mons.teams, champs: mons.champs, seconds: mons.seconds, list: mons.list.map((x: Any) => [x.name, x.n, x.oro, x.plata, x.v, x.d, x.e]) },
    temporadas: { years: yt.years, rows: yt.rows.map((r: Any) => [r.pos, r.name, r.total]) },
  };
}
