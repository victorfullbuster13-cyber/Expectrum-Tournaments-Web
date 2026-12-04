// Carga todo el contenido (carpeta contenido/) una sola vez y lo deja listo para las páginas.
// También decide la dirección (URL) de cada torneo, entrenador y combate.
import fs from 'node:fs';
import { getCollection } from 'astro:content';
import { aTorneo } from './calculos/normalizar';
import { trainers, duoOf } from './calculos/entrenadores';
import { key, slug, urlSlug, handle, s } from './calculos/texto';
import { videoKey } from './calculos/fases';
import type { Perfil, Temporada, Torneo } from './calculos/tipos';

export const items: Torneo[] = (await getCollection('torneos')).map((e) => aTorneo(e.id, e.data));
export const perfiles: Perfil[] = (await getCollection('entrenadores')).map((e) => ({ id: e.id, ...e.data }));
export const temporadas: Temporada[] = (await getCollection('temporadas')).map((e) => ({ id: e.id, ...e.data }));
export const historia = (await getCollection('historia')).sort((a, b) => a.data.orden - b.data.orden || a.data.titulo.localeCompare(b.data.titulo, 'es'));
export const redes = (await getCollection('redes')).map((e) => e.data).sort((a, b) => a.orden - b.orden);

/** Entrenadores que aparecen en algún torneo */
export const entrenadores = trainers(items);

// ---------- Direcciones ----------

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
/** Dirección dentro de la web: ruta('torneos/x/') -> '/torneos/x/' */
export const ruta = (p = '') => BASE + p.replace(/^\//, '');

const slugsEntrenador = new Map<string, string>();
{
  const usados = new Set<string>();
  [...entrenadores.values()].sort((a, b) => a.name.localeCompare(b.name, 'es')).forEach((e) => {
    let n = urlSlug(e.name), i = 2;
    while (usados.has(n)) n = urlSlug(e.name) + '-' + i++;
    usados.add(n);
    slugsEntrenador.set(key(e.name), n);
  });
}
export const slugEntrenador = (name: string) => slugsEntrenador.get(key(name));
export const rutaEntrenador = (name: string, seccion = '') => {
  const n = slugEntrenador(name);
  return n ? ruta('entrenadores/' + n + '/' + (seccion ? seccion + '/' : '')) : '';
};
export const rutaTorneo = (t: Torneo, fase = '') => ruta('torneos/' + t.id + '/' + (fase ? fase + '/' : ''));
export const rutaCombate = (t: Torneo, ronda: string, a: string, b: string) => ruta('torneos/' + t.id + '/vs/' + urlSlug(videoKey(ronda, a, b).replace('__', '-')) + '/');

// ---------- Imágenes ----------

// La lista de imágenes se vuelve a leer si cambia la carpeta, para que las que se añaden
// con la web en marcha (npm run dev) aparezcan sin tener que reiniciarla.
const SPRITES = 'public/imagenes/sprites';
let sprites = new Set<string>(), leida = -1;
const hayImagen = (k: string) => {
  const m = fs.statSync(SPRITES).mtimeMs;
  if (m !== leida) { sprites = new Set(fs.readdirSync(SPRITES).map((f) => f.replace(/\.png$/, ''))); leida = m; }
  return sprites.has(k);
};
/** Imagen de un Pokémon, o '' si todavía no se ha subido */
export const spriteSrc = (name: string) => (hayImagen(slug(name)) ? ruta('imagenes/sprites/' + slug(name) + '.png') : '');

export const photoDoc = (name: string) => perfiles.find((x) => key(x.nombre) === key(name));
export const fotoSrc = (name: string) => { const f = photoDoc(name)?.foto; return f ? ruta('imagenes/entrenadores/' + f) : ''; };
export const fondoSrc = (name: string) => { const f = photoDoc(name)?.fondo; return f ? ruta('imagenes/entrenadores/' + f) : ''; };
export const portadaSrc = (t: Torneo) => (t.portada ? ruta('imagenes/portadas/' + t.portada) : '');
export const xDe = (name: string) => handle(photoDoc(name)?.x);

export const duo = (name: string) => duoOf(name, items);

export const SERVER_X = 'Expectrum_pkmn';
export const enlacesX = [
  { nombre: 'Expectrum X', x: SERVER_X, imagen: 'expectrum.webp' as string | undefined },
  ...redes.filter((r) => handle(r.x) && s(r.nombre)).map((r) => ({ nombre: r.nombre, x: handle(r.x), imagen: r.imagen })),
];

export const CATS: [string, string][] = [['', 'Torneos'], ['Veladas', 'Veladas'], ['Expectrum: Festival of Champions', 'Expectrum: Festival of Champions']];
export const catOf = (t: Torneo) => (CATS.some(([id]) => id === s(t.categoria)) ? s(t.categoria) : '');
