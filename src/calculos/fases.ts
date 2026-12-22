// Lee los combates de un torneo y los reparte por fases (grupos, suizo, liga, eliminatorias…)
// a partir de cómo está escrita la ronda: «Grupo A, ronda 1 (2-0)», «Cuartos de final (2-1)», etc.
import { clean } from './equipos';
import { standings, type Combate } from './clasificaciones';
import { andList, esVelada, key, members, paste, players, s, slug } from './texto';
import type { EquipoRegistrado, Partida, Torneo } from './tipos';

export const KO: [string, RegExp][] = [
  ['Ronda previa', /^ronda previa/],
  ['Ronda de 64', /^(treintaidosavos|ronda de 64)/],
  ['Dieciseisavos de final', /^(dieciseisavos|ronda de 32)/],
  ['Octavos de final', /^octavos/],
  ['Cuartos de final', /^cuartos/],
  ['Semifinales', /^semifinal(es)?/],
  ['Final', /^(gran )?final\s*$/],
];
/** Posición en KO de una ronda del cuadro, o -1 si no lo es */
export const rondaKO = (ronda: string) => KO.findIndex((r) => r[1].test(s(ronda).trim().toLowerCase()));
export const TRIPLE = 'Final a tres';
export const THIRD = '3º y 4º puesto';
const THIRD_RE = /^(?:(?:combate|partido|final)\s+(?:por|de)(?:\s+el)?\s+)?(?:3(?:er|º|°|\.º)?|tercer)(?:\s*y\s*(?:4(?:º|°|to|\.º)?|cuarto))?\s+puesto$/i;
export const SHOW = 'Exhibición';
/** «Loser bracket: Semifinal (2-0)» va a un segundo cuadro */
const LOSER_RE = /^(?:losers?(?:\s+bracket)?|cuadro\s+de\s+perdedores)\s*[:·,-]\s*(.+)$/i;
/** «Exhibición (2-1)» se muestra pero nunca cuenta */
export const isShow = (m: Partida) => /^(?:(?:combate|partido)\s+de\s+)?exhibici[oó]n\s*(?:\(\d+\s*-\s*\d+\))?$/i.test(s(m.ronda).trim());

// Formato Tag Team: «Tag Team: <fase> · Cruce 2 · Desempate (2-1)». En cada combate «a» juega por el
// primer equipo del cruce y «b» por el segundo, así que las alineaciones salen de los propios combates.
const TAG_RE = /^tag team\s*:\s*(.+?)\s*·\s*cruce\s+(\d+)(\s*·\s*desempate)?$/i;
export const TAG_STAGES: [string, 'tagp' | 'tagw' | 'tagl', string, string][] = [
  ['Parejas', 'tagp', 'Primera ronda: parejas', 'Quien gana el cruce ficha a un rival y forma un trío. El otro rival queda suelto, cae al loser bracket y allí se le sortea pareja.'],
  ['Tríos', 'tagp', 'Segunda ronda: tríos', 'El trío ganador ficha a un rival y forma un equipo de 4. Los otros dos caen juntos al loser bracket.'],
  ['Winner cuartos', 'tagw', 'Cuartos de final por parejas', 'Cada equipo de 4 se divide en dos parejas.'],
  ['Winner semifinales', 'tagw', 'Semifinales por parejas', ''],
  ['Winner final', 'tagw', 'Final por parejas', ''],
  ['Winner duelo', 'tagw', 'Duelo por un puesto en la gran final', 'Los dos miembros de la pareja ganadora se enfrentan entre sí.'],
  ['Loser cuartos', 'tagl', 'Cuartos de final por parejas', 'Se enfrentan las parejas sorteadas tras la primera ronda y las que cayeron de los tríos.'],
  ['Loser semifinales', 'tagl', 'Semifinales por parejas', ''],
  ['Loser final', 'tagl', 'Final por parejas', ''],
  ['Loser duelo', 'tagl', 'Duelo por un puesto en la gran final', 'Los dos miembros de la pareja ganadora se enfrentan entre sí.'],
];
export const TAG_TABS: Record<string, [string, string]> = {
  tagp: ['Parejas y tríos', 'Empiezan 32 entrenadores en 16 parejas. Todos los cruces y duelos se deciden al mejor de 3.'],
  tagw: ['Winner bracket', 'La pareja que pierde queda eliminada. Con empate a 1, desempatan los dos que han ganado su combate.'],
  tagl: ['Loser bracket', 'La pareja que pierde queda eliminada. Con empate a 1, desempatan los dos que han ganado su combate.'],
};

