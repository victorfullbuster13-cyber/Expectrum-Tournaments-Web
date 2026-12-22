// Ejemplos pequeños de las reglas principales, escritos a mano para que se entienda qué hace cada una.
import { expect, test } from 'vitest';
import { leagueTable, standings, swissTable, type Combate } from '../src/calculos/clasificaciones';
import { bracketRounds, phases } from '../src/calculos/fases';
import { megaForms, sets, species } from '../src/calculos/equipos';
import { seasonRows } from '../src/calculos/temporadas';
import { aTorneo } from '../src/calculos/normalizar';

const torneo = (partidas: [string, string, string, 'a' | 'b' | 'empate'][]) =>
  aTorneo('prueba', { nombre: 'Prueba', estado: 'Finalizado', partidas: partidas.map(([ronda, a, b, res]) => ({ ronda, a, b, res })) });

test('la ronda decide la fase y el marcador se lee con el ganador primero', () => {
  const ph = phases(torneo([
    ['Grupo A, ronda 1 (2-0)', 'Ana', 'Luis', 'a'],
    ['Suizo, ronda 1 (2-1)', 'Ana', 'Luis', 'b'],
    ['Jornada 3 (2-1)', 'Ana', 'Luis', 'a'],
    ['Cuartos de final (2-1)', 'Ana', 'Luis', 'b'],
    ['Loser bracket: Semifinal (2-0)', 'Ana', 'Luis', 'a'],
    ['Exhibición (2-1)', 'Ana', 'Luis', 'a'],
  ]));
  expect(ph.groups[0][0]).toBe('A');
  expect(ph.swiss[0].score).toEqual([1, 2]); // ganó «b» 2-1
  expect(ph.league).toHaveLength(1);
  expect(ph.ko[0].name).toBe('Cuartos de final');
  expect(ph.loser[0].name).toBe('Semifinales');
  expect(ph.show).toHaveLength(1);
});

test('los cruces pendientes salen en el cuadro, en su sitio, pero no cuentan como partidas', () => {
  const t = aTorneo('prueba', { nombre: 'Prueba', estado: 'En curso', partidas: [
    { ronda: 'Semifinal', a: 'Ana', b: 'Luis', res: 'pendiente' },
    { ronda: 'Semifinal (2-0)', a: 'Marta', b: 'Pablo', res: 'b' },
  ] });
  const ph = phases(t);
  expect(t.partidas).toHaveLength(1);
  expect(ph.ko[0].list).toHaveLength(1);
  const { rounds, tree } = bracketRounds(ph.cuadro, true);
  expect(rounds.map((r) => [r.name, r.list.map((x) => [x.a, x.b])])).toEqual([
    ['Semifinales', [['Ana', 'Luis'], ['Marta', 'Pablo']]],
    ['Final', [['', 'Pablo']]],
  ]);
  expect(tree).toBe(true);
});

test('liga: ganar da 2 puntos y perder 1-2 da 1', () => {
  const { league } = phases(torneo([
    ['Jornada 1 (2-1)', 'Ana', 'Luis', 'a'],
    ['Jornada 2 (2-0)', 'Ana', 'Marta', 'a'],
    ['Jornada 3 (2-1)', 'Marta', 'Luis', 'b'],
  ]));
  const tabla = leagueTable(league).map((r) => [r.pos, r.name, r.pts]);
  expect(tabla).toEqual([[1, 'Ana', 4], [2, 'Luis', 3], [3, 'Marta', 1]]);
});

test('grupos: con empate a victorias decide el enfrentamiento directo', () => {
  const list = phases(torneo([
    ['Grupo A (2-0)', 'Ana', 'Luis', 'a'],
    ['Grupo A (2-0)', 'Luis', 'Marta', 'a'],
    ['Grupo A (2-0)', 'Marta', 'Ana', 'a'],
  ])).groups[0][1];
  // los tres con 1 victoria y 1 derrota: empatan en todo y comparten puesto
  expect(standings(list).map((r) => r.pos)).toEqual([1, 1, 1]);
});

test('suizo: el Buchholz suma los resultados de los rivales', () => {
  const list: Combate[] = phases(torneo([
    ['Suizo, ronda 1 (2-0)', 'Ana', 'Luis', 'a'],
    ['Suizo, ronda 1 (2-0)', 'Marta', 'Pablo', 'a'],
    ['Suizo, ronda 2 (2-0)', 'Ana', 'Marta', 'a'],
    ['Suizo, ronda 2 (2-0)', 'Pablo', 'Luis', 'a'],
  ])).swiss;
  // Marta y Pablo tienen 1 victoria; Marta jugó contra rivales más fuertes (Ana 2 + Pablo 1 = 3) que Pablo (Marta 1 + Luis 0 = 1)
  const t = swissTable(list);
  expect(t.map((r) => [r.pos, r.name, r.score, r.buchholz])).toEqual([[1, 'Ana', 2, 1], [2, 'Marta', 1, 3], [3, 'Pablo', 1, 1], [4, 'Luis', 0, 3]]);
});

test('equipos: se leen los nombres tanto de Showdown como de una lista simple', () => {
  const showdown = 'Charizard @ Charizardite Y\nAbility: Blaze\n- Heat Wave\n\nGengar (M)\nAbility: Cursed Body';
  expect(species(showdown)).toEqual(['Charizard', 'Gengar']);
  expect(species('Pikachu\nEevee')).toEqual(['Pikachu', 'Eevee']);
  const [charizard] = sets(showdown);
  expect(charizard.item).toBe('Charizardite Y');
  expect(megaForms(charizard, true)).toEqual(['Charizard-Mega-Y']);
});

test('temporadas: «nombre: puntos», «nombre 61 puntos» y «3. nombre»', () => {
  expect(seasonRows(['Ana: 30', 'Luis 25 puntos', '3. Marta'])).toEqual([
    { pos: 1, fixed: false, name: 'Ana', points: '30' },
    { pos: 2, fixed: false, name: 'Luis', points: '25' },
    { pos: 3, fixed: true, name: 'Marta', points: '' },
  ]);
});
