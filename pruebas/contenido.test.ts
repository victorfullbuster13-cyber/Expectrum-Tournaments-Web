// Comprueba el contenido actual (carpeta contenido/): cosas que la descripción de los datos no puede ver sola.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { expect, test } from 'vitest';
import { aTorneo } from '../src/calculos/normalizar';
import { allMatches, videoKey } from '../src/calculos/fases';

const dir = path.resolve(import.meta.dirname, '../contenido/torneos');
const torneos = fs.readdirSync(dir).filter((f) => f.endsWith('.yaml')).map((f) => aTorneo(f.replace(/\.yaml$/, ''), YAML.parse(fs.readFileSync(path.join(dir, f), 'utf8'))));

test('cada vídeo anotado corresponde a un combate del torneo', () => {
  const sueltos = torneos.flatMap((t) => {
    const claves = new Set(allMatches(t).map((m) => videoKey(m.key, m.x.a, m.x.b)));
    return Object.keys(t.videos).filter((k) => !claves.has(k)).map((k) => `${t.id}.yaml → videos: ${k}`);
  });
  // Si falla: revisa que la clave sea «fase__jugador1-jugador2» con los nombres simplificados (sin espacios ni tildes)
  expect(sueltos).toEqual([]);
});