export interface CombateTag extends Combate { stage: number; cross: number; tie: boolean; keyName: string }
export interface Ronda { name: string; list: Combate[] }
export interface Fases {
  triple: Combate[];
  third: Combate[];
  swiss: Combate[];
  league: Combate[];
  declared: Map<string, string[]>;
  groups: [string, Combate[]][];
  ko: Ronda[];
  /** El cuadro para dibujarlo: lo jugado más los cruces pendientes */
  cuadro: Ronda[];
  loser: Ronda[];
  show: Combate[];
  tag: CombateTag[];
  other: Partida[];
}

/** Grupos escritos a mano, uno por línea: «A: nombre, nombre» */
export function lineups(t: Torneo) {
  const m = new Map<string, string[]>();
  t.grupos.forEach((line) => {
    const x = line.match(/^\s*(?:grupo\s+)?([^:\s]+)\s*:(.*)$/i);
    if (!x) return;
    const names = x[2].split(',').map((n) => n.trim()).filter(Boolean);
    if (names.length) m.set(x[1].toUpperCase(), names);
  });
  return m;
}

const cache = new WeakMap<Torneo, Fases>();
export function phases(t: Torneo): Fases {
  if (cache.has(t)) return cache.get(t)!;
  const loser: Combate[][] = KO.map(() => []), show: Combate[] = [], tag: CombateTag[] = [];
  const groups = new Map<string, Combate[]>(), ko: Combate[][] = KO.map(() => []), other: Partida[] = [];
  const league: Combate[] = [], swiss: Combate[] = [], third: Combate[] = [], triple: Combate[] = [];
  t.partidas.forEach((m, i) => {
    const text = s(m.ronda).trim(), sc = text.match(/\((\d+)\s*-\s*(\d+)\)\s*$/), base = (sc ? text.slice(0, sc.index) : text).trim();
    let score: Combate['score'] = ['', ''];
    if (sc) {
      const hi = Math.max(+sc[1], +sc[2]), lo = Math.min(+sc[1], +sc[2]);
      score = m.res === 'a' ? [hi, lo] : m.res === 'b' ? [lo, hi] : [+sc[1], +sc[2]];
    }
    const x: Combate = { ...m, i, score };
    const g = base.match(/^grupo\s+([^\s,]+)(?:\s*,?\s*(?:ronda|jornada)\s+(\d+))?$/i);
    if (g) {
      const id = g[1].toUpperCase();
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push({ ...x, jornada: +(g[2] || 0) });
      return;
    }
    const turn = base.match(/^(?:fase\s+suiza|suizo)\s*,?\s*ronda\s+(\d+)$/i);
    if (turn) { swiss.push({ ...x, jornada: +turn[1] }); return; }
    const day = base.match(/^jornada\s+(\d+)$/i);
    if (day) { league.push({ ...x, jornada: +day[1] }); return; }
    if (isShow(m)) { show.push(x); return; }
    const team = base.match(TAG_RE), stage = team ? TAG_STAGES.findIndex((r) => key(r[0]) === key(team[1])) : -1;
    if (team && stage >= 0) { tag.push({ ...x, stage, cross: +team[2], tie: !!team[3], keyName: base }); return; }
    const low = base.match(LOSER_RE);
    if (low) {
      const n = KO.findIndex((r) => r[1].test(low[1].toLowerCase()));
      if (n >= 0) { loser[n].push(x); return; }
    }
    if (THIRD_RE.test(base)) { third.push(x); return; }
    if (/^(?:gran\s+)?final\s+a\s+(?:3|tres)$/i.test(base)) { triple.push(x); return; }
    const k = KO.findIndex((r) => r[1].test(base.toLowerCase()));
    if (k >= 0) ko[k].push(x);
    else other.push(m);
  });
  const cuadro = ko.map((list) => [...list]);
  const pendientes = t.pendientes ?? [];
  pendientes.forEach((m, n) => {
    const k = rondaKO(m.ronda);
    // entre la última partida jugada antes que él y la siguiente
    if (k >= 0) cuadro[k].push({ ronda: m.ronda, a: m.a, b: m.b, res: 'empate', i: m.tras - 1 + (n + 1) / (pendientes.length + 1), score: ['', ''], pendiente: true });
  });
  cuadro.forEach((list) => list.sort((a, b) => a.i - b.i));
  const declared = lineups(t);
  declared.forEach((_, id) => { if (!groups.has(id)) groups.set(id, []); });
  const out: Fases = {
    triple, third, swiss, league, declared,
    groups: [...groups].sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true })),
    ko: ko.map((list, k) => ({ name: KO[k][0], list })).filter((r) => r.list.length),
    cuadro: cuadro.map((list, k) => ({ name: KO[k][0], list })).filter((r) => r.list.length),
    loser: loser.map((list, k) => ({ name: KO[k][0], list })).filter((r) => r.list.length),
    show, tag, other,
  };
  cache.set(t, out);
  return out;
}

