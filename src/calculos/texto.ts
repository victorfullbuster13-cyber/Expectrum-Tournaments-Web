// Pequeñas utilidades de texto que usa toda la web.
import type { Torneo } from './tipos';

export const s = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Clave para comparar nombres sin importar mayúsculas ni espacios */
export const key = (n: unknown) => s(n).trim().toLocaleLowerCase('es');

/** Nombre simplificado: solo letras y números ("Charizard-Mega-X" -> "charizardmegax") */
export const slug = (n: unknown) =>
  s(n).normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);

/** Nombre apto para una dirección web ("Mailen Sofía" -> "mailen-sofia") */
export const urlSlug = (n: unknown) =>
  s(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'x';

export const players = (t: Pick<Torneo, 'participantes'>) => t.participantes.map((x) => x.trim()).filter(Boolean);

/** En torneos por parejas cada lado se escribe "A & B"; devuelve los entrenadores de ese lado */
export const members = (t: Pick<Torneo, 'parejas'>, name: string) =>
  t.parejas === true
    ? s(name).split(' & ').map((n) => n.trim()).filter(Boolean)
    : s(name).trim() ? [s(name).trim()] : [];

/** Las Veladas son combates amistosos: se registran, pero no cuentan para títulos, balances ni estadísticas */
export const esVelada = (t: Pick<Torneo, 'categoria'>) => s(t.categoria) === 'Veladas';

export const hasMember =(t: Pick<Torneo, 'parejas'>, name: string, k: string) => members(t, name).some((n) => key(n) === k);

export const fdate = (d: string) => {
  const x = new Date(d + 'T12:00:00');
  return d && !isNaN(+x) ? x.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Sin fecha';
};

export const yearOf = (t: Torneo) => s(t.fecha).slice(0, 4);
export const byDate = (a: Torneo, b: Torneo) => s(b.fecha).localeCompare(s(a.fecha));

/** Enlace de PokéPaste o VR Pastes normalizado, o '' si no lo es */
export const paste = (u: unknown) => {
  const m = s(u).trim().match(/^(?:https?:\/\/)?(?:www\.)?pokepast\.es\/([0-9a-f]+)\/?$/i);
  if (m) return 'https://pokepast.es/' + m[1];
  const vr = s(u).trim().match(/^(?:https?:\/\/)?(?:www\.)?vrpastes\.com\/([0-9a-z_-]+)\/?$/i);
  return vr ? 'https://www.vrpastes.com/' + vr[1] : '';
};

/** Usuario de X a partir de "@usuario", "usuario" o el enlace al perfil */
export const handle = (v: unknown) => {
  const m = s(v).trim().match(/^(?:(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/|@)?([A-Za-z0-9_]{1,15})\/?(?:\?.*)?$/i);
  return m ? m[1] : '';
};

export function videoUrl(v: unknown) {
  const t = s(v).trim();
  if (!t) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : 'https://' + t);
    return u.protocol === 'https:' && u.hostname.includes('.') && !u.username ? u.href : '';
  } catch {
    return '';
  }
}

export const MAX_REPLAYS = 9;
export function replayUrl(v: unknown) {
  const u = videoUrl(v);
  if (!u) return '';
  const x = new URL(u);
  return x.hostname === 'replay.pokemonshowdown.com' && x.pathname.length > 1 ? u : '';
}

export const plural = (n: number, uno: string, varios: string) => n + (n === 1 ? uno : varios);
export const veces = (n: number) => plural(n, ' vez', ' veces');
export const andList = (names: string[]) =>
  names.length > 1 ? names.slice(0, -1).join(', ') + ' y ' + names.at(-1) : names.join('');
