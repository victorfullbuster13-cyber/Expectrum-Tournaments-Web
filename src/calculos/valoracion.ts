// Valoración global de cada entrenador: junta en una sola cifra sus títulos, finales,
// semifinales, presencias en el Festival of Champions, puestos en las temporadas y su
// rendimiento en combate. Los pesos están todos aquí arriba para poder ajustarlos.
import type { Entrenador } from './entrenadores';
import { isShow } from './fases';
import { key, members, players, s } from './texto';
import type { Temporada, Torneo } from './tipos';

export const PESOS = {
  titulo: 10,
  subcampeonato: 5,
  semifinal: 2.5,
  /** Los resultados del Festival of Champions valen el doble */
  festival: 2,
  /** Por cada participación en el Festival of Champions */
  presenciaFestival: 4,
  /** Puntos por puesto en la clasificación de cada temporada (1º, 2º...); del 9º al 16º, 1 punto */
  temporada: [8, 6, 5, 4, 3, 2, 2, 2],
  /** Rendimiento: cuánto suma ganar más de lo que se pierde, y cuánto la experiencia */
  rendimiento: 40,
  porCombate: 0.1,
  maxCombatesExperiencia: 80,
};

const FESTIVAL = 'Expectrum: Festival of Champions';

export interface Valoracion {
  puntos: number;
  partes: { titulos: number; finales: number; semifinales: number; festival: number; temporadas: number; rendimiento: number };
  semifinales: number;
  festivales: number;
}

/** Torneos pequeños valen menos y grandes un poco más: de ×0,5 (8 o menos) a ×1,5 (24 o más) */
const tamano = (t: Torneo) => Math.min(1.5, Math.max(0.5, (players(t).length || 8) / 16));

export function valoraciones(items: Torneo[], temporadas: Temporada[], entrenadores: Map<string, Entrenador>) {
  const m = new Map<string, Valoracion>();
  const get = (n: string) => {
    const k = key(n);
    if (!entrenadores.has(k)) return null;
    if (!m.has(k)) m.set(k, { puntos: 0, partes: { titulos: 0, finales: 0, semifinales: 0, festival: 0, temporadas: 0, rendimiento: 0 }, semifinales: 0, festivales: 0 });
    return m.get(k)!;
  };
  const cada = (t: Torneo, n: string, f: (v: Valoracion) => void) => members(t, n).forEach((x) => { const v = get(x); if (v) f(v); });

  items.forEach((t) => {
    if (t.estado !== 'Finalizado' || s(t.categoria) === 'Veladas') return;
    const fest = s(t.categoria) === FESTIVAL;
    const f = tamano(t) * (fest ? PESOS.festival : 1);
    cada(t, t.campeon, (v) => (v.partes.titulos += PESOS.titulo * f));
    cada(t, t.subcampeon, (v) => (v.partes.finales += PESOS.subcampeonato * f));
    const podio = new Set([...members(t, t.campeon), ...members(t, t.subcampeon)].map(key));
    t.partidas.forEach((p) => {
      if (isShow(p) || !/^semifinal/i.test(s(p.ronda).trim()) || p.res === 'empate') return;
      members(t, p.res === 'a' ? p.b : p.a).filter((x) => !podio.has(key(x))).forEach((x) => {
        const v = get(x);
        if (v) { v.semifinales++; v.partes.semifinales += PESOS.semifinal * f; }
      });
    });
    if (fest) players(t).forEach((n) => cada(t, n, (v) => { v.festivales++; v.partes.festival += PESOS.presenciaFestival; }));
  });

  temporadas.forEach((tmp) => tmp.tabla.forEach((fila, i) => {
    const v = get(s(fila).replace(/:[^:]*$/, ''));
    if (v) v.partes.temporadas += PESOS.temporada[i] ?? (i < 16 ? 1 : 0);
  }));

  entrenadores.forEach((e) => {
    const total = e.v + e.d + e.e;
    const v = get(e.name)!;
    if (!total) return;
    // % de victorias suavizado (como si todos empezaran con 5-5), por encima o por debajo del 50 %,
    // y con poco peso hasta los 30 combates; más un poco por la experiencia
    const suave = (e.v + e.e / 2 + 5) / (total + 10);
    v.partes.rendimiento = PESOS.rendimiento * (suave - 0.5) * Math.min(1, total / 30) + Math.min(total, PESOS.maxCombatesExperiencia) * PESOS.porCombate;
  });
  m.forEach((v) => (v.puntos = Object.values(v.partes).reduce((a, b) => a + b, 0)));
  return m;
}

export const redondea = (n: number) => Math.round(n * 10) / 10;
/** Con coma decimal, como en el resto de la web */
export const cifra = (n: number) => redondea(n).toLocaleString('es-ES');