export const samePair = (x: { a: string; b: string }, a: string, b: string) =>
  [key(x.a), key(x.b)].sort().join('|') === [key(a), key(b)].sort().join('|');
export const tripleKey = (t: Torneo, x: Combate) => (samePair(x, t.campeon, t.subcampeon) ? 'Final' : TRIPLE);

/** Clave de vídeo de un combate dentro de su torneo: «fase__jugadora-jugadorb» */
export const videoKey = (phase: string, a: string, b: string) => slug(phase) + '__' + [slug(a), slug(b)].sort().join('-');

export const roundName = (phase: string, x: Combate, group?: string) =>
  phase === 'league' ? 'Jornada ' + x.jornada : phase === 'swiss' ? 'Suizo, ronda ' + x.jornada : 'Grupo ' + group + (x.jornada ? ', ronda ' + x.jornada : '');

export interface CombateRotulado extends Combate { label: string; keyName: string }
/** Pone nombre a cada combate de grupos, liga o suizo; si una pareja se repite en la misma ronda, lleva «bis» */
export function tagged(list: Combate[], phase: string, group?: string): CombateRotulado[] {
  const seen = new Map<string, number>();
  return [...list]
    .sort((a, b) => (a.jornada || 0) - (b.jornada || 0) || a.i - b.i)
    .map((x) => {
      const label = roundName(phase, x, group), k = label + '|' + [slug(x.a), slug(x.b)].sort().join('|'), n = (seen.get(k) || 0) + 1;
      seen.set(k, n);
      return { ...x, label, keyName: n > 1 ? label + ' bis ' + n : label };
    });
}

/** Las pestañas de un torneo: [id, nombre, nº de combates] */
export const phaseList = (ph: Fases): [string, string, number][] =>
  ph.tag.length
    ? [...Object.entries(TAG_TABS).map(([id, [label]]) => [id, label, ph.tag.filter((x) => TAG_STAGES[x.stage][1] === id).length] as [string, string, number]), ['ko', 'Gran final', ph.ko.length]]
    : [
        ['league', 'Tabla y jornadas', ph.league.length],
        ['groups', 'Fase de grupos', ph.groups.length],
        ['swiss', 'Fase suiza', ph.swiss.length],
        ['ko', ph.loser.length ? 'Winner bracket' : 'Fase eliminatoria', ph.cuadro.length],
        ['loser', 'Loser bracket', ph.loser.length],
        ['show', SHOW, ph.show.length],
        ['triple', TRIPLE, ph.triple.length],
      ];

/** Todos los equipos de un torneo: campeón, subcampeón y después en el orden de los participantes */
export function squadsOf(t: Torneo): EquipoRegistrado[] {
  const order = [...members(t, t.campeon), ...members(t, t.subcampeon), ...players(t).flatMap((n) => members(t, n))].map(key);
  const at = (x: EquipoRegistrado) => { const i = order.indexOf(key(x.jugador)); return i < 0 ? order.length : i; };
  return t.equipos.map(clean).filter((x) => s(x.jugador).trim() && (s(x.equipo).trim() || paste(x.enlace))).sort((a, b) => at(a) - at(b));
}

// En las Veladas los combates y sus equipos se ven en la propia ficha, sin pestañas
export const sectionList = (ph: Fases, t: Torneo): [string, string, number][] =>
  esVelada(t) ? [] : [...phaseList(ph), ['teams', 'Equipos', squadsOf(t).length]];

