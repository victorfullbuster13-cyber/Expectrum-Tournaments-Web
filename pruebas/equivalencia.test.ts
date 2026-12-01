// Comprueba que los cálculos dan los mismos resultados que la web original
// (clasificaciones, finales, estadísticas de entrenadores y de Pokémon, puntos por año).
// Usa una copia congelada de los torneos en pruebas/fixtures/, así que añadir torneos nuevos no la rompe.
// Si cambias a propósito una regla (por ejemplo un desempate), esta prueba fallará y te enseñará qué cambia.
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { resumen } from './resumen';
import { standings, leagueTable, swissTable } from '../src/calculos/clasificaciones';
import { finalOf, phases, squadsOf } from '../src/calculos/fases';
import { favTypes, trainers, usage } from '../src/calculos/entrenadores';
import { monStats } from '../src/calculos/pokemon';
import { yearTotals } from '../src/calculos/temporadas';

const F = path.resolve(import.meta.dirname, 'fixtures');
const leer = (n: string) => JSON.parse(fs.readFileSync(path.join(F, n), 'utf8'));

test('los cálculos coinciden con los de la web original', () => {
  const items = leer('torneos.json');
  const seasons = leer('temporadas.json');
  const nuevo = resumen({ trainers, phases, standings, leagueTable, swissTable, finalOf, monStats, usage, favTypes, squadsOf, yearTotals }, items, seasons);
  const esperado = leer('esperado.json');
  // comparar por partes da mensajes de error más claros
  expect(nuevo.torneos.length).toBe(esperado.torneos.length);
  nuevo.torneos.forEach((t: any, i: number) => expect(t, t.nombre).toEqual(esperado.torneos[i]));
  expect(nuevo.entrenadores).toEqual(esperado.entrenadores);
  expect(nuevo.pokemon).toEqual(esperado.pokemon);
  expect(nuevo.temporadas).toEqual(esperado.temporadas);
});