/** Qué dibujar para una pestaña (repite las reglas de la web original, incluidas las alternativas) */
export type Vista = 'teams' | 'tag' | 'loser' | 'show' | 'triple' | 'league' | 'swiss' | 'groups' | 'ko';
export function vistaDe(ph: Fases, t: Torneo, phase: string): Vista {
  if (phase === 'teams' && squadsOf(t).length) return 'teams';
  if (TAG_TABS[phase] && ph.tag.length) return 'tag';
  if (phase === 'loser' && ph.loser.length) return 'loser';
  if (phase === 'show' && ph.show.length) return 'show';
  if (phase === 'ko' && ph.cuadro.length) return 'ko';
  if (ph.triple.length && (phase === 'triple' || (!ph.ko.length && !ph.groups.length && !ph.swiss.length && !ph.league.length))) return 'triple';
  if (phase === 'league' && ph.league.length) return 'league';
  if (ph.swiss.length && (phase === 'swiss' || (!ph.ko.length && !ph.groups.length))) return 'swiss';
  if (phase === 'groups' && ph.groups.length) return 'groups';
  if (ph.ko.length) return 'ko';
  if (ph.league.length) return 'league';
  return 'groups';
}

// ---------- Cuadro eliminatorio ----------

export interface CombateCuadro extends Combate { order: number; flip: boolean }
/** Añade las rondas que faltan hasta la final, con quienes ya se hayan clasificado */
function conFuturas(rounds: { name: string; list: CombateCuadro[] }[]) {
  const out = [...rounds];
  for (let k = KO.findIndex((r) => r[0] === out.at(-1)?.name); k >= 0 && k < KO.length - 1; k++) {
    const prev = out.at(-1)!.list;
    if (prev.length !== 2 ** (KO.length - 1 - k)) break;
    const gana = (x: CombateCuadro) => (x.res === 'empate' ? '' : x[x.res]);
    out.push({
      name: KO[k + 1][0],
      list: Array.from({ length: prev.length / 2 }, (_, j) => ({ ronda: KO[k + 1][0], a: gana(prev[2 * j]), b: gana(prev[2 * j + 1]), res: 'empate' as const, i: j, score: ['', ''] as ['', ''], pendiente: true, order: j, flip: false })),
    });
  }
  return out;
}

/** Ordena cada ronda para que cada cruce quede junto a los dos que lo alimentan */
export function bracketRounds(ko: Ronda[], futuras = false) {
  let prev: CombateCuadro[] = [];
  const jugadas = ko.map((r) => {
    const list = r.list
      .map((x) => {
        const feed = (side: 'a' | 'b') => prev.findIndex((p) => p.res !== 'empate' && key(p[p.res]) === key(x[side]));
        const fa = feed('a'), fb = feed('b'), found = [fa, fb].filter((n) => n >= 0);
        return { ...x, order: found.length ? Math.min(...found) : x.i, flip: fa >= 0 && fb >= 0 && fa > fb };
      })
      .sort((a, b) => a.order - b.order);
    prev = list;
    return { name: r.name, list };
  });
  const rounds = futuras ? conFuturas(jugadas) : jugadas;
  const tree = rounds.every(
    (r, i) =>
      !i ||
      (rounds[i - 1].list.length === 2 * r.list.length &&
        r.list.every((x, j) => {
          const w = rounds[i - 1].list.slice(2 * j, 2 * j + 2).map((p) => (p.res === 'empate' ? '' : key(p[p.res])));
          return w.includes(key(x.a)) && w.includes(key(x.b));
        })),
  );
  return { rounds, tree };
}

// ---------- Tag Team ----------

export interface Cruce { stage: number; cross: number; teams: [string[], string[]]; wins: [number, number]; list: CombateTag[] }
export function tagCrosses(ph: Fases): Cruce[] {
  const m = new Map<string, Cruce>();
  [...ph.tag]
    .sort((a, b) => a.stage - b.stage || a.cross - b.cross || +a.tie - +b.tie || a.i - b.i)
    .forEach((x) => {
      const id = x.stage + '|' + x.cross;
      if (!m.has(id)) m.set(id, { stage: x.stage, cross: x.cross, teams: [[], []], wins: [0, 0], list: [] });
      const c = m.get(id)!;
      c.list.push(x);
      (['a', 'b'] as const).forEach((side, k) => {
        const n = s(x[side]).trim();
        if (!c.teams[k].some((o) => key(o) === key(n))) c.teams[k].push(n);
        if (x.res === side) c.wins[k]++;
      });
    });
  return [...m.values()];
}

/** Qué pasa con cada lado cuando se decide un cruce */
export function tagOutcome(c: Cruce, all: Cruce[]): [string, string][] {
  const w = c.wins[0] > c.wins[1] ? 0 : c.wins[1] > c.wins[0] ? 1 : -1;
  if (w < 0) return [];
  const win = c.teams[w as 0 | 1], lose = c.teams[(1 - w) as 0 | 1], name = TAG_STAGES[c.stage][0];
  if (c.stage < 2) {
    const next = all.filter((o) => o.stage === c.stage + 1).flatMap((o) => o.teams);
    const pick = lose.filter((n) => next.some((team) => team.some((o) => key(o) === key(n)) && (c.stage === 1 || win.some((a) => team.some((o) => key(o) === key(a))))));
    if (pick.length !== 1) return [];
    const rest = lose.filter((n) => n !== pick[0]);
    return [
      ['up', 'Fichan a ' + pick[0] + ': ' + (c.stage ? 'equipo de 4' : 'trío') + ' con ' + andList([...win, pick[0]]) + '.'],
      ['down', (c.stage ? 'Caen en pareja al loser bracket: ' : 'Queda suelto y cae al loser bracket: ') + andList(rest) + '.'],
    ];
  }
  if (name.endsWith('duelo')) return [['up', andList(win) + ' pasa a la gran final.'], ['out', 'Eliminado: ' + andList(lose) + '.']];
  return [
    ['up', (name.endsWith('final') && !name.endsWith('semifinales') ? 'Ganan el cuadro: ' : 'Avanzan: ') + andList(win) + '.'],
    ['out', 'Eliminados: ' + andList(lose) + '.'],
  ];
}

// ---------- Todos los combates con su clave (para las páginas de cada VS) ----------

export interface CombateConClave { x: Combate; key: string; title: string; inBracket: boolean }
export function allMatches(t: Torneo): CombateConClave[] {
  const ph = phases(t);
  const inBracket = (x: Combate) => ph.third.includes(x) || [...ph.ko, ...ph.loser].some((r) => r.list.includes(x));
  const all: Omit<CombateConClave, 'inBracket'>[] = [
    ...ph.triple.map((x) => ({ x, key: tripleKey(t, x), title: TRIPLE })),
    ...ph.ko.flatMap((r) => r.list.map((x) => ({ x, key: r.name, title: r.name }))),
    ...ph.third.map((x) => ({ x, key: THIRD, title: THIRD })),
    ...[...tagged(ph.league, 'league'), ...tagged(ph.swiss, 'swiss'), ...ph.groups.flatMap(([g, list]) => tagged(list, 'groups', g))].map((x) => ({ x, key: x.keyName, title: x.label })),
    ...ph.tag.map((x) => {
      const r = TAG_STAGES[x.stage];
      return { x, key: x.keyName, title: (r[1] === 'tagp' ? '' : TAG_TABS[r[1]][0] + ' · ') + r[2] + (x.tie ? ' · Desempate' : '') };
    }),
    ...ph.loser.flatMap((r) => r.list.map((x) => ({ x, key: 'Loser bracket · ' + r.name, title: 'Loser bracket · ' + r.name }))),
    ...ph.show.map((x) => ({ x, key: SHOW, title: SHOW })),
  ];
  // como en la web original, si dos combates comparten clave se queda el primero
  const seen = new Set<string>();
  return all
    .map((m) => ({ ...m, inBracket: inBracket(m.x) }))
    .filter((m) => {
      const k = videoKey(m.key, m.x.a, m.x.b);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}

// ---------- La final ----------

export interface Final { one: string; two: string; score: [number, number] | null; winner: string }
export function finalOf(t: Torneo): Final | null {
  const ph = phases(t), match = ph.ko.find((r) => r.name === 'Final')?.list.at(-1) || ph.triple.find((x) => samePair(x, t.campeon, t.subcampeon));
  if (!match && ph.league.length) return null;
  let one = s(t.campeon).trim(), two = s(t.subcampeon).trim();
  if (match && (!one || !two)) {
    const flip = match.res === 'b';
    one = s(match[flip ? 'b' : 'a']);
    two = s(match[flip ? 'a' : 'b']);
  }
  if (!one || !two) return null;
  // el marcador solo vale si la final anotada es entre estos dos
  let score: [number, number] | null = null;
  const winner = t.estado === 'Finalizado' && key(one) === key(t.campeon) ? key(one) : '';
  if (match && samePair(match, one, two)) {
    const swap = key(match.a) !== key(one);
    if (match.score[0] !== '') score = swap ? [match.score[1] as number, match.score[0] as number] : (match.score as [number, number]);
  }
  return { one, two, score, winner };
}

/** Para la final a tres: quién queda tercero */
export const tripleThird = (t: Torneo, f: Final) => {
  const trio = phases(t).triple;
  if (!trio.length) return null;
  return standings(trio).map((r) => r.name).filter((n) => key(n) !== key(f.one) && key(n) !== key(f.two));
};
